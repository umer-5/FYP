import mongoose from "mongoose";
import { RentACarBooking } from "../models/rentACarBooking.js";
import { FareConfig, RentACarFareConfig } from "../models/fareConfig.js";
import sendSMS from "../utils/sendSMS.js";
import { buildConfirmationLink } from '../utils/confirmationLink.js';
import { calculateRefund } from "../utils/refundCalculator.js";
import stripe from "../utils/stripe.js";

/**
 * 🔹 Get fare configuration for rent-a-car
 */
export const getFareConfig = async (req, res) => {
  try {
    const fareConfig = await RentACarFareConfig.findOne({ singleton: "FARE_CONFIG_RENT_A_CAR" });
    if (!fareConfig) return res.status(500).json({ error: "Fare configuration not found" });

    const mainFare = await FareConfig.findOne({ singleton: "FARE_CONFIG" }).lean();

    res.json({
      baseRatePerHour: fareConfig.baseRatePerHour,
      vehicleMultipliers: fareConfig.vehicleMultipliers,
      surgeMultiplier: fareConfig.surgeMultiplier,
      minimumFare: fareConfig.minimumFare,
      /** Same flags as airport/city (Reports → Vehicle Types); rent-a-car UI should hide disabled types. */
      vehicleTypes: mainFare?.vehicleTypes ?? null,
    });
  } catch (err) {
    console.error("❌ getFareConfig error:", err);
    res.status(500).json({ error: "Failed to get fare configuration" });
  }
};

/**
 * 🔹 Estimate fare for rent-a-car
 */
export const estimateFare = async (req, res) => {
  try {
    const { vehicleType, pickupDateTime, returnDateTime } = req.body;

    if (!vehicleType || !pickupDateTime || !returnDateTime) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const bookingConfig = await FareConfig.findOne({ singleton: "FARE_CONFIG" }).lean();
    if (bookingConfig?.serviceAvailability?.rentACar === false) {
      return res.status(403).json({ error: "Rent-a-car service is temporarily unavailable" });
    }

    const fareConfig = await RentACarFareConfig.findOne({ singleton: "FARE_CONFIG_RENT_A_CAR" });
    if (!fareConfig) return res.status(500).json({ error: "Fare configuration not found" });

    const start = new Date(pickupDateTime);
    const end = new Date(returnDateTime);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ error: "Invalid pickup or return datetime" });
    }

    const minPickupInstant = new Date(Date.now() + 60 * 60 * 1000);
    if (start < minPickupInstant) {
      return res.status(400).json({ error: "Pickup datetime must be at least one hour from now" });
    }
    
    if (end <= start) {
      return res.status(400).json({ error: "Return datetime must be after pickup datetime" });
    }

    const durationHours = Math.ceil((end - start) / (1000 * 60 * 60)); // round up

    const vehicleMultiplier = fareConfig.vehicleMultipliers[vehicleType];
    if (vehicleMultiplier === undefined || vehicleMultiplier === null) {
      return res.status(400).json({ 
        error: `Invalid vehicle type: ${vehicleType}. Available types: ${Object.keys(fareConfig.vehicleMultipliers).join(', ')}`
      });
    }

    let fare = durationHours * fareConfig.baseRatePerHour * vehicleMultiplier;
    if (fare < fareConfig.minimumFare) fare = fareConfig.minimumFare;

    fare = Math.round(fare * (fareConfig.surgeMultiplier || 1));

    res.json({ 
      estimatedFare: fare, 
      durationHours, 
      vehicleMultiplier,
      baseRatePerHour: fareConfig.baseRatePerHour,
      surgeMultiplier: fareConfig.surgeMultiplier
    });
  } catch (err) {
    console.error("❌ estimateFare error:", err);
    res.status(500).json({ error: "Failed to estimate fare: " + err.message });
  }
};

