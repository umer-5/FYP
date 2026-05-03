import mongoose from "mongoose";
import Booking from "../models/airportBookings.js";
import { FareConfig } from "../models/fareConfig.js";
import { getTotalDistanceKm } from "../utils/distanceCalculator.js";
import sendSMS from "../utils/sendSMS.js";
import { buildCustomerTrackingLink } from "../utils/navigationLink.js";
import { emitBookingUpdate } from "../utils/socket.js";
import { getRouteAndETA } from "../utils/routeAndETA.js";
import { buildConfirmationLink } from '../utils/confirmationLink.js';
import { calculateRefund } from "../utils/refundCalculator.js";
import stripe from "../utils/stripe.js";
import axios from "axios";

/**
 * Client sends ISO instants (e.g. from Date.toISOString()). Do not append a timezone suffix to those —
 * strings like "2026-04-19T10:00:00.000Z+05:00" are invalid and throw on toISOString().
 * For legacy naive strings, append the offset (e.g. +05:00) before parsing.
 */
function parseBookingDateTime(value, timezoneOffset) {
  const tz = timezoneOffset || "+05:00";
  const raw = String(value ?? "").trim();
  if (!raw) return new Date(NaN);
  const direct = new Date(raw);
  if (!Number.isNaN(direct.getTime())) return direct;
  return new Date(raw + tz);
}

/**
 * 🔹 Unified API: Estimate fare + optional ETA
 * Using OpenRouteService for routing
 * 
 * CRITICAL FIXES:
 * 1. Proper vehicle multiplier application
 * 2. Correct coordinate formatting for OpenRouteService (lng, lat order)
 * 3. Detailed logging for debugging
 */
