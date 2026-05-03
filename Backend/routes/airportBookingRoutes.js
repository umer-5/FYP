import express from 'express';
import {
  estimateFare,
  createBooking,
  getBookings,
  cancelBooking,
  getBookingDetails,
  updateBooking,
  calculateRoute,
} from '../controllers/airportBookingController.js';
import authenticate from '../middlewares/authenticate.js';
import { createRateLimiter } from '../middlewares/rateLimiter.js';
import { validate } from '../middlewares/validateRequest.js';
import Joi from 'joi';

const router = express.Router();
const limiter = createRateLimiter({ windowMs: 60 * 1000, max: 60 });

// Basic Joi schemas
const calculateSchema = Joi.object({
  tripType: Joi.string().valid('one-way', 'two-way').required(),
  pickupLocation: Joi.string().required(),
  dropoffLocation: Joi.string().required(),
  vehicleType: Joi.string().valid('Standard', 'Executive', 'Minibus', 'Luxury').required(),
  via: Joi.array().items(Joi.string()).optional()
});

const createSchema = Joi.object({
  passengerName: Joi.string().required(),
  passengerPhone: Joi.string().required(),
  tripType: Joi.string().valid('one-way', 'two-way').required(),
  bookingDateTime: Joi.date().required(),
  pickupLocation: Joi.string().required(),
  dropoffLocation: Joi.string().required(),
  via: Joi.array().items(Joi.string()).optional(),
  returnDateTime: Joi.when('tripType', { is: 'two-way', then: Joi.date().required(), otherwise: Joi.optional() }),
  returnFrom: Joi.when('tripType', { is: 'two-way', then: Joi.string().required(), otherwise: Joi.optional() }),
  returnTo: Joi.when('tripType', { is: 'two-way', then: Joi.string().required(), otherwise: Joi.optional() }),
  vehicleType: Joi.string().valid('Standard', 'Executive', 'Minibus', 'Luxury').required(),
  paymentMethod: Joi.string().valid('Cash', 'Card', 'Online').required(),
  noteForDriver: Joi.string().allow('').optional(),
  ccEmails: Joi.array().items(Joi.string().email()).optional()
});

// router.post('/calculate-fare', authenticate, limiter, validate(calculateSchema), estimateFare);
router.post('/calculate-fare', estimateFare);
router.post('/', authenticate, createBooking);
router.get('/', authenticate, getBookings);
router.get('/:bookingId', authenticate, getBookingDetails);
router.put('/:bookingId', authenticate, updateBooking);
router.patch('/cancel/:bookingId', authenticate, cancelBooking);
router.post('/calculate-route', calculateRoute);

export default router;