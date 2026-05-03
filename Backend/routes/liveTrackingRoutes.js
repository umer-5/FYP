import express from "express";
import authenticate from "../middlewares/authenticate.js";
import authorizeDriver from "../middlewares/authorizeDriver.js";
import authorizeAdmin from "../middlewares/authorizeAdmin.js";
import { updateDriverLocation } from "../controllers/liveTrackingController.js";
import { getActiveRides, getBookingDetails } from "../controllers/adminLiveController.js";

const router = express.Router();

// 🚗 Driver updates location (includes serviceType in body)
router.put(
  "/driver/location/:bookingId",
  authenticate,
  authorizeDriver,
  updateDriverLocation
);

// 🛰️ Admin views all live active rides
router.get(
  "/admin/active-rides",
  authenticate,
  authorizeAdmin,
  getActiveRides
);

// 🔍 Get booking details for tracking (no auth required for admins)
router.get(
  "/booking/:bookingId",
  getBookingDetails
);

export default router;
