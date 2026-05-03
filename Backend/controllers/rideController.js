import mongoose from "mongoose";
import Booking from "../models/airportBookings.js";
import { CityToCityBooking } from "../models/cityToCityBooking.js";
import { RentACarBooking } from "../models/rentACarBooking.js";
import { RecreationalTrip } from "../models/recreationalTrip.js";
import sendSMS from "../utils/sendSMS.js";
import { emitDriverLocation, emitBookingUpdate } from "../utils/socket.js";
import { getRouteAndETA } from "../utils/routeAndETA.js";

const bookingModels = {
  airport: Booking,
  'city-to-city': CityToCityBooking,
  cityToCity: CityToCityBooking,
  'rentACar': RentACarBooking,
  'rent-a-car': RentACarBooking,
  recreational: RecreationalTrip,
};

const ADMIN_CANCELLABLE_STATUSES = new Set([
  "pending",
  "estimated",
  "confirmed",
  "driver-assigned",
  "assigned",
]);

/**
 * ✅ Driver: Get all rides currently assigned to the logged-in driver
 */
export const getAssignedRidesForDriver = async (req, res) => {
  try {
    const { serviceType } = req.params;
    const driverId = req.user._id;

    const Model = bookingModels[serviceType];
    if (!Model) return res.status(400).json({ error: "Invalid service type" });

    const bookings = await Model.find({
      assignedDriver: driverId,
      status: { $in: ["driver-assigned", "in-progress"] }
    }).sort({ bookingDateTime: 1 });

    res.json({ success: true, bookings });
  } catch (err) {
    console.error("getAssignedRidesForDriver Error:", err);
    res.status(500).json({ error: "Failed to fetch assigned rides" });
  }
};

/**
 * ✅ Driver: Update live location + ETA
 */
export const updateDriverLocation = async (req, res) => {
  try {
    const { bookingId, serviceType } = req.params;
    const { lat, lng } = req.body;
    const driverId = req.user._id;

    const Model = bookingModels[serviceType];
    if (!Model) return res.status(400).json({ error: "Invalid service type" });

    if (!mongoose.Types.ObjectId.isValid(bookingId))
      return res.status(400).json({ error: "Invalid booking ID" });

    const booking = await Model.findById(bookingId);
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (!booking.assignedDriver || booking.assignedDriver.toString() !== driverId.toString())
      return res.status(403).json({ error: "Not assigned to this booking" });

    // Update driver location
    booking.driverLocation = { lat, lng, updatedAt: new Date() };

    // Update ETA if dropoff coordinates exist
    if (booking.dropoffCoords?.lat && booking.dropoffCoords?.lng) {
      try {
        const route = await getRouteAndETA({ lat, lng }, booking.dropoffCoords);
        if (route) {
          booking.eta = {
            distanceText: route.distanceText,
            durationText: route.durationText,
            distanceValue: route.distanceValue,
            durationValue: route.durationValue,
            lastUpdated: new Date(),
          };
        }
      } catch (err) {
        console.error("ETA calculation failed:", err.message);
      }
    }

    await booking.save();

    // Emit real-time updates via WebSocket
    emitDriverLocation(booking._id.toString(), {
      bookingId: booking._id.toString(),
      driverId,
      lat,
      lng,
      eta: booking.eta,
      customerId: booking.customer?.toString(),
    });
    emitBookingUpdate(booking);

    res.json({ success: true, message: "Driver location & ETA updated", booking });
  } catch (err) {
    console.error("updateDriverLocation Error:", err);
    res.status(500).json({ error: "Failed to update location" });
  }
};

/**
 * ✅ Driver: Start ride using OTP
 */
