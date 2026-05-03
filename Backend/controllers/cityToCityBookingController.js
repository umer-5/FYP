import { CityToCityBooking } from "../models/cityToCityBooking.js";
import { FareConfig } from "../models/fareConfig.js";
import { getTotalDistanceKm } from "../utils/distanceCalculator.js";
import sendSMS from "../utils/sendSMS.js";
import { emitBookingUpdate } from "../utils/socket.js";
import { getRouteAndETA } from "../utils/routeAndETA.js";
import { buildConfirmationLink } from "../utils/confirmationLink.js";
import { calculateRefund } from "../utils/refundCalculator.js";
import stripe from "../utils/stripe.js";

/**
 * 📌 Estimate fare for City-to-City booking
 */
/**
 * 📌 Estimate fare for City-to-City booking
 */
export const estimateFareCityToCity = async (req, res) => {
  try {
    const {
      originCity,
      destinationCity,
      originCoords,
      destinationCoords,
      vehicleType,
      passengers = 1,
      returnDateTime // ✅ ADD THIS - check if it's a round trip
    } = req.body;

    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("💰 CITY-TO-CITY FARE ESTIMATE REQUEST");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("Origin City:", originCity);
    console.log("Destination City:", destinationCity);
    console.log("Vehicle Type:", vehicleType);
    console.log("Origin Coords:", originCoords);
    console.log("Destination Coords:", destinationCoords);
    console.log("Passengers:", passengers);
    console.log("Return DateTime:", returnDateTime); // ✅ Log this

    if (!originCity || !destinationCity || !vehicleType) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const bookingConfig = await FareConfig.findOne({ singleton: "FARE_CONFIG" }).lean();
    if (bookingConfig?.serviceAvailability?.cityToCity === false) {
      return res.status(403).json({ error: "City-to-city service is temporarily unavailable" });
    }

    const fareConfig = await FareConfig.findOne();
    if (!fareConfig) {
      return res.status(500).json({ error: "Fare configuration missing" });
    }

    // Validate coordinates
    if (!originCoords || !destinationCoords) {
      return res.status(400).json({ error: "Missing origin or destination coordinates" });
    }

    if (typeof originCoords.lat !== 'number' || typeof originCoords.lng !== 'number') {
      console.error("❌ Invalid origin coordinates:", originCoords);
      return res.status(400).json({ error: "Invalid origin coordinates format" });
    }

    if (typeof destinationCoords.lat !== 'number' || typeof destinationCoords.lng !== 'number') {
      console.error("❌ Invalid destination coordinates:", destinationCoords);
      return res.status(400).json({ error: "Invalid destination coordinates format" });
    }

    // ✅ Calculate outward distance
    console.log("🗺️ Calculating outward distance...");
    const outwardKm = await getTotalDistanceKm({
      origin: originCoords,
      destination: destinationCoords,
      waypoints: []
    });

    console.log("📏 Outward distance:", outwardKm, "km");

    let totalKm = outwardKm;

    // ✅ FIX: Add return distance if returnDateTime is provided
    if (returnDateTime) {
      console.log("🗺️ Calculating return distance...");
      const returnKm = await getTotalDistanceKm({
        origin: destinationCoords,
        destination: originCoords,
        waypoints: []
      });
      console.log("📏 Return distance:", returnKm, "km");
      totalKm += returnKm;
    }

    console.log("📏 Total distance:", totalKm, "km");

    // Get vehicle multiplier (same logic as airport booking)
    const multiplier = fareConfig.vehicleMultipliers.get 
      ? fareConfig.vehicleMultipliers.get(vehicleType) 
      : fareConfig.vehicleMultipliers[vehicleType];

    if (multiplier === undefined || multiplier === null) {
      console.error("❌ Invalid vehicle type:", vehicleType);
      return res.status(400).json({ 
        error: `Invalid vehicle type: ${vehicleType}. Available types: ${
          fareConfig.vehicleMultipliers.get 
            ? Array.from(fareConfig.vehicleMultipliers.keys()).join(', ')
            : Object.keys(fareConfig.vehicleMultipliers).join(', ')
        }`
      });
    }

    const routeConfig = (bookingConfig?.intercityRoutes || []).find((route) => {
      if (!route?.active) return false;
      const sameDirection =
        String(route.origin || "").toLowerCase() === String(originCity || "").toLowerCase() &&
        String(route.destination || "").toLowerCase() === String(destinationCity || "").toLowerCase();
      const reverseDirection =
        String(route.origin || "").toLowerCase() === String(destinationCity || "").toLowerCase() &&
        String(route.destination || "").toLowerCase() === String(originCity || "").toLowerCase();
      return sameDirection || reverseDirection;
    });

    const surgeMultiplier = fareConfig.surgeMultiplier || 1;
    let estimatedFare = Math.round(totalKm * fareConfig.basePerKm * multiplier * surgeMultiplier);
    if (routeConfig?.fareMode === "fixed") {
      estimatedFare = Number(routeConfig.fixedFare || 0);
    } else if (routeConfig?.fareMode === "dynamic" && Number(routeConfig.dynamicPerKm) > 0) {
      estimatedFare = Math.round(totalKm * Number(routeConfig.dynamicPerKm) * multiplier * surgeMultiplier);
    }
    
    // Apply minimum fare if configured
    const minimumFare = fareConfig.minimumFare || 0;
    if (estimatedFare < minimumFare) {
      estimatedFare = minimumFare;
    }

    // console.log("💵 Calculated fare:", estimatedFare, "PKR");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

    res.json({
      distanceKm: parseFloat(totalKm.toFixed(2)), // ✅ Return total distance
      estimatedFare,
      perKmRate: fareConfig.basePerKm,
      multiplier,
      surgeMultiplier,
      minimumFare,
      isRoundTrip: !!returnDateTime // ✅ Indicate if it's a round trip
    });
  } catch (err) {
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.error("❌ CITY-TO-CITY FARE ESTIMATE ERROR");
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.error("Error:", err);
    console.error("Stack:", err.stack);
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
    res.status(500).json({ error: "Failed to estimate fare: " + err.message });
  }
};

