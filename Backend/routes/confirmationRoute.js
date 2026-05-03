import express from 'express';
import { confirmBooking, confirmBookingWithToken } from '../controllers/confirmationController.js';

const router = express.Router();

// Booking confirmation endpoint
// This can be called either authenticated or with a token in the URL
router.post('/confirm/:bookingId', confirmBooking);

// Alternative: If you want to allow confirmation without login
// (using a secure token sent in the SMS)
router.get('/confirm/:bookingId/:token', confirmBookingWithToken);

export default router;