export const startRideWithOtp = async (req, res) => {
  try {
    const { bookingId, serviceType } = req.params;
    const { otp } = req.body;
    const driverId = req.user._id;

    console.log("startRideWithOtp called with:", { bookingId, serviceType, otp, driverId });

    const Model = bookingModels[serviceType];
    if (!Model) return res.status(400).json({ error: "Invalid service type" });

    if (!mongoose.Types.ObjectId.isValid(bookingId))
      return res.status(400).json({ error: "Invalid booking ID" });

    const booking = await Model.findById(bookingId);
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (!booking.assignedDriver || booking.assignedDriver.toString() !== driverId.toString())
      return res.status(403).json({ error: "Not assigned to this booking" });

    if (!booking.otpCode || !booking.otpExpiresAt || new Date() > booking.otpExpiresAt)
      return res.status(400).json({ error: "OTP expired or not set" });
    if (booking.otpCode !== String(otp))
      return res.status(400).json({ error: "Invalid OTP" });

    booking.status = "in-progress";
    booking.startedAt = new Date();
    booking.otpCode = null;
    booking.otpExpiresAt = null;

    await booking.save();

    await sendSMS(
      booking.customerPhone,
      `🚘 Your ride ${booking._id} has started with ${booking.driverInfoSnapshot.name}.`
    );

    emitBookingUpdate(booking);
    res.json({ success: true, message: "Ride started", booking });
  } catch (err) {
    console.error("startRideWithOtp Error:", err);
    res.status(500).json({ error: "Failed to start ride" });
  }
};

/**
 * ✅ Driver: Complete ride
 */
export const completeRide = async (req, res) => {
  try {
    const { bookingId, serviceType } = req.params;
    const driverId = req.user._id;

    const Model = bookingModels[serviceType];
    if (!Model) return res.status(400).json({ error: "Invalid service type" });

    if (!mongoose.Types.ObjectId.isValid(bookingId))
      return res.status(400).json({ error: "Invalid booking ID" });

    const booking = await Model.findById(bookingId);
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (!booking.assignedDriver || booking.assignedDriver.toString() !== driverId.toString())
      return res.status(403).json({ error: "Not assigned to this booking" });

    booking.status = "completed";
    booking.endedAt = new Date();
    await booking.save();

    await sendSMS(
      booking.customerPhone,
      `✅ Your ride ${booking._id} is complete. Thank you for choosing SkyMove!`
    );

    emitBookingUpdate(booking);
    res.json({ success: true, message: "Ride completed", booking });
  } catch (err) {
    console.error("completeRide Error:", err);
    res.status(500).json({ error: "Failed to complete ride" });
  }
};

/**
 * ✅ Customer: Get driver location + ride status
 */
export const getDriverLocation = async (req, res) => {
  try {
    const { bookingId, serviceType } = req.params;

    const Model = bookingModels[serviceType];
    if (!Model) return res.status(400).json({ error: "Invalid service type" });

    if (!mongoose.Types.ObjectId.isValid(bookingId))
      return res.status(400).json({ error: "Invalid booking ID" });

    const booking = await Model.findById(bookingId);
    if (!booking) return res.status(404).json({ error: "Booking not found" });

    res.json({
      success: true,
      driverLocation: booking.driverLocation,
      driverInfo: booking.driverInfoSnapshot,
      status: booking.status,
      trackingLink: booking.trackingLinkForCustomer,
      eta: booking.eta,
    });
  } catch (err) {
    console.error("getDriverLocation Error:", err);
    res.status(500).json({ error: "Failed to fetch driver location" });
  }
};

/**
 * Admin: Delete a ride/booking record
 */
export const deleteRide = async (req, res) => {
  try {
    const { serviceType, rideId } = req.params;

    // Map of service types to booking models
    const bookingModels = {
      'airport': Booking,
      'city-to-city': CityToCityBooking,
      'rent-a-car': RentACarBooking,
    };

    const Model = bookingModels[serviceType];
    if (!Model) return res.status(400).json({ error: "Invalid service type" });

    if (!mongoose.Types.ObjectId.isValid(rideId))
      return res.status(400).json({ error: "Invalid ride ID" });

    const ride = await Model.findByIdAndDelete(rideId);
    if (!ride) return res.status(404).json({ error: "Ride not found" });

    res.json({
      success: true,
      message: "Ride record deleted successfully",
      deletedRide: ride,
    });
  } catch (err) {
    console.error("deleteRide Error:", err);
    res.status(500).json({ error: "Failed to delete ride record" });
  }
};

