import express from "express";
import {
  assignDriver,
  reassignDriver,
  getCurrentRide,
  getRideHistory,
  getFutureRides,
  getDriverStats,
} from "../controllers/driverAssignmentController.js";
import authenticate from "../middlewares/authenticate.js";
import authorizeAdmin from "../middlewares/authorizeAdmin.js";
import authorizeDriver from "../middlewares/authorizeDriver.js";

const router = express.Router();

/**
 * ================================
 * ADMIN DRIVER ASSIGNMENT ROUTES
 * ================================
 */

// ✅ Assign driver to booking
router.post(
  "/assign/:serviceType/:bookingId/:driverId",
  authenticate,
  authorizeAdmin,
  assignDriver
);

// ✅ Reassign driver
router.post(
  "/reassign/:serviceType/:bookingId/:newDriverId",
  authenticate,
  authorizeAdmin,
  reassignDriver
);

// Get current active ride
router.get("/current", authenticate, authorizeDriver, getCurrentRide);

// Get ride history
router.get("/history", authenticate, authorizeDriver, getRideHistory);

// Get future/scheduled rides
router.get("/future", authenticate, authorizeDriver, getFutureRides);

// Get driver statistics
router.get("/stats", authenticate, authorizeDriver, getDriverStats);

export default router;
