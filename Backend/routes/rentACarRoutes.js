import express from "express";
import {
  getFareConfig,
  estimateFare,
  createBooking,
  getMyBookings,
  updateBooking,
  cancelBooking,
  getAllBookings,
  completeBooking
} from "../controllers/carRentController.js";
import authenticate from "../middlewares/authenticate.js";
import authorizeAdmin from "../middlewares/authorizeAdmin.js";

const router = express.Router();

// 🔹 Public routes
router.get("/fare-config", getFareConfig); // Get fare configuration (no auth required)

// 🔹 Customer routes
router.post("/estimate-fare", authenticate, estimateFare); // Estimate fare before booking
router.post("/book", authenticate, createBooking); // Create a new booking
router.get("/my-bookings", authenticate, getMyBookings); // Get bookings of logged-in customer
router.put("/update/:bookingId", authenticate, updateBooking); // Update booking (before start)
router.put("/cancel/:bookingId", authenticate, cancelBooking); // Cancel booking (before start)

// 🔹 Admin routes
router.get("/all", authenticate, authorizeAdmin, getAllBookings); // Get all bookings
router.put("/complete/:bookingId", authenticate, authorizeAdmin, completeBooking); // Mark booking completed

export default router;