export const createCityToCityBooking = async (req, res) => {
  try {
    const {
      originCity,
      destinationCity,
      originCoords,
      destinationCoords,
      departureDateTime,
      returnDateTime,
      passengers,
      vehicleType,
      paymentMethod = "Online",
      note = "",
      timezone // ✅ ADD THIS
    } = req.body;

    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("📝 CREATE CITY-TO-CITY BOOKING REQUEST");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("Origin City:", originCity);
    console.log("Destination City:", destinationCity);
    console.log("Departure DateTime (received):", departureDateTime);
    console.log("Timezone offset:", timezone);

    if (!originCity || !destinationCity || !departureDateTime || !passengers || !vehicleType) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Validate coordinates
    if (!originCoords || !destinationCoords) {
      return res.status(400).json({ error: "Missing origin or destination coordinates" });
    }

    if (typeof originCoords.lat !== 'number' || typeof originCoords.lng !== 'number') {
      return res.status(400).json({ error: "Invalid origin coordinates format" });
    }

    if (typeof destinationCoords.lat !== 'number' || typeof destinationCoords.lng !== 'number') {
      return res.status(400).json({ error: "Invalid destination coordinates format" });
    }

    // ✅ Parse dates with timezone offset
    const timezoneOffset = timezone || '+05:00'; // Default to PKT if not provided
    const departureDT = new Date(departureDateTime + timezoneOffset);
    
    console.log("📅 Parsed departure datetime:");
    console.log("  With TZ:", departureDT.toISOString());
    
    if (isNaN(departureDT.getTime())) {
      return res.status(400).json({ error: "Invalid departure datetime" });
    }
    const minDepartureInstant = new Date(Date.now() + 60 * 60 * 1000);
    if (departureDT < minDepartureInstant) {
      return res.status(400).json({ error: "Departure datetime must be at least one hour from now" });
    }

    let returnDT = null;
    if (returnDateTime) {
      returnDT = new Date(returnDateTime + timezoneOffset);
      if (isNaN(returnDT.getTime())) {
        return res.status(400).json({ error: "Invalid return datetime" });
      }
      if (returnDT <= departureDT) {
        return res.status(400).json({ error: "Return datetime must be after departure datetime" });
      }
    }

    const bookingConfig = await FareConfig.findOne({ singleton: "FARE_CONFIG" }).lean();
    if (bookingConfig?.serviceAvailability?.cityToCity === false) {
      return res.status(403).json({ error: "City-to-city service is temporarily unavailable" });
    }

    const fareConfig = await FareConfig.findOne();
    if (!fareConfig) return res.status(500).json({ error: "Fare configuration missing" });

    // Calculate distance using same method as airport booking
    const outwardKm = await getTotalDistanceKm({
      origin: originCoords,
      destination: destinationCoords,
      waypoints: []
    });

    console.log("📏 Outward distance:", outwardKm, "km");

    let totalKm = outwardKm;
    
    // Calculate return trip if provided
    if (returnDT) {
      const returnKm = await getTotalDistanceKm({
        origin: destinationCoords,
        origin: originCoords,
        waypoints: []
      });
      console.log("📏 Return distance:", returnKm, "km");
      totalKm += returnKm;
    }

    // Get vehicle multiplier
    const multiplier = fareConfig.vehicleMultipliers.get 
      ? fareConfig.vehicleMultipliers.get(vehicleType) 
      : fareConfig.vehicleMultipliers[vehicleType];

    if (multiplier === undefined || multiplier === null) {
      return res.status(400).json({ 
        error: `Invalid vehicle type: ${vehicleType}`
      });
    }

    const routeConfig = (bookingConfig?.intercityRoutes || []).find((route) => {
      if (!route?.active) return false;
      const sameDirection =
        String(route.origin || "").toLowerCase() === String(originCity || "").toLowerCase() &&
        String(route.destination || "").toLowerCase() === String(destinationCity || "").toLowerCase();
      const reverseDirection =
        String(route.origin || "").toLowerCase() === String(destinationCity || "").toLowerCase() &&
        String(route.destination || "").toLowerCase() === String(originCity || "").toLowerCase();
      return sameDirection || reverseDirection;
    });

    const surgeMultiplier = fareConfig.surgeMultiplier || 1;
    let amount = Math.round(totalKm * fareConfig.basePerKm * multiplier * surgeMultiplier);
    if (routeConfig?.fareMode === "fixed") {
      amount = Number(routeConfig.fixedFare || 0);
    } else if (routeConfig?.fareMode === "dynamic" && Number(routeConfig.dynamicPerKm) > 0) {
      amount = Math.round(totalKm * Number(routeConfig.dynamicPerKm) * multiplier * surgeMultiplier);
    }
    
    // Apply minimum fare
    const minimumFare = fareConfig.minimumFare || 0;
    if (amount < minimumFare) {
      amount = minimumFare;
    }

    console.log("💰 Booking fare:", { totalKm, basePerKm: fareConfig.basePerKm, multiplier, surgeMultiplier, amount });

    // Get route and ETA (optional, non-critical)
    let route = null;
    try {
      route = await getRouteAndETA(originCoords, destinationCoords, []);
      if (route) {
        console.log("⏱️ Route fetched:", route.distanceText, route.durationText);
      }
    } catch (routeError) {
      console.warn("⚠️ Route fetch failed (non-critical):", routeError.message);
    }

    const booking = await CityToCityBooking.create({
      customer: req.user._id,
      originCity,
      destinationCity,
      originCoords,
      destinationCoords,
      departureDateTime: departureDT, // ✅ Now stores with correct timezone
      returnDateTime: returnDT, // ✅ Now stores with correct timezone
      passengers,
      vehicleType,
      payment: {
        method: paymentMethod,
        amount,
        status: "Pending"
      },
      note,
      status: "estimated",
      distance: route ? route.distanceText : `${totalKm.toFixed(1)} km`,
      duration: route ? route.durationText : null
    });

    console.log("✅ City-to-City booking created:", booking._id);
    console.log("✅ Stored departure time:", booking.departureDateTime.toISOString());

    const confirmationLink = buildConfirmationLink(
      booking._id,
      'city-to-city',
      process.env.FRONTEND_APP_URL || 'http://localhost:3000'
    );
    console.log("🔗 Confirmation link generated:", confirmationLink);

    if (req.user.phone || req.user.phoneNumber) {
      try {
        const phone = req.user.phone || req.user.phoneNumber;
        await sendSMS(
          phone,
          // `📋 ${originCity} → ${destinationCity}. Fare: ${amount} PKR. Confirm: ${confirmationLink}`
          `📋 Your City-to-City booking from ${originCity} to ${destinationCity} is created. Fare: ${amount} PKR. Please confirm your booking: ${confirmationLink}`
        );
        console.log("📱 Confirmation SMS sent");
      } catch (smsError) {
        console.error("⚠️ SMS failed:", smsError.message);
      }
    }

    res.status(201).json({ message: "Booking created", booking });
  } catch (err) {
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.error("❌ CREATE CITY-TO-CITY BOOKING ERROR");
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.error("Error:", err);
    console.error("Stack:", err.stack);
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
    res.status(500).json({ error: "Failed to create booking: " + err.message });
  }
};