export const estimateFare = async (req, res) => {
  try {
    const {
      tripType,
      pickupLocation,
      dropoffLocation,
      via = [],
      vehicleType,
      pickupCoords,
      dropoffCoords,
    } = req.method === "GET" ? req.query : req.body;

    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("💰 ESTIMATE FARE REQUEST");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("Trip Type:", tripType);
    console.log("Pickup:", pickupLocation);
    console.log("Dropoff:", dropoffLocation);
    console.log("Vehicle Type:", vehicleType);
    console.log("Pickup Coords:", pickupCoords);
    console.log("Dropoff Coords:", dropoffCoords);
    console.log("Via Points:", via);

    // Validate required parameters
    if (!pickupLocation || !dropoffLocation || !vehicleType || !tripType) {
      console.error("❌ Missing required parameters");
      return res.status(400).json({ error: "Missing required parameters" });
    }

    // Validate coordinates
    if (!pickupCoords || !dropoffCoords) {
      console.error("❌ Missing coordinates");
      return res.status(400).json({ error: "Missing pickup or dropoff coordinates" });
    }

    if (typeof pickupCoords.lat !== 'number' || typeof pickupCoords.lng !== 'number') {
      console.error("❌ Invalid pickup coordinates:", pickupCoords);
      return res.status(400).json({ error: "Invalid pickup coordinates format" });
    }

    if (typeof dropoffCoords.lat !== 'number' || typeof dropoffCoords.lng !== 'number') {
      console.error("❌ Invalid dropoff coordinates:", dropoffCoords);
      return res.status(400).json({ error: "Invalid dropoff coordinates format" });
    }

    // Validate coordinate values are within valid ranges
    if (pickupCoords.lat < -90 || pickupCoords.lat > 90 || pickupCoords.lng < -180 || pickupCoords.lng > 180) {
      console.error("❌ Pickup coordinates out of range:", pickupCoords);
      return res.status(400).json({ error: "Pickup coordinates out of valid range" });
    }

    if (dropoffCoords.lat < -90 || dropoffCoords.lat > 90 || dropoffCoords.lng < -180 || dropoffCoords.lng > 180) {
      console.error("❌ Dropoff coordinates out of range:", dropoffCoords);
      return res.status(400).json({ error: "Dropoff coordinates out of valid range" });
    }

    const bookingConfig = await FareConfig.findOne({ singleton: "FARE_CONFIG" }).lean();
    if (bookingConfig?.serviceAvailability?.airport === false) {
      return res.status(403).json({ error: "Airport service is temporarily unavailable" });
    }

    // Get fare configuration
    const fareConfig = await FareConfig.findOne();
    if (!fareConfig) {
      console.error("❌ Fare configuration missing");
      return res.status(500).json({ error: "Fare configuration missing" });
    }

    console.log("📊 Fare Config:", {
      basePerKm: fareConfig.basePerKm,
      vehicleMultipliers: fareConfig.vehicleMultipliers,
      surgeMultiplier: fareConfig.surgeMultiplier
    });

    // CRITICAL: Validate vehicle type exists in config
    const multiplier = fareConfig.vehicleMultipliers.get 
      ? fareConfig.vehicleMultipliers.get(vehicleType) 
      : fareConfig.vehicleMultipliers[vehicleType];

    if (multiplier === undefined || multiplier === null) {
      console.error("❌ Invalid vehicle type:", vehicleType);
      console.error("   Available types:", 
        fareConfig.vehicleMultipliers.get 
          ? Array.from(fareConfig.vehicleMultipliers.keys())
          : Object.keys(fareConfig.vehicleMultipliers)
      );
      return res.status(400).json({ 
        error: `Invalid vehicle type: ${vehicleType}. Available types: ${
          fareConfig.vehicleMultipliers.get 
            ? Array.from(fareConfig.vehicleMultipliers.keys()).join(', ')
            : Object.keys(fareConfig.vehicleMultipliers).join(', ')
        }`
      });
    }

    const normalizedPickup = String(pickupLocation).toLowerCase();
    const normalizedDropoff = String(dropoffLocation).toLowerCase();
    const fixedZone = (bookingConfig?.airportFareZones || []).find((zone) => {
      if (!zone?.active) return false;
      if (zone.vehicleType && zone.vehicleType !== "Any" && zone.vehicleType !== vehicleType) return false;
      return (
        normalizedPickup.includes(String(zone.pickup || "").toLowerCase()) &&
        normalizedDropoff.includes(String(zone.dropoff || "").toLowerCase())
      );
    });

    // Format waypoints correctly
    const waypoints = Array.isArray(via) 
      ? via.filter(v => v && typeof v.lat === 'number' && typeof v.lng === 'number')
      : [];

    console.log("🗺️ Calculating distance...");
    console.log("   Origin (lat,lng):", `${pickupCoords.lat},${pickupCoords.lng}`);
    console.log("   Destination (lat,lng):", `${dropoffCoords.lat},${dropoffCoords.lng}`);
    console.log("   Waypoints:", waypoints.length);

    // Calculate outward distance
    const outwardKm = await getTotalDistanceKm({
      origin: pickupCoords,
      destination: dropoffCoords,
      waypoints,
    });

    console.log("📏 Calculated outward distance:", outwardKm, "km");

    let totalKm = outwardKm;
    
    // Calculate return trip distance if two-way
    if (tripType === "two-way") {
      const returnKm = await getTotalDistanceKm({
        origin: dropoffCoords,
        destination: pickupCoords,
      });
      console.log("📏 Calculated return distance:", returnKm, "km");
      totalKm += returnKm;
    }

    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("🧮 FARE CALCULATION");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("Total Distance:", totalKm, "km");
    // console.log("Base Rate:", fareConfig.basePerKm, "PKR/km");
    console.log("Vehicle Type:", vehicleType);
    console.log("Vehicle Multiplier:", multiplier);
    console.log("Surge Multiplier:", fareConfig.surgeMultiplier || 1);
    
    const surgeMultiplier = fareConfig.surgeMultiplier || 1;
    const pricePerKm = fareConfig.basePerKm * multiplier * surgeMultiplier;
    
    // console.log("Price per KM:", pricePerKm, "PKR/km");
    // console.log("Calculation:", `${totalKm} km × ${pricePerKm} PKR/km`);
    
    // Calculate fare
    const estimatedFare = fixedZone ? Number(fixedZone.fare) : Math.round(totalKm * pricePerKm);
    
    // console.log("💵 ESTIMATED FARE:", estimatedFare, "PKR");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

    // Get ETA if coordinates provided
    let eta = null;
    try {
      const route = await getRouteAndETA(pickupCoords, dropoffCoords, waypoints);
      if (route) {
        eta = {
          distanceText: route.distanceText,
          durationText: route.durationText,
          distanceValue: route.distanceValue,
          durationValue: route.durationValue,
        };
        console.log("⏱️ ETA calculated:", eta);
      }
    } catch (etaError) {
      console.warn("⚠️ ETA calculation failed (non-critical):", etaError.message);
      // Continue without ETA - it's optional
    }

    const response = {
      totalKm: parseFloat(totalKm.toFixed(2)),
      estimatedFare,
      eta,
      perKm: pricePerKm,
      basePerKm: fareConfig.basePerKm,
      multiplier,
      surgeMultiplier,
      vehicleType,
      breakdown: {
        distance: totalKm,
        baseRate: fareConfig.basePerKm,
        vehicleMultiplier: multiplier,
        surgeMultiplier: surgeMultiplier,
        pricePerKm: pricePerKm,
        totalFare: estimatedFare,
        fixedAirportZone: fixedZone
          ? {
              name: fixedZone.name,
              pickup: fixedZone.pickup,
              dropoff: fixedZone.dropoff,
            }
          : null,
      }
    };

    console.log("✅ Returning fare estimate");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

    res.json(response);
  } catch (err) {
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.error("❌ ESTIMATE FARE ERROR");
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.error("Error:", err);
    console.error("Stack:", err.stack);
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
    res.status(500).json({ error: "Failed to estimate fare: " + err.message });
  }
};

