import express from "express";
import {
  createTrip,
  getAllTrips,
  getTripDetails,
  updateTrip,
  cancelTrip,
  bookTripSeat,
  cancelBooking,
  bookPrivateTrip,
  getMyPrivateTrips,
  getMyAllTrips,
  recreationalTripWebhook
} from "../controllers/recreationalTripController.js";
import authenticate from "../middlewares/authenticate.js";
import authorizeAdmin from "../middlewares/authorizeAdmin.js";

const router = express.Router();

// ------------------ Admin Routes ------------------

// Create a new trip
router.post("/admin", authenticate, authorizeAdmin, createTrip);

// Update a trip
router.put("/admin/:tripId", authenticate, authorizeAdmin, updateTrip);

// Cancel a trip
router.put("/admin/cancel/:tripId", authenticate, authorizeAdmin, cancelTrip);

// ------------------ Customer Routes ------------------

// Get all trips (with optional status filter)
router.get("/", authenticate, getAllTrips);

/**
 * @route   GET /api/recreationaltrips/my-trips
 * @desc    Get all trips (both shared bookings and private trips) for authenticated customer
 * @access  Authenticated Customer
 */
router.get("/my-trips", authenticate, getMyAllTrips);

// Get trip details
router.get("/:tripId", authenticate, getTripDetails);

// Book a seat (prepaid)
router.post("/book/:tripId", authenticate, bookTripSeat);

/**
 * @route   POST /api/recreationaltrips/book-private/:tripId
 * @desc    Create and book a private trip based on a template
 * @access  Authenticated Customer
 */
router.post("/book-private/:tripId", authenticate, bookPrivateTrip);

/**
 * @route   GET /api/recreationaltrips/my-private-trips
 * @desc    Get all private trips for the authenticated customer
 * @access  Authenticated Customer
 */
router.get("/my-private-trips", authenticate, getMyPrivateTrips);

// Cancel user's booking (with refund if paid)
// router.put("/cancel-booking/:tripId", authenticate, cancelBooking);
router.delete("/cancel-booking/:tripId", authenticate, cancelBooking);

// ------------------ Webhook ------------------

// Stripe webhook for payment confirmation
router.post("/webhook", express.raw({ type: "application/json" }), recreationalTripWebhook);

export default router;