/**
 * 📌 Get all bookings of the customer
 */
export const getCustomerCityToCityBookings = async (req, res) => {
  try {
    const bookings = await CityToCityBooking.find({ customer: req.user._id })
      .sort({ departureDateTime: -1 });

    res.json({ success: true, data: bookings });
  } catch (err) {
    console.error("❌ getCustomerCityToCityBookings error:", err);
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
};

/**
 * 📌 Update booking (only before confirmed)
 */
export const updateCityToCityBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await CityToCityBooking.findOne({ _id: id, customer: req.user._id });

    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (["in-progress", "completed", "cancelled"].includes(booking.status)) {
      return res.status(400).json({ error: "Cannot update booking at this stage" });
    }

    Object.assign(booking, req.body);
    await booking.save();
    emitBookingUpdate(booking);

    res.json({ message: "Booking updated", booking });
  } catch (err) {
    console.error("❌ updateCityToCityBooking error:", err);
    res.status(500).json({ error: "Failed to update booking" });
  }
};

export const cancelCityToCityBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await CityToCityBooking.findOne({ _id: id, customer: req.user._id })
      .populate('customer', 'phone phoneNumber');

    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (["in-progress", "completed"].includes(booking.status)) {
      return res.status(400).json({ error: "Cannot cancel at this stage" });
    }

    // Calculate refund
    const refundInfo = await calculateRefund({
      paidAmount: booking.payment.amount,
      serviceType: 'cityToCity',
      pickupDateTime: booking.departureDateTime
    });

    // Process refund
    if (refundInfo.refundAmount > 0 && 
        booking.payment.status === "Paid" && 
        booking.payment.paymentIntentId) {
      try {
        await stripe.refunds.create({
          payment_intent: booking.payment.paymentIntentId,
          amount: Math.round(refundInfo.refundAmount * 100),
          reason: 'requested_by_customer'
        });

        booking.payment.status = "Refunded";
        booking.payment.refundAmount = refundInfo.refundAmount;
        booking.payment.refundReason = refundInfo.reason;
        booking.payment.refundDate = new Date();
      } catch (stripeError) {
        return res.status(500).json({ error: "Refund processing failed" });
      }
    }

    booking.status = "cancelled";
    await booking.save();
    emitBookingUpdate(booking);

    const phone = req.user.phone || req.user.phoneNumber;
    if (phone) {
      const refundMsg = refundInfo.refundAmount > 0 
        // ? `Refund of ${refundInfo.refundAmount} PKR will be processed.`
          ? `Refund of ${refundInfo.refundAmount} dollars has been processed.`
        : refundInfo.reason;
      await sendSMS(phone, `❌ City-to-City booking cancelled. ${refundMsg}`);
    }

    res.json({ 
      success: true,
      message: "Booking cancelled", 
      booking,
      refundInfo 
    });
  } catch (err) {
    console.error("❌ cancelCityToCityBooking error:", err);
    res.status(500).json({ error: "Failed to cancel booking" });
  }
};

/**
 * 📌 Admin: Get all City-to-City bookings
 */
export const getAllCityToCityBookings = async (req, res) => {
  try {
    const bookings = await CityToCityBooking.find()
      .populate("customer", "name phone email")
      .sort({ departureDateTime: -1 });

    res.json({ success: true, data: bookings });
  } catch (err) {
    console.error("❌ getAllCityToCityBookings error:", err);
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
};