export const createBooking = async (req, res) => {
  try {
    const {
      passengerName,
      passengerPhone,
      tripType,
      bookingDateTime,
      pickupLocation,
      dropoffLocation,
      via = [],
      returnDateTime,
      returnFrom,
      returnTo,
      vehicleType,
      noteForDriver = "",
      ccEmails = [],
      paymentMethod = "Online",
      pickupCoords,
      dropoffCoords,
      timezone // ✅ ADD THIS
    } = req.body;

    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("📝 CREATE BOOKING REQUEST");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("Passenger:", passengerName);
    console.log("Phone:", passengerPhone);
    console.log("Booking DateTime (received):", bookingDateTime);
    console.log("Timezone offset:", timezone);

    // ✅ Required fields validation
    if (
      !passengerName ||
      !passengerPhone ||
      !tripType ||
      !bookingDateTime ||
      !pickupLocation ||
      !dropoffLocation ||
      !vehicleType
    ) {
      return res.status(400).json({ error: "Missing required booking fields" });
    }

    // Validate coordinates
    if (!pickupCoords || !dropoffCoords) {
      return res.status(400).json({ error: "Missing pickup or dropoff coordinates" });
    }

    if (typeof pickupCoords.lat !== 'number' || typeof pickupCoords.lng !== 'number') {
      return res.status(400).json({ error: "Invalid pickup coordinates format" });
    }

    if (typeof dropoffCoords.lat !== 'number' || typeof dropoffCoords.lng !== 'number') {
      return res.status(400).json({ error: "Invalid dropoff coordinates format" });
    }

    const timezoneOffset = timezone || "+05:00"; // Default to PKT for legacy naive payloads
    const pickupDT = parseBookingDateTime(bookingDateTime, timezoneOffset);

    if (Number.isNaN(pickupDT.getTime())) {
      return res.status(400).json({ error: "Invalid pickup datetime" });
    }

    console.log("📅 Parsed pickup datetime:", pickupDT.toISOString());
    const minBookingInstant = new Date(Date.now() + 60 * 60 * 1000);
    if (pickupDT < minBookingInstant) {
      return res.status(400).json({ error: "Pickup datetime must be at least one hour from now" });
    }

    let returnDT = null;
    if (tripType === "two-way") {
      if (!returnDateTime || !returnFrom || !returnTo) {
        return res.status(400).json({ error: "Return trip details required for two-way booking" });
      }
      returnDT = parseBookingDateTime(returnDateTime, timezoneOffset);
      if (Number.isNaN(returnDT.getTime())) {
        return res.status(400).json({ error: "Invalid return datetime" });
      }
      if (returnDT <= pickupDT) {
        return res.status(400).json({ error: "Return datetime must be after pickup datetime" });
      }
      if (returnDT < minBookingInstant) {
        return res.status(400).json({ error: "Return datetime must be at least one hour from now" });
      }
    }

    const bookingConfig = await FareConfig.findOne({ singleton: "FARE_CONFIG" }).lean();
    if (bookingConfig?.serviceAvailability?.airport === false) {
      return res.status(403).json({ error: "Airport service is temporarily unavailable" });
    }

    // Fare configuration
    const fareConfig = await FareConfig.findOne();
    if (!fareConfig) return res.status(500).json({ error: "Fare configuration missing" });

    // Format waypoints
    const waypoints = Array.isArray(via) 
      ? via.filter(v => v && typeof v.lat === 'number' && typeof v.lng === 'number')
      : [];

    const outwardKm = await getTotalDistanceKm({
      origin: pickupCoords,
      destination: dropoffCoords,
      waypoints,
    });

    let totalKm = outwardKm;
    if (tripType === "two-way") {
      const returnKm = await getTotalDistanceKm({
        origin: returnFrom || dropoffCoords,
        destination: returnTo || pickupCoords,
      });
      totalKm += returnKm;
    }

    // Get vehicle multiplier
    const multiplier = fareConfig.vehicleMultipliers.get 
      ? fareConfig.vehicleMultipliers.get(vehicleType) 
      : fareConfig.vehicleMultipliers[vehicleType];

    if (multiplier === undefined || multiplier === null) {
      return res.status(400).json({ error: `Invalid vehicle type: ${vehicleType}` });
    }

    const normalizedPickup = String(pickupLocation).toLowerCase();
    const normalizedDropoff = String(dropoffLocation).toLowerCase();
    const fixedZone = (bookingConfig?.airportFareZones || []).find((zone) => {
      if (!zone?.active) return false;
      if (zone.vehicleType && zone.vehicleType !== "Any" && zone.vehicleType !== vehicleType) return false;
      return (
        normalizedPickup.includes(String(zone.pickup || "").toLowerCase()) &&
        normalizedDropoff.includes(String(zone.dropoff || "").toLowerCase())
      );
    });

    const surgeMultiplier = fareConfig.surgeMultiplier || 1;
    const amount = fixedZone
      ? Number(fixedZone.fare)
      : Math.round(totalKm * fareConfig.basePerKm * multiplier * surgeMultiplier);

    console.log("💰 Booking fare:", { totalKm, basePerKm: fareConfig.basePerKm, multiplier, surgeMultiplier, amount });

    // Get ETA + route if coordinates are provided
    let route = null;
    let routePolylineString = null;
    
    try {
      route = await getRouteAndETA(pickupCoords, dropoffCoords, waypoints);
      if (route && route.polyline) {
        routePolylineString = JSON.stringify(route.polyline);
        console.log("⏱️ Route fetched, polyline points:", route.polyline.length);
      }
    } catch (routeError) {
      console.warn("⚠️ Route fetch failed (non-critical):", routeError.message);
    }

    // Create booking document
    const bookingDoc = await Booking.create({
      passengerName,
      passengerPhone,
      tripType,
      bookingDateTime: pickupDT, // ✅ Now stores with correct timezone
      pickupLocation,
      dropoffLocation,
      pickupCoords,
      dropoffCoords,
      via,
      returnDateTime: returnDT, // ✅ Now stores with correct timezone
      returnFrom: tripType === "two-way" ? returnFrom : null,
      returnTo: tripType === "two-way" ? returnTo : null,
      customer: req.user._id,
      vehicleType,
      payment: {
        method: paymentMethod,
        amount,
        status: "Pending",
      },
      noteForDriver,
      ccEmails,
      status: "estimated",
      routePolyline: routePolylineString,
      eta: route
        ? {
            distanceText: route.distanceText,
            durationText: route.durationText,
            distanceValue: route.distanceValue,
            durationValue: route.durationValue,
            lastUpdated: new Date(),
          }
        : null,
        distance: totalKm,
        duration: route ? route.durationValue : null,
    });

    // Generate tracking link
    bookingDoc.trackingLinkForCustomer = buildCustomerTrackingLink({
      frontendBaseUrl: process.env.FRONTEND_APP_URL,
      bookingId: bookingDoc._id,
    });

    await bookingDoc.save();

    console.log("✅ Booking created:", bookingDoc._id);
    console.log("✅ Stored pickup time:", bookingDoc.bookingDateTime.toISOString());

    const confirmationLink = buildConfirmationLink(
      bookingDoc._id,
      'airport',
      process.env.FRONTEND_APP_URL || 'http://localhost:3000'
    );

    // Send confirmation SMS with link
    try {
      await sendSMS(
        passengerPhone,
        // `📋 Booking estimate: ${pickupLocation} → ${dropoffLocation}. Fare: ${amount} PKR. Confirm now: ${confirmationLink}`
        `📋 Booking estimate: ${pickupLocation} → ${dropoffLocation}. Fare: ${amount} dollars. Confirm now: ${confirmationLink}`  
      );
      console.log("📱 Confirmation SMS sent to:", passengerPhone);
    } catch (smsError) {
      console.error("⚠️ SMS sending failed (non-critical):", smsError.message);
    }

    res.status(201).json({ message: "Booking created", booking: bookingDoc });
  } catch (err) {
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.error("❌ CREATE BOOKING ERROR");
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.error("Error:", err);
    console.error("Stack:", err.stack);
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
    res.status(500).json({ error: "Failed to create booking: " + err.message });
  }
};