export const createBooking = async (req, res) => {
  try {
    const { 
      vehicleType, 
      pickupDateTime, 
      returnDateTime, 
      paymentMethod, 
      note,
      pickupLocation,
      returnLocation,
      pickupCoords,
      returnCoords,
      timezone // ✅ ADD THIS
    } = req.body;

    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("📝 CREATE RENT-A-CAR BOOKING REQUEST");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("Vehicle Type:", vehicleType);
    console.log("Pickup Location:", pickupLocation);
    console.log("Pickup DateTime (received):", pickupDateTime);
    console.log("Timezone offset:", timezone);

    if (!vehicleType || !pickupDateTime || !returnDateTime || !paymentMethod) {
      return res.status(400).json({ error: "Missing required booking fields" });
    }

    // Validate pickup coordinates are provided
    if (!pickupLocation || !pickupCoords) {
      return res.status(400).json({ error: "Pickup location and coordinates are required" });
    }

    if (typeof pickupCoords.lat !== 'number' || typeof pickupCoords.lng !== 'number') {
      return res.status(400).json({ error: "Invalid pickup coordinates format" });
    }

    const bookingConfig = await FareConfig.findOne({ singleton: "FARE_CONFIG" }).lean();
    if (bookingConfig?.serviceAvailability?.rentACar === false) {
      return res.status(403).json({ error: "Rent-a-car service is temporarily unavailable" });
    }

    // Calculate fare
    const fareConfig = await RentACarFareConfig.findOne({ singleton: "FARE_CONFIG_RENT_A_CAR" });
    if (!fareConfig) return res.status(500).json({ error: "Fare configuration not found" });

    // ✅ Parse dates with timezone offset
    const timezoneOffset = timezone || '+05:00'; // Default to PKT if not provided
    const start = new Date(pickupDateTime + timezoneOffset);
    const end = new Date(returnDateTime + timezoneOffset);
    
    console.log("📅 Parsed dates:");
    console.log("  Start (with TZ):", start.toISOString());
    console.log("  End (with TZ):", end.toISOString());
    
    // Validate dates
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ error: "Invalid pickup or return datetime" });
    }
    
    const minPickupInstant = new Date(Date.now() + 60 * 60 * 1000);
    if (start < minPickupInstant) {
      return res.status(400).json({ error: "Pickup datetime must be at least one hour from now" });
    }
    
    if (end <= start) {
      return res.status(400).json({ error: "Return datetime must be after pickup datetime" });
    }

    const durationHours = Math.ceil((end - start) / (1000 * 60 * 60));
    
    // Get vehicle multiplier
    const multiplier = fareConfig.vehicleMultipliers[vehicleType];
    if (multiplier === undefined || multiplier === null) {
      return res.status(400).json({ 
        error: `Invalid vehicle type: ${vehicleType}. Available types: ${Object.keys(fareConfig.vehicleMultipliers).join(', ')}`
      });
    }

    let amount = durationHours * fareConfig.baseRatePerHour * multiplier;
    if (amount < fareConfig.minimumFare) amount = fareConfig.minimumFare;
    amount = Math.round(amount * (fareConfig.surgeMultiplier || 1));

    console.log("💰 Calculated fare:", { durationHours, multiplier, amount });

    const booking = await RentACarBooking.create({
      customer: req.user._id,
      vehicleType,
      pickupLocation,
      returnLocation: returnLocation || pickupLocation,
      pickupCoords,
      returnCoords: returnCoords || pickupCoords,
      pickupDateTime: start, // ✅ Now stores with correct timezone
      returnDateTime: end,   // ✅ Now stores with correct timezone
      payment: {
        method: paymentMethod,
        amount,
        status: "Pending"
      },
      note: note || "",
      status: "estimated"
    });

    console.log("✅ Rent-a-Car booking created:", booking._id);
    console.log("✅ Stored pickup time:", booking.pickupDateTime.toISOString());

    const confirmationLink = buildConfirmationLink(
      booking._id,
      'rent-a-car',
      process.env.FRONTEND_APP_URL || 'http://localhost:3000'
    );
    console.log("🔗 Confirmation link:", confirmationLink);

    if (req.user.phone || req.user.phoneNumber) {
      const phone = req.user.phone || req.user.phoneNumber;
      await sendSMS(
        phone,
        // `📋 Rent-a-Car: ${pickupLocation}. ${durationHours}h rental. Fare: ${amount} PKR. Confirm: ${confirmationLink}`
        `📋 Rent-a-Car: ${pickupLocation}. ${durationHours}h rental. Fare: ${amount} dollars. Confirm: ${confirmationLink}`
      );
    }

    res.status(201).json({ message: "Booking created", booking });
  } catch (err) {
    console.error("❌ createBooking error:", err);
    res.status(500).json({ error: "Failed to create booking: " + err.message });
  }
};

/**
 * 🔹 Get bookings for the logged-in customer
 */
export const getMyBookings = async (req, res) => {
  try {
    const bookings = await RentACarBooking.find({ customer: req.user._id }).sort({ pickupDateTime: -1 });
    res.json({ bookings });
  } catch (err) {
    console.error("❌ getMyBookings error:", err);
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
};

/**
 * 🔹 Get all bookings (Admin)
 */
export const getAllBookings = async (req, res) => {
  try {
    const bookings = await RentACarBooking.find().populate("customer", "name phone email").sort({ pickupDateTime: -1 });
    res.json({ bookings });
  } catch (err) {
    console.error("❌ getAllBookings error:", err);
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
};

/**
 * 🔹 Update booking (only before start)
 */
export const updateBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(bookingId)) return res.status(400).json({ error: "Invalid booking id" });

    const booking = await RentACarBooking.findOne({ _id: bookingId, customer: req.user._id });
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (booking.status !== "pending" && booking.status !== "confirmed") {
      return res.status(400).json({ error: "Cannot update booking in current status" });
    }

    Object.assign(booking, req.body);
    await booking.save();
    res.json({ message: "Booking updated", booking });
  } catch (err) {
    console.error("❌ updateBooking error:", err);
    res.status(500).json({ error: "Failed to update booking" });
  }
};

export const cancelBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(bookingId)) 
      return res.status(400).json({ error: "Invalid booking id" });

    const booking = await RentACarBooking.findOne({ 
      _id: bookingId, 
      customer: req.user._id 
    });
    
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (!["estimated", "confirmed", "pending"].includes(booking.status)) {
      return res.status(400).json({ error: "Cannot cancel booking in current status" });
    }

    // Calculate refund
    const refundInfo = await calculateRefund({
      paidAmount: booking.payment.amount,
      serviceType: 'rentACar',
      pickupDateTime: booking.pickupDateTime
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
    
    const phone = req.user.phone || req.user.phoneNumber;
    if (phone) {
      const refundMsg = refundInfo.refundAmount > 0 
        // ? `Refund of ${refundInfo.refundAmount} PKR will be processed.`
        ? `Refund of $ ${refundInfo.refundAmount} has been initiated.`
        : refundInfo.reason;
      await sendSMS(phone, `❌ Rent-a-Car booking cancelled. ${refundMsg}`);
    }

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
 * 🔹 Admin: Mark booking as completed
 */
export const completeBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(bookingId)) return res.status(400).json({ error: "Invalid booking id" });

    const booking = await RentACarBooking.findById(bookingId);
    if (!booking) return res.status(404).json({ error: "Booking not found" });

    booking.status = "completed";
    await booking.save();
    res.json({ message: "Booking marked as completed", booking });
  } catch (err) {
    console.error("❌ completeBooking error:", err);
    res.status(500).json({ error: "Failed to complete booking" });
  }
};