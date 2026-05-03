import express from "express";
import {
  getAssignedRidesForDriver,
  updateDriverLocation,
  startRideWithOtp,
  completeRide,
  getDriverLocation,
  deleteRide,
  cancelRideByAdmin,
  getBookingForTracking,
} from "../controllers/rideController.js";

import authenticate from "../middlewares/authenticate.js";
import authorizeDriver from "../middlewares/authorizeDriver.js";
import authorizeAdmin from "../middlewares/authorizeAdmin.js";

const router = express.Router();

/**
 * Get booking details for customer tracking
 * NO AUTHENTICATION REQUIRED - customers can track with just the booking ID
 */
router.get(
  "/booking/:bookingId",
  getBookingForTracking
);

/**
 * ======================
 * DRIVER ENDPOINTS
 * ======================
 */

// Get all rides currently assigned to the logged-in driver
router.get(
  "/driver/assigned/:serviceType",
  authenticate,
  authorizeDriver,
  getAssignedRidesForDriver
);

/**
 * Update driver live location for a specific booking
 * serviceType param ensures correct booking model is used (airport, city, recreational)
 */
router.patch(
  "/driver/location/:serviceType/:bookingId",
  authenticate,
  authorizeDriver,
  updateDriverLocation
);

/**
 * Start ride using OTP verification
 */
router.post(
  "/driver/start/:serviceType/:bookingId",
  authenticate,
  authorizeDriver,
  startRideWithOtp
);

/**
 * Complete the ride
 */
router.post(
  "/driver/complete/:serviceType/:bookingId",
  authenticate,
  authorizeDriver,
  completeRide
);

/**
 * ======================
 * CUSTOMER ENDPOINTS
 * ======================
 */

/**
 * Get driver location, ETA, and ride status
 * Used by customer to track their ongoing or upcoming ride
 */
router.get(
  "/customer/driver-location/:serviceType/:bookingId",
  authenticate,
  getDriverLocation
);

/**
 * ======================
 * ADMIN ENDPOINTS
 * ======================
 */

/**
 * Admin: Delete a cancelled ride record
 */
router.delete(
  "/admin/cancel/:serviceType/:rideId",
  authenticate,
  authorizeAdmin,
  cancelRideByAdmin
);

router.delete(
  "/:serviceType/:rideId",
  authenticate,
  authorizeAdmin,
  deleteRide
);

export default router;