/**
 * Get booking history & upcoming
 */
export const getBookings = async (req, res) => {
  try {
    const upcoming = req.query.upcoming === "true";
    const page = Math.max(1, parseInt(req.query.page || "1"));
    const limit = Math.min(50, parseInt(req.query.limit || "10"));

    const filter = { customer: req.user._id, rideCategory: "airport" };
    if (upcoming) {
      filter.bookingDateTime = { $gte: new Date() };
      filter.status = { $nin: ["cancelled", "completed"] };
    }

    const [total, bookings] = await Promise.all([
      Booking.countDocuments(filter),
      Booking.find(filter)
        .sort({ bookingDateTime: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ]);

    res.json({ total, page, limit, bookings });
  } catch (err) {
    console.error("❌ getBookings error:", err);
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
};

/**
 * Cancel booking with refund calculation
 */
export const cancelBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(bookingId))
      return res.status(400).json({ error: "Invalid booking id" });

    const booking = await Booking.findOne({
      _id: bookingId,
      customer: req.user._id,
    }).populate('customer', 'phone phoneNumber');

    if (!booking) return res.status(404).json({ error: "Booking not found" });
    
    if (["in-progress", "completed"].includes(booking.status)) {
      return res.status(400).json({ error: "Cannot cancel booking at this stage" });
    }

    // Calculate refund
    const refundInfo = await calculateRefund({
      paidAmount: booking.payment.amount,
      serviceType: 'airport',
      pickupDateTime: booking.bookingDateTime
    });

    // Process refund if payment was made
    if (refundInfo.refundAmount > 0 && 
        booking.payment.status === "Paid" && 
        booking.payment.paymentIntentId) {
      try {
        const refundResult = await stripe.refunds.create({
          payment_intent: booking.payment.paymentIntentId,
          amount: Math.round(refundInfo.refundAmount * 100),
          reason: 'requested_by_customer',
          metadata: {
            bookingId: booking._id.toString(),
            serviceType: 'airport'
          }
        });

        booking.payment.status = "Refunded";
        booking.payment.refundAmount = refundInfo.refundAmount;
        booking.payment.refundReason = refundInfo.reason;
        booking.payment.refundDate = new Date();
      } catch (stripeError) {
        console.error("Refund failed:", stripeError);
        return res.status(500).json({ error: "Refund processing failed" });
      }
    }

    booking.status = "cancelled";
    booking.cancellationDate = new Date();
    await booking.save();

    const phone = booking.passengerPhone;
    if (phone) {
      const refundMsg = refundInfo.refundAmount > 0 
        // ? `Refund of ${refundInfo.refundAmount} PKR will be processed within 5-7 business days.`
        ? `Refund of $ ${refundInfo.refundAmount} has been initiated. ${refundInfo.reason}`
        : refundInfo.reason;
      
      await sendSMS(phone, `❌ Your booking ${booking._id} has been cancelled. ${refundMsg}`);
    }

    emitBookingUpdate(booking);
    
    res.json({ 
      success: true,
      message: "Booking cancelled", 
      booking,
      refundInfo 
    });
  } catch (err) {
    console.error("❌ cancelBooking error:", err);
    res.status(500).json({ error: "Failed to cancel booking" });
  }
};

