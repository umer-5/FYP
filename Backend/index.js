import dotenv from 'dotenv';
dotenv.config();
import express, { json } from 'express';
import morgan from 'morgan';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { connect } from 'mongoose';
import { createServer } from 'http';
import axios from 'axios';
import mongoose from 'mongoose';
import Booking from './models/airportBookings.js';  
import { RefundPolicy } from './models/refundPolicy.js';
//import { Server } from 'socket.io';

import verifyRoutes from './routes/verifyRoutes.js';
//import authRoutes from './routes/authRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import passwordRoutes from './routes/forgetPasswordRoutes.js';
import twofaRoutes from './routes/twoFactorRoutes.js';
import bankAccountRoutes from './routes/bankDetailsRoutes.js';
import driverRoutes from './routes/driverRoutes.js';
import driverComplianceRoutes from './routes/driverComplianceRoutes.js';
import vehicleRoutes from './routes/vehicleRoutes.js';
import ariportBookingRoutes from './routes/airportBookingRoutes.js';
import rideRoutes from './routes/rideRoutes.js';
import driverAssignmentRoutes from './routes/driverAssignmentRoutes.js';
import liveTrackingRoutes from './routes/liveTrackingRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js'
import issueRoute from './routes/issueRoute.js'
import cityToCityRoutes from './routes/cityToCityRoutes.js'
import rentACarRoutes from './routes/rentACarRoutes.js'
import recreationalTripRoutes from './routes/recreationalTripRoutes.js'
import fareRoutes from './routes/fareRoutes.js';
import confirmationRoute from './routes/confirmationRoute.js';
import ridesRoutes from './routes/ridesRoutes.js';
import ReassignmentRoutes from './routes/reassignmentRequestRoutes.js';

import { getTotalDistanceKm } from './utils/distanceCalculator.js';
import { getRouteAndETA } from './utils/routeAndETA.js';
import { stripeWebhook } from './controllers/paymentController.js';
import { recreationalTripWebhook } from './controllers/recreationalTripController.js';
import { Admin } from "./models/admin.js";
import { assignDriver } from './controllers/driverAssignmentController.js';
import { FareConfig, RentACarFareConfig } from "./models/fareConfig.js";

import { initSocket } from './utils/socket.js';

import expirationCheckJob from './jobs/expirationCheckJob.js';
import reminderScheduler from './jobs/reminderScheduler.js';

const app = express();
const server = createServer(app);

// const io = new Server(server, {
//   cors: {
//     origin: '*', // Change in production to specific domain
//     methods: ['GET', 'POST']
//   }
// });
// app.set('io', io); // Make io accessible in routes/controllers

app.use(morgan('dev'));
// app.use(cors());
app.use(cors({
  origin: 'http://localhost:8080',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
}))
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

app.post("/api/payments/webhook", express.raw({ type: "application/json" }), stripeWebhook);
app.post("/api/recreationaltrips/webhook", express.raw({ type: "application/json" }), recreationalTripWebhook);

app.use(json());
app.use(cookieParser());

// connect(process.env.MONGO_URI)
//   .then(() => console.log('MongoDB connected'))
//   .catch((err) => {
//     console.error('MongoDB connection error:', err);
//     process.exit(1);
//   });

expirationCheckJob.start();
reminderScheduler.start();

connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    expirationCheckJob.start();
    reminderScheduler.start();
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

// (async () => {
//   const existing = await FareConfig.findOne();
//   if (!existing) {
//     await FareConfig.create({});
//     console.log("Default fare configuration set.");
//   }
// })();

(async () => {
  const existing = await Admin.findOne();
  if (!existing) {
    await Admin.create({});
    console.log("✅ Default admin created: admin@skymove.com / Admin@123");
  }
})();

// try {
//     // Create dummy booking
//     const dummyBooking = new Booking({
//       passengerName: 'John Doe',
//       passengerPhone: '+1234567890',
//       tripType: 'one-way',
//       bookingDateTime: new Date(),
//       pickupLocation: '123 Main St',
//       dropoffLocation: '456 Elm St',
//       via: ['789 Oak St', '101 Pine St'],
//       customer: new mongoose.Types.ObjectId(), // replace with real Customer ID if available
//       vehicleType: 'Standard',
//       payment: {
//         method: 'Card',
//         amount: 100,
//         status: 'Paid'
//       },
//       noteForDriver: 'Handle with care',
//       ccEmails: ['someone@example.com'],
//       status: 'pending',
//       assignedDriver: null,
//       driverInfoSnapshot: {},
//       pickupCoords: { lat: 40.7128, lng: -74.0060 },
//       dropoffCoords: { lat: 40.73061, lng: -73.935242 },
//       driverLocation: { lat: 0, lng: 0, lastUpdated: new Date() },
//       routePolyline: 'abcd1234',
//       eta: { distanceText: '5 km', durationText: '10 mins', distanceValue: 5000, durationValue: 600, lastUpdated: new Date() }
//     });

