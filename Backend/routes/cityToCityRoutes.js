import express from "express";
import {
  estimateFareCityToCity,
  createCityToCityBooking,
  getCustomerCityToCityBookings,
  updateCityToCityBooking,
  cancelCityToCityBooking,
  getAllCityToCityBookings
} from "../controllers/cityToCityBookingController.js";
import authenticate from "../middlewares/authenticate.js";
import authorizeAdmin from "../middlewares/authorizeAdmin.js";

const router = express.Router();

/**
 * 🔹 Customer Routes
 */

// Estimate fare before booking
router.post("/estimate", authenticate, estimateFareCityToCity);

// Create a booking
router.post("/", authenticate, createCityToCityBooking);

// Get all bookings of logged-in customer
router.get("/", authenticate, getCustomerCityToCityBookings);

// Update booking (only before confirmed)
router.put("/:id", authenticate, updateCityToCityBooking);

// Cancel booking
router.delete("/:id", authenticate, cancelCityToCityBooking);

/**
 * 🔹 Admin Routes
 */

// Get all City-to-City bookings
router.get("/admin/all", authenticate, authorizeAdmin, getAllCityToCityBookings);

export default router;