/**
 * Get booking details
 */
export const getBookingDetails = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(bookingId))
      return res.status(400).json({ error: "Invalid booking id" });

    const booking = await Booking.findOne({
      _id: bookingId,
      customer: req.user._id,
    });
    if (!booking) return res.status(404).json({ error: "Booking not found" });

    // Parse polyline if it's stored as JSON string
    if (booking.routePolyline && typeof booking.routePolyline === 'string') {
      try {
        booking.routePolyline = JSON.parse(booking.routePolyline);
      } catch (e) {
        console.warn("Failed to parse routePolyline:", e);
      }
    }

    res.json(booking);
  } catch (err) {
    console.error("❌ getBookingDetails error:", err);
    res.status(500).json({ error: "Failed to fetch booking details" });
  }
};

/**
 * Update booking (only before driver assignment)
 */
export const updateBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(bookingId))
      return res.status(400).json({ error: "Invalid booking id" });

    const booking = await Booking.findOne({
      _id: bookingId,
      customer: req.user._id,
    });

    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (booking.status === "driver-assigned")
      return res
        .status(400)
        .json({ error: "Cannot update booking after driver assignment" });

    Object.assign(booking, req.body);
    await booking.save();

    emitBookingUpdate(booking);
    res.json({ message: "Booking updated", booking });
  } catch (err) {
    console.error("❌ updateBooking error:", err);
    res.status(500).json({ error: "Failed to update booking" });
  }
};

