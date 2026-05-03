import mongoose from "mongoose";
import Booking from "../models/airportBookings.js";
import { CityToCityBooking } from "../models/cityToCityBooking.js";
import { RentACarBooking } from "../models/rentACarBooking.js";
import sendSMS from "../utils/sendSMS.js";
import { emitBookingUpdate } from "../utils/socket.js";
import crypto from "node:crypto";

/**
 * Confirm booking via POST request
 * Requires serviceType in body to determine which model to use
 */
export const confirmBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { serviceType } = req.body; // 'airport', 'city-to-city', or 'rent-a-car'

    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("✅ BOOKING CONFIRMATION REQUEST");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("Booking ID:", bookingId);
    console.log("Service Type:", serviceType);

    // Determine which model to use
    let Model;
    switch (serviceType) {
      case 'airport':
        Model = Booking;
        break;
      case 'city-to-city':
        Model = CityToCityBooking;
        break;
      case 'rent-a-car':
        Model = RentACarBooking;
        break;
      default:
        return res.status(400).json({ error: "Invalid service type. Must be 'airport', 'city-to-city', or 'rent-a-car'" });
    }

    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ error: "Invalid booking ID" });
    }

    const booking = await Model.findById(bookingId).populate('customer', 'fullName phone phoneNumber');
    
    if (!booking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    // Check if already confirmed or beyond estimated status
    if (booking.status === 'confirmed') {
      console.log("⚠️ Booking already confirmed");
      return res.status(200).json({ 
        message: "Booking already confirmed",
        booking,
        alreadyConfirmed: true
      });
    }

    if (booking.status !== 'estimated') {
      return res.status(400).json({ 
        error: `Cannot confirm booking with status: ${booking.status}. Only 'estimated' bookings can be confirmed.` 
      });
    }

    // Update status to confirmed
    booking.status = 'confirmed';
    await booking.save();

    console.log(`✅ Booking ${bookingId} confirmed successfully`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

    // Now emit booking update for real-time tracking in admin dashboard
    try {
      emitBookingUpdate(booking);
      console.log("📡 Booking update emitted to admin dashboard");
    } catch (socketError) {
      console.error("⚠️ Socket emission failed (non-critical):", socketError.message);
    }

    // Send confirmation SMS
    const phone = booking.passengerPhone || booking.customer?.phone || booking.customer?.phoneNumber;
    if (phone) {
      try {
        await sendSMS(
          phone,
          `✅ Booking confirmed! Ref: ${booking._id}. We will assign a driver shortly and notify you.`
        );
        console.log("📱 Confirmation SMS sent to:", phone);
      } catch (smsError) {
        console.error("⚠️ Confirmation SMS failed (non-critical):", smsError.message);
      }
    }

    res.status(200).json({ 
      success: true,
      message: "Booking confirmed successfully", 
      booking 
    });

  } catch (err) {
    console.error("❌ confirmBooking error:", err);
    res.status(500).json({ error: "Failed to confirm booking: " + err.message });
  }
};

/**
 * 🔐 SECURE VERSION: Confirm booking with token (no authentication required)
 * This allows customers to confirm via SMS link without logging in
 */
export const confirmBookingWithToken = async (req, res) => {
  try {
    const { bookingId, token } = req.params;
    const { serviceType } = req.query; // Pass as query param in the URL

    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("✅ BOOKING CONFIRMATION WITH TOKEN");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("Booking ID:", bookingId);
    console.log("Service Type:", serviceType);

    let Model;
    switch (serviceType) {
      case 'airport':
        Model = Booking;
        break;
      case 'city-to-city':
        Model = CityToCityBooking;
        break;
      case 'rent-a-car':
        Model = RentACarBooking;
        break;
      default:
        return res.status(400).json({ error: "Invalid service type" });
    }

    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ error: "Invalid booking ID" });
    }

    const booking = await Model.findById(bookingId).populate('customer', 'fullName phone phoneNumber');
    
    if (!booking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    // Verify token (generate token from booking ID + secret)
    const expectedToken = crypto
      .createHash('sha256')
      .update(`${bookingId}${process.env.BOOKING_CONFIRMATION_SECRET || 'your-secret-key'}`)
      .digest('hex')
      .substring(0, 16);

    if (token !== expectedToken) {
      console.error("❌ Invalid confirmation token");
      return res.status(403).json({ error: "Invalid or expired confirmation link" });
    }

    // Check status
    if (booking.status === 'confirmed') {
      console.log("⚠️ Booking already confirmed");
      return res.status(200).json({ 
        message: "Booking already confirmed",
        booking,
        alreadyConfirmed: true
      });
    }

    if (booking.status !== 'estimated') {
      return res.status(400).json({ 
        error: `Cannot confirm booking with status: ${booking.status}` 
      });
    }

    // Confirm booking
    booking.status = 'confirmed';
    await booking.save();

    console.log(`✅ Booking ${bookingId} confirmed via token`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

    // Emit to admin dashboard
    try {
      emitBookingUpdate(booking);
    } catch (socketError) {
      console.error("⚠️ Socket emission failed:", socketError.message);
    }

    // Send confirmation SMS
    const phone = booking.passengerPhone || booking.customer?.phone || booking.customer?.phoneNumber;
    if (phone) {
      try {
        await sendSMS(
          phone,
          `✅ Booking confirmed! Ref: ${booking._id}. Driver will be assigned shortly.`
        );
      } catch (smsError) {
        console.error("⚠️ SMS failed:", smsError.message);
      }
    }

    // Redirect to a confirmation page or send JSON
    res.status(200).json({ 
      success: true,
      message: "Booking confirmed successfully", 
      booking 
    });

  } catch (err) {
    console.error("❌ confirmBookingWithToken error:", err);
    res.status(500).json({ error: "Failed to confirm booking: " + err.message });
  }
};