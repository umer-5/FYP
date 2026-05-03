// routes/paymentRoutes.js
import express from "express";
import { createBookingPayment, stripeWebhook, getBookingDetails } from "../controllers/paymentController.js";
import authenticate from "../middlewares/authenticate.js"; 

const router = express.Router();

/**
 * @route   GET /api/payments/booking/:bookingId
 * @desc    Get booking details for payment page
 * @access  Public
 */
router.get("/booking/:bookingId", getBookingDetails);

/**
 * @route   POST /api/payments/:bookingId
 * @desc    Create Stripe Payment Intent for a booking
 * @access  Customer (authenticated)
 */
// router.post("/:bookingId", authenticate, createBookingPayment);
router.post("/:bookingId", createBookingPayment);

/**
 * @route   POST /api/payments/webhook
 * @desc    Stripe webhook for payment events
 * @access  Public (Stripe calls this)
 */
// router.post("/webhook", express.raw({ type: "application/json" }), stripeWebhook);

export default router;