export const calculateRoute = async (req, res) => {
  const { from, to } = req.body;
  // const { to } = req.body;
  // const from = { lat: 40.730610, lng: -73.935242 }; // Example fixed point (e.g., airport coordinates)

  console.log("🔍 Received coordinates:");
  console.log("  From:", from);
  console.log("  To:", to);

  // Validate coordinates
  if (!from || !to || !from.lat || !from.lng || !to.lat || !to.lng) {
    return res.status(400).json({ error: "Invalid coordinates" });
  }

  try {
    console.log("📍 Calculating route directly (no snapping needed for airports)");
    console.log("  From: lat=", from.lat, "lng=", from.lng);
    console.log("  To: lat=", to.lat, "lng=", to.lng);

    // ✅ FIXED: Use GeoJSON endpoint directly without snapping
    // Airport coordinates are already precise, no need to snap
    const orsRes = await axios.post(
      "https://api.openrouteservice.org/v2/directions/driving-car/geojson",
      {
        coordinates: [
          [from.lng, from.lat],  // [lng, lat] for ORS
          [to.lng, to.lat],      // [lng, lat] for ORS
        ],
        radiuses: [2000, 2000], // 2km snapping radius for airports
        instructions: false,
      },
      {
        headers: {
          Authorization: process.env.OPENROUTE_API_KEY,
          "Content-Type": "application/json",
        },
        timeout: 35000,
      }
    );

    const route = orsRes.data.features[0];
    
    console.log("✅ Route calculated successfully");
    console.log(`   Distance: ${(route.properties.summary.distance / 1000).toFixed(2)} km`);
    console.log(`   Duration: ${Math.round(route.properties.summary.duration / 60)} mins`);

    // GeoJSON coordinates are [lng, lat], convert to [lat, lng] for Leaflet
    const leafletCoords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);

    console.log(`   Polyline points: ${leafletCoords.length}`);

    res.json({
      coordinates: leafletCoords, // [lat, lng] for Leaflet
      distance: route.properties.summary.distance,
      duration: route.properties.summary.duration,
      distanceText: `${(route.properties.summary.distance / 1000).toFixed(2)} km`,
      durationText: `${Math.round(route.properties.summary.duration / 60)} mins`,
    });
  } catch (e) {
    console.error("❌ ORS Route error:", e.response?.data || e.message);
    
    // Provide more helpful error message
    const errorMsg = e.response?.data?.error?.message || e.message;
    console.error("   Error details:", errorMsg);
    
    return res.status(503).json({ 
      error: "Route service unavailable",
      details: errorMsg
    });
  }
};