/**
 * Admin: Cancel a ride before it starts
 */
export const cancelRideByAdmin = async (req, res) => {
  try {
    const { serviceType, rideId } = req.params;

    const Model = bookingModels[serviceType];
    if (!Model) return res.status(400).json({ error: "Invalid service type" });

    if (!mongoose.Types.ObjectId.isValid(rideId)) {
      return res.status(400).json({ error: "Invalid ride ID" });
    }

    const ride = await Model.findById(rideId);
    if (!ride) return res.status(404).json({ error: "Ride not found" });

    // Admin can only cancel before ride has started.
    const normalizedStatus = String(ride.status || "").toLowerCase();
    if (!ADMIN_CANCELLABLE_STATUSES.has(normalizedStatus)) {
      return res.status(400).json({
        error: "Ride cannot be cancelled after it has started or finished",
      });
    }

    ride.status = "cancelled";
    await ride.save();

    emitBookingUpdate(ride);

    return res.json({
      success: true,
      message: "Ride cancelled by admin",
      ride,
    });
  } catch (err) {
    console.error("cancelRideByAdmin Error:", err);
    return res.status(500).json({ error: "Failed to cancel ride" });
  }
};


/**
 * 🔓 PUBLIC: Get booking details for tracking (NO AUTH REQUIRED)
 * This endpoint allows customers to track their ride with just the booking ID
 * 
 * Add this to your existing rideController.js
 */
export const getBookingForTracking = async (req, res) => {
  try {
    const { bookingId } = req.params;

    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("🔍 FETCH BOOKING FOR TRACKING (PUBLIC)");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("Booking ID:", bookingId);

    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ error: "Invalid booking ID" });
    }

    // Try to find booking across all service types
    let booking = null;
    let serviceType = null;

    // Check Airport bookings
    booking = await Booking.findById(bookingId)
      .select('-__v -customer -timeline -reassignmentHistory')
      .lean();
    
    if (booking) {
      serviceType = "airport";
    }

    // Check City to City bookings
    if (!booking) {
      booking = await CityToCityBooking.findById(bookingId)
        .select('-__v -customer -timeline -reassignmentHistory')
        .lean();
      
      if (booking) serviceType = "cityToCity";
    }

    // Check Rent a Car bookings
    if (!booking) {
      booking = await RentACarBooking.findById(bookingId)
        .select('-__v -customer -timeline -reassignmentHistory')
        .lean();
      
      if (booking) serviceType = "rentACar";
    }

    // Check Recreational trips
    if (!booking) {
      booking = await RecreationalTrip.findById(bookingId)
        .select('-__v -timeline')
        .lean();
      
      if (booking) serviceType = "recreational";
    }

    if (!booking) {
      console.error("❌ Booking not found");
      return res.status(404).json({ error: "Booking not found" });
    }

    // Parse routePolyline if it's stored as JSON string
    if (booking.routePolyline && typeof booking.routePolyline === 'string') {
      try {
        booking.routePolyline = JSON.parse(booking.routePolyline);
      } catch (e) {
        console.warn("⚠️ Failed to parse routePolyline:", e);
      }
    }

    console.log("✅ Booking found");
    console.log("   Service Type:", serviceType);
    console.log("   Status:", booking.status);
    console.log("   Has Driver:", !!booking.assignedDriver);
    console.log("   Has Driver Location:", !!booking.driverLocation);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

    // Return booking with service type
    res.json({
      ...booking,
      serviceType,
    });

  } catch (err) {
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.error("❌ GET BOOKING FOR TRACKING ERROR");
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.error("Error:", err);
    console.error("Stack:", err.stack);
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
    res.status(500).json({ error: "Failed to fetch booking details" });
  }
};