//     // Save to MongoDB
//     const savedBooking = await dummyBooking.save();
//     console.log('Booking inserted successfully!');
//     console.log('Booking ID:', savedBooking._id.toString());
//   } catch (err) {
//     console.error('Error inserting booking:', err);
//   }

// Dummy data (replace with your real booking & driver IDs)
// const bookingId = "693f9274c7ff5d9bcd2905c3"; 
// const driverId = "696a5102871e32f29e1b8780"; 
// const serviceType = "airport"; // or whatever your bookingModels key is

// Mock request & response objects
// const req = {
//   params: { bookingId, driverId, serviceType },
// };

// const res = {
//   status: function (code) {
//     this.statusCode = code;
//     return this;
//   },
//   json: function (data) {
//     console.log("Response:", this.statusCode, data);
//     return data;
//   },
// };

// // Call the function
// await assignDriver(req, res)
//   .then(() => {
//     console.log("Driver assignment attempted.");
//     // mongoose.disconnect();
//   })
//   .catch((err) => {
//     console.error("Error triggering assignDriver:", err);
//     // mongoose.disconnect();
//   });
  
// Routes
app.use('/api/verify', verifyRoutes);
app.use('/api/customer', customerRoutes);
app.use('/api/2fa', twofaRoutes);
app.use('/api/password', passwordRoutes);
app.use('/api/bank', bankAccountRoutes);
app.use('/api/driver', driverRoutes);
app.use('/api/compliance', driverComplianceRoutes);
app.use('/api/vehicle', vehicleRoutes);
app.use('/api/airport', ariportBookingRoutes);
app.use('/api/rentACar', rentACarRoutes);
app.use('/api/citytocity', cityToCityRoutes);
app.use('/api/recreationaltrips', recreationalTripRoutes);
app.use('/api/ride', rideRoutes);
app.use('/api/driver-assignment', driverAssignmentRoutes); 
app.use('/api/liveTracking', liveTrackingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/issue', issueRoute);
app.use('/api/fare', fareRoutes);
app.use('/api/confirmation', confirmationRoute);
app.use('/api/rides', ridesRoutes);
app.use('/api/reassignment-request', ReassignmentRoutes);


app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong' });
});


const initFareConfigs = async () => {
  const fareConfig = await FareConfig.findOne({ singleton: "FARE_CONFIG" });

  if (!fareConfig) {
    await FareConfig.create({
      singleton: "FARE_CONFIG"
    });
    console.log("Default FareConfig created");
  } else {
    console.log("FareConfig already exists");
  }
  const rentConfig = await RentACarFareConfig.findOne({
    singleton: "FARE_CONFIG_RENT_A_CAR",
  });

  if (!rentConfig) {
    await RentACarFareConfig.create({
      singleton: "FARE_CONFIG_RENT_A_CAR"
    });
    console.log("Default RentACarFareConfig created");
  } else {
    console.log("RentACarFareConfig already exists");
  }
};
initFareConfigs();

const initRefundPolicy = async () => {
  const policy = await RefundPolicy.findOne({ singleton: "REFUND_POLICY" });
  if (!policy) {
    await RefundPolicy.create({});
    console.log("✅ Default refund policy created");
  }
};
initRefundPolicy();
// Socket.IO Initialization
// io.on('connection', (socket) => {
//   console.log(`New client connected: ${socket.id}`);
//   initSocket(io, socket);

//   socket.on('disconnect', () => {
//     console.log(`Client disconnected: ${socket.id}`);
//   });
// });

// Standardized coordinates (as objects with lng/lat)
// const ISLAMABAD = { lng: 73.0479, lat: 33.6844 };
// const LAHORE = { lng: 74.3587, lat: 31.5204 }; 
// const MULTAN = { lng: 71.5249, lat: 30.1575 };

// (async () => {
//   const distance = await getTotalDistanceKm({
//     origin: `${ISLAMABAD.lat},${ISLAMABAD.lng}`,           // "33.6844,73.0479"
//     destination: `${LAHORE.lat},${LAHORE.lng}`,            // "31.5204,74.3587"
//     waypoints: [`${MULTAN.lat},${MULTAN.lng}`]             // ["30.1575,71.5249"]
// });


//   console.log(`🚗 Total Distance: ${distance} km`);
// })();

// (async () => {
//   const result = await getRouteAndETA(ISLAMABAD, LAHORE, [MULTAN]);

//   if (!result) {
//     console.error("⚠️ Route calculation failed");
//     return;
//   }

//   console.log(`🚗 Total Distance: ${result.distanceKm} km`);
//   console.log(`⏱️ Estimated Time: ${result.durationText}`);
// })();

// Initialize Socket.IO
// initSocket(server, { corsOrigins: process.env.FRONTEND_URL || '*' });
initSocket(server);

// Start Server
server.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`);
});