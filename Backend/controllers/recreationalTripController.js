import mongoose from "mongoose";
import { RecreationalTrip } from "../models/recreationalTrip.js";
import { FareConfig } from "../models/fareConfig.js";
import stripe from "../utils/stripe.js";
import sendSMS from "../utils/sendSMS.js";

/**
 * 📌 Admin: Create a new trip
 */
export const createTrip = async (req, res) => {
  try {
    const {
      tripName, description,
      startLocation, endLocation,
      startCoordinates, endCoordinates,
      startDateTime, endDateTime,
      pricePerSeat, totalSeats
    } = req.body;

    if (!tripName || !startLocation || !endLocation || !startDateTime || !pricePerSeat || !totalSeats) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Validate coordinates when provided
    const isCoordValid = (c) => {
      return c && typeof c.lat === "number" && typeof c.lng === "number" && c.lat >= -90 && c.lat <= 90 && c.lng >= -180 && c.lng <= 180;
    }
    if (startCoordinates && !isCoordValid(startCoordinates)) return res.status(400).json({ error: "Invalid startCoordinates" });
    if (endCoordinates && !isCoordValid(endCoordinates)) return res.status(400).json({ error: "Invalid endCoordinates" });

    // Production validation: ensure reasonable values
    if (pricePerSeat <= 0) return res.status(400).json({ error: "Price per seat must be positive" });
    if (totalSeats <= 0 || totalSeats > 100) return res.status(400).json({ error: "Total seats must be between 1 and 100" });

    const trip = await RecreationalTrip.create({
      admin: req.user._id,
      tripName,
      description,
      startLocation,
      startCoordinates: isCoordValid(startCoordinates) ? startCoordinates : undefined,
      endLocation,
      endCoordinates: isCoordValid(endCoordinates) ? endCoordinates : undefined,
      startDateTime: new Date(startDateTime),
      endDateTime: endDateTime ? new Date(endDateTime) : null,
      pricePerSeat,
      totalSeats,
      bookedSeats: 0, // ✅ Explicitly initialize
      createdBy: req.user._id,
      isPrivate: false,
    });

    res.status(201).json({ success: true, trip });
  } catch (err) {
    console.error("createTrip error:", err);
    res.status(500).json({ error: "Failed to create trip" });
  }
};

/**
 * 📌 Admin/Customer: Get all trips (optional filter by status)
 * Updated to exclude private trips from general listing unless requested
 */
export const getAllTrips = async (req, res) => {
  try {
    const bookingConfig = await FareConfig.findOne({ singleton: "FARE_CONFIG" }).lean();
    if (bookingConfig?.serviceAvailability?.recreationalTrip === false) {
      return res.json({ success: true, data: [] });
    }

    const filters = {};
    
    // Filter by status if provided
    if (req.query.status) filters.status = req.query.status;
    
    // By default, only show non-private (template) trips
    // Unless explicitly requested to show private trips
    if (req.query.includePrivate !== 'true') {
      filters.isPrivate = false;
    }

    const trips = await RecreationalTrip.find(filters)
      .populate("admin", "name email")
      .populate("registeredUsers.customer", "name email phone phoneNumber")
      .sort({ startDateTime: 1 });

    res.json({ success: true, data: trips });
  } catch (err) {
    console.error("getAllTrips error:", err);
    res.status(500).json({ error: "Failed to fetch trips" });
  }
};

/**
 * 📌 Get trip details by ID
 */
export const getTripDetails = async (req, res) => {
  try {
    const { tripId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(tripId))
      return res.status(400).json({ error: "Invalid trip ID" });

    const trip = await RecreationalTrip.findById(tripId)
      .populate("admin", "name email")
      .populate("registeredUsers.customer", "name email phone phoneNumber")
      .populate("privateOwner", "name email phone phoneNumber")
      .populate("assignedDriver", "name phone phoneNumber vehicleMake vehicleModel plateNumber");

    if (!trip) return res.status(404).json({ error: "Trip not found" });

    res.json({ success: true, trip });
  } catch (err) {
    console.error("getTripDetails error:", err);
    res.status(500).json({ error: "Failed to fetch trip details" });
  }
};

/**
 * 📌 Admin: Update trip details
 */
export const updateTrip = async (req, res) => {
  try {
    const { tripId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(tripId))
      return res.status(400).json({ error: "Invalid trip ID" });

    const trip = await RecreationalTrip.findById(tripId);
    if (!trip) return res.status(404).json({ error: "Trip not found" });

    // Prevent editing cancelled trips
    if (trip.status === "cancelled") {
      return res.status(400).json({ error: "Cannot edit a cancelled trip" });
    }

    // Prevent totalSeats being less than already bookedSeats
    if (req.body.totalSeats && req.body.totalSeats < trip.bookedSeats) {
      return res.status(400).json({ 
        error: `Total seats cannot be less than already booked seats (${trip.bookedSeats})` 
      });
    }

    // Validate coordinates when provided
    const isCoordValid = (c) => {
      return c && typeof c.lat === "number" && typeof c.lng === "number" && c.lat >= -90 && c.lat <= 90 && c.lng >= -180 && c.lng <= 180;
    }

    if (req.body.startCoordinates && !isCoordValid(req.body.startCoordinates)) return res.status(400).json({ error: "Invalid startCoordinates" });
    if (req.body.endCoordinates && !isCoordValid(req.body.endCoordinates)) return res.status(400).json({ error: "Invalid endCoordinates" });

    // Apply allowed updates
    if (req.body.startCoordinates) trip.startCoordinates = req.body.startCoordinates
    if (req.body.endCoordinates) trip.endCoordinates = req.body.endCoordinates

    // Prevent changing critical fields after creation
    delete req.body.isPrivate;
    delete req.body.privateOwner;
    delete req.body.templateTripId;
    delete req.body.bookedSeats; // ✅ Prevent manual manipulation
    delete req.body.registeredUsers; // ✅ Prevent direct user manipulation

    Object.assign(trip, req.body);
    await trip.save();

    res.json({ success: true, trip });
  } catch (err) {
    console.error("updateTrip error:", err);
    res.status(500).json({ error: "Failed to update trip" });
  }
};

/**
 * 📌 Admin: Cancel a trip and refund users
 */
export const cancelTrip = async (req, res) => {
  try {
    const { tripId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(tripId))
      return res.status(400).json({ error: "Invalid trip ID" });

    const trip = await RecreationalTrip.findById(tripId).populate("registeredUsers.customer", "phone phoneNumber");
    if (!trip) return res.status(404).json({ error: "Trip not found" });

    if (trip.status === "cancelled") {
      return res.status(400).json({ error: "Trip is already cancelled" });
    }

    trip.status = "cancelled";

    // Refund all paid users
    const refundPromises = [];
    let totalRefundedSeats = 0;

    for (const user of trip.registeredUsers) {
      if (user.paymentStatus === "Paid" && user.paymentIntentId) {
        refundPromises.push(
          stripe.refunds.create({ payment_intent: user.paymentIntentId })
            .then(() => {
              user.paymentStatus = "Refunded";
              totalRefundedSeats += user.seatsBooked;
            })
            .catch(err => {
              console.error(`Refund failed for user ${user.customer._id}:`, err.message);
            })
        );
      }
    }

    await Promise.allSettled(refundPromises);
    
    // ✅ Reset booked seats after cancellation
    trip.bookedSeats = 0;
    
    await trip.save();
    
    res.json({ 
      success: true, 
      message: "Trip cancelled and users refunded", 
      trip,
      refundedSeats: totalRefundedSeats 
    });
  } catch (err) {
    console.error("cancelTrip error:", err);
    res.status(500).json({ error: "Failed to cancel trip" });
  }
};

/**
 * 📌 Customer: Book a seat (prepaid) - SHARED TRIP BOOKING
 * ✅ FIXED: Proper seat management and validation
 */
export const bookTripSeat = async (req, res) => {
  try {
    const bookingConfig = await FareConfig.findOne({ singleton: "FARE_CONFIG" }).lean();
    if (bookingConfig?.serviceAvailability?.recreationalTrip === false) {
      return res.status(403).json({
        success: false,
        message: "Recreational trip service is temporarily unavailable",
      });
    }

    const { tripId } = req.params;
    const { paymentMethod, seats = 1 } = req.body;
    const customerId = req.user._id;

    console.log("=== BOOKING REQUEST ===");
    console.log("Trip ID:", tripId);
    console.log("Customer ID:", customerId);
    console.log("Seats requested:", seats);

    // Production validation
    if (!seats || seats < 1 || seats > 20) {
      return res.status(400).json({ 
        success: false,
        message: "Seats must be between 1 and 20" 
      });
    }

    if (!Number.isInteger(seats)) {
      return res.status(400).json({ 
        success: false,
        message: "Seats must be a whole number" 
      });
    }

    const trip = await RecreationalTrip.findById(tripId);
    if (!trip) {
      return res.status(404).json({ 
        success: false,
        message: "Trip not found" 
      });
    }

    console.log("Trip found:", trip.tripName);
    console.log("Current booked seats:", trip.bookedSeats);
    console.log("Total seats:", trip.totalSeats);
    
    // Cannot book private trips through this endpoint
    if (trip.isPrivate) {
      return res.status(400).json({ 
        success: false,
        message: "This is a private trip. Use the private booking endpoint." 
      });
    }
    
    if (trip.status !== "upcoming") {
      return res.status(400).json({ 
        success: false,
        message: "Trip not open for booking" 
      });
    }

    // ✅ Prevent booking on cancelled trips
    if (trip.status === "cancelled") {
      return res.status(400).json({ 
        success: false,
        message: "This trip has been cancelled" 
      });
    }
    
    // Check available seats
    const availableSeats = trip.totalSeats - trip.bookedSeats;
    console.log("Available seats:", availableSeats);
    
    if (seats > availableSeats) {
      return res.status(400).json({ 
        success: false,
        message: `Not enough seats available. Only ${availableSeats} seat(s) left.` 
      });
    }

    // ✅ Calculate total user seats INCLUDING ONLY CONFIRMED (Paid) bookings
    const userConfirmedSeats = trip.registeredUsers
      .filter(u => 
        u.customer.toString() === customerId.toString() && 
        u.paymentStatus === "Paid"
      )
      .reduce((total, booking) => total + booking.seatsBooked, 0);

    console.log("User's confirmed seats:", userConfirmedSeats);

    // Prevent a single user from booking more than 50% of total seats
    // const maxSeatsPerUser = Math.floor(trip.totalSeats * 0.5);
    // if (userConfirmedSeats + seats > maxSeatsPerUser) {
    //   return res.status(400).json({ 
    //     success: false,
    //     message: `You're trying to book too many seats. You already have ${userConfirmedSeats} confirmed seat(s). Maximum ${maxSeatsPerUser} seats per person.` 
    //   });
    // }

    // Stripe PaymentIntent
    const amount = Math.round(trip.pricePerSeat * seats * 100); // cents
    console.log("Payment amount:", amount, "cents");

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: "usd",
      payment_method_types: ["card"],
      description: `Payment for trip ${trip.tripName} (${trip._id})`,
      metadata: { 
        tripId: trip._id.toString(), 
        customerId: customerId.toString(),
        seats: seats.toString(),
        bookingType: 'shared'
      },
    });

    console.log("Payment intent created:", paymentIntent.id);

    // ✅ Add pending booking but DON'T increment bookedSeats yet
    trip.registeredUsers.push({
      customer: customerId,
      seatsBooked: seats,
      paymentStatus: "Pending",
      paymentMethod,
      paidAmount: trip.pricePerSeat * seats,
      paymentIntentId: paymentIntent.id,
      registeredAt: new Date()
    });

    // ❌ DO NOT increment bookedSeats here - only webhook does this
    await trip.save();

    console.log("=== BOOKING CREATED ===");
    console.log("Booking status: Pending");
    console.log("Awaiting payment confirmation");

    res.status(200).json({
      success: true,
      message: "Payment Intent created, complete payment to confirm seat",
      clientSecret: paymentIntent.client_secret,
      bookingId: trip._id.toString(),
      tripId: trip._id.toString(),
    });
  } catch (err) {
    console.error("bookTripSeat error:", err);
    res.status(500).json({ 
      success: false,
      message: "Failed to book seat", 
      error: err.message 
    });
  }
};

/**
 * 🆕 Customer: Book a PRIVATE trip based on a template
 */
export const bookPrivateTrip = async (req, res) => {
  try {
    const bookingConfig = await FareConfig.findOne({ singleton: "FARE_CONFIG" }).lean();
    if (bookingConfig?.serviceAvailability?.recreationalTrip === false) {
      return res.status(403).json({
        success: false,
        message: "Recreational trip service is temporarily unavailable",
      });
    }

    const { tripId } = req.params;
    const { groupSize, paymentMethod = "Card" } = req.body;
    const customerId = req.user._id;

    // Validate group size
    if (!groupSize || groupSize < 1) {
      return res.status(400).json({ 
        success: false,
        message: "Group size must be at least 1" 
      });
    }

    if (!Number.isInteger(groupSize)) {
      return res.status(400).json({ 
        success: false,
        message: "Group size must be a whole number" 
      });
    }

    // Production validation: reasonable group size
    if (groupSize > 50) {
      return res.status(400).json({ 
        success: false,
        message: "Group size too large. Please contact support for groups over 50." 
      });
    }

    // Find the template trip
    const templateTrip = await RecreationalTrip.findById(tripId);
    
    if (!templateTrip) {
      return res.status(404).json({ 
        success: false,
        message: "Trip not found" 
      });
    }

    // Template must be a shared trip (not private)
    if (templateTrip.isPrivate) {
      return res.status(400).json({ 
        success: false,
        message: "Cannot create private trip from another private trip" 
      });
    }

    if (templateTrip.status !== "upcoming") {
      return res.status(400).json({ 
        success: false,
        message: "This trip is no longer available for booking" 
      });
    }

    // Create private trip using the static method
    const privateTrip = await RecreationalTrip.createPrivateFromTemplate(
      tripId, 
      customerId, 
      groupSize
    );

    // ✅ Set bookedSeats to 0 initially - will be set after payment
    privateTrip.bookedSeats = 0;

    // Calculate total amount
    const totalAmount = templateTrip.pricePerSeat * groupSize;

    // Create Stripe payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(totalAmount * 100),
      currency: "usd",
      payment_method_types: ["card"],
      description: `Private trip: ${privateTrip.tripName}`,
      metadata: {
        tripId: privateTrip._id.toString(),
        customerId: customerId.toString(),
        seats: groupSize.toString(),
        bookingType: "private",
        isPrivate: "true",
        templateTripId: tripId.toString(),
      },
    });

    // Add booking record to the private trip with Pending status
    const bookingRecord = {
      customer: customerId,
      seatsBooked: groupSize,
      paymentStatus: "Pending",
      paymentMethod,
      paidAmount: totalAmount,
      paymentIntentId: paymentIntent.id,
      registeredAt: new Date()
    };
    
    privateTrip.registeredUsers.push(bookingRecord);
    await privateTrip.save();

    res.json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      privateTripId: privateTrip._id,
      bookingId: privateTrip._id.toString(),
      tripId: privateTrip._id.toString(),
      message: "Private trip created successfully. Complete payment to confirm.",
    });

  } catch (error) {
    console.error("bookPrivateTrip error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create private trip booking",
      error: error.message
    });
  }
};

/**
 * 🆕 Customer: Get their private trips
 */
export const getMyPrivateTrips = async (req, res) => {
  try {
    const customerId = req.user._id;

    const privateTrips = await RecreationalTrip.getPrivateTripsByCustomer(customerId);

    res.json({
      success: true,
      data: privateTrips,
      count: privateTrips.length
    });

  } catch (error) {
    console.error("getMyPrivateTrips error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch private trips",
      error: error.message
    });
  }
};

/**
 * 🆕 Customer: Get all their trips (both shared bookings and private trips)
 * ✅ FIXED: Filter out cancelled and refunded bookings
 */
export const getMyAllTrips = async (req, res) => {
  try {
    const customerId = req.user._id;

    // Get trips where user has ACTIVE bookings (shared trips)
    const sharedTrips = await RecreationalTrip.find({
      "registeredUsers.customer": customerId,
      isPrivate: false
    })
    .populate("admin", "name email")
    .populate("assignedDriver", "name phone phoneNumber vehicleMake vehicleModel plateNumber")
    .sort({ startDateTime: -1 });

    // ✅ Filter to only include trips where user has active (Paid/Pending) bookings
    const activeSharedTrips = sharedTrips.filter(trip => {
      const userBooking = trip.registeredUsers.find(
        booking => booking.customer.toString() === customerId.toString() &&
                   (booking.paymentStatus === "Paid" || booking.paymentStatus === "Pending")
      );
      return userBooking !== undefined;
    });

    // Get private trips owned by user (exclude cancelled with refunded status)
    const privateTrips = await RecreationalTrip.find({
      privateOwner: customerId,
      isPrivate: true,
      // ✅ Exclude cancelled trips where payment was refunded
      $or: [
        { status: { $ne: "cancelled" } },
        { 
          status: "cancelled",
          "registeredUsers.paymentStatus": { $ne: "Refunded" }
        }
      ]
    })
    .populate("admin", "name email")
    .populate("assignedDriver", "name phone phoneNumber vehicleMake vehicleModel plateNumber")
    .sort({ startDateTime: -1 });

    // ✅ Further filter private trips to exclude fully refunded ones
    const activePrivateTrips = privateTrips.filter(trip => {
      if (trip.status !== "cancelled") return true;
      
      const userBooking = trip.registeredUsers.find(
        booking => booking.customer.toString() === customerId.toString()
      );
      
      return userBooking && userBooking.paymentStatus !== "Refunded";
    });

    res.json({
      success: true,
      data: {
        sharedTrips: activeSharedTrips,
        privateTrips: activePrivateTrips,
        totalShared: activeSharedTrips.length,
        totalPrivate: activePrivateTrips.length
      }
    });

  } catch (error) {
    console.error("getMyAllTrips error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch trips",
      error: error.message
    });
  }
};

/**
 * 📌 Customer: Cancel their booking and refund
 * ✅ FIXED: Proper handling of partial/full cancellations with seat management
 */
export const cancelBooking = async (req, res) => {
  try {
    const { tripId } = req.params;
    const { paymentIntentId, seatsToCancel } = req.body;
    const customerId = req.user._id;

    console.log("=== CANCEL BOOKING REQUEST ===");
    console.log("Trip ID:", tripId);
    console.log("Customer ID:", customerId);
    console.log("Payment Intent ID:", paymentIntentId);
    console.log("Seats to cancel:", seatsToCancel);

    const trip = await RecreationalTrip.findById(tripId);
    if (!trip) {
      return res.status(404).json({ 
        success: false, 
        message: "Trip not found" 
      });
    }

    // ✅ Prevent cancelling already cancelled trips
    if (trip.status === "cancelled") {
      return res.status(400).json({ 
        success: false, 
        message: "This trip has already been cancelled" 
      });
    }

    // ✅ Prevent cancelling trips that have already started
    if (new Date(trip.startDateTime) <= new Date()) {
      return res.status(400).json({ 
        success: false, 
        message: "Cannot cancel a trip that has already started" 
      });
    }

    // For private trips, verify ownership
    if (trip.isPrivate) {
      console.log("Processing private trip cancellation");
      
      if (trip.privateOwner.toString() !== customerId.toString()) {
        return res.status(403).json({ 
          success: false,
          message: "You don't have permission to cancel this private trip" 
        });
      }
      
      // For private trips, cancel the entire trip
      trip.status = "cancelled";
      
      // Refund the payment
      const booking = trip.registeredUsers.find(
        u => u.customer.toString() === customerId.toString()
      );
      
      if (booking && booking.paymentStatus === "Paid" && booking.paymentIntentId) {
        console.log("Refunding private trip payment:", booking.paymentIntentId);
        
        try {
          await stripe.refunds.create({ 
            payment_intent: booking.paymentIntentId 
          });
          booking.paymentStatus = "Refunded";
          
          // ✅ Reset bookedSeats to 0 for private trip
          trip.bookedSeats = 0;
          
          console.log("✅ Private trip refunded and seats reset");
        } catch (err) {
          console.error(`Refund failed for private trip:`, err.message);
          return res.status(500).json({ 
            success: false,
            message: "Refund processing failed. Please contact support." 
          });
        }
      }
      
      await trip.save();
      console.log("✅ Private trip cancelled successfully");
      
      return res.json({ 
        success: true, 
        message: "Private trip cancelled and refund initiated", 
        trip 
      });
    }

    // ========================================
    // SHARED TRIP CANCELLATION
    // ========================================
    console.log("Processing shared trip cancellation");

    // Find the specific booking to cancel
    let bookingIndex = -1;
    
    if (paymentIntentId) {
      bookingIndex = trip.registeredUsers.findIndex(
        u => u.customer.toString() === customerId.toString() && 
             u.paymentIntentId === paymentIntentId
      );
    } else {
      // If no paymentIntentId specified, cancel the most recent PAID booking
      const userBookings = trip.registeredUsers
        .map((booking, index) => ({ booking, index }))
        .filter(({ booking }) => 
          booking.customer.toString() === customerId.toString() &&
          booking.paymentStatus === "Paid"
        )
        .sort((a, b) => new Date(b.booking.registeredAt) - new Date(a.booking.registeredAt));
      
      if (userBookings.length > 0) {
        bookingIndex = userBookings[0].index;
      }
    }
    
    if (bookingIndex === -1) {
      return res.status(400).json({ 
        success: false,
        message: "No active booking found to cancel" 
      });
    }

    const booking = trip.registeredUsers[bookingIndex];
    console.log("Found booking:", {
      seatsBooked: booking.seatsBooked,
      paymentStatus: booking.paymentStatus,
      paymentIntentId: booking.paymentIntentId
    });

    // ✅ Only allow cancelling PAID bookings
    if (booking.paymentStatus !== "Paid") {
      return res.status(400).json({ 
        success: false,
        message: "Can only cancel confirmed (paid) bookings" 
      });
    }

    // ✅ Validate seatsToCancel for partial cancellation
    const requestedSeatsToCancel = seatsToCancel ? parseInt(seatsToCancel) : booking.seatsBooked;
    
    if (!Number.isInteger(requestedSeatsToCancel)) {
      return res.status(400).json({
        success: false,
        message: "Seats to cancel must be a whole number"
      });
    }

    if (requestedSeatsToCancel < 1 || requestedSeatsToCancel > booking.seatsBooked) {
      return res.status(400).json({
        success: false,
        message: `Invalid seats to cancel. Must be between 1 and ${booking.seatsBooked}`
      });
    }

    console.log("Cancelling seats:", requestedSeatsToCancel, "out of", booking.seatsBooked);

    // ✅ Handle partial vs full cancellation
    const isPartialCancellation = requestedSeatsToCancel < booking.seatsBooked;
    let refundAmount = 0;

    // Calculate refund amount
    const pricePerSeat = booking.paidAmount / booking.seatsBooked;
    refundAmount = Math.round(pricePerSeat * requestedSeatsToCancel * 100); // in cents

    console.log("Processing refund:", {
      pricePerSeat,
      refundAmount: refundAmount / 100,
      paymentIntentId: booking.paymentIntentId
    });

    try {
      // Create partial or full refund
      await stripe.refunds.create({ 
        payment_intent: booking.paymentIntentId,
        amount: refundAmount
      });

      console.log("✅ Refund processed successfully");

      if (isPartialCancellation) {
        // ✅ Partial cancellation - update booking
        booking.seatsBooked -= requestedSeatsToCancel;
        booking.paidAmount -= (refundAmount / 100);
        
        // ✅ Decrement bookedSeats
        trip.bookedSeats = Math.max(0, trip.bookedSeats - requestedSeatsToCancel);
        
        console.log("✅ Partial cancellation - updated booking:", {
          remainingSeats: booking.seatsBooked,
          remainingAmount: booking.paidAmount,
          tripBookedSeats: trip.bookedSeats
        });
      } else {
        // ✅ Full cancellation - mark as refunded and remove
        booking.paymentStatus = "Refunded";
        trip.registeredUsers.splice(bookingIndex, 1);
        
        // ✅ Decrement bookedSeats
        trip.bookedSeats = Math.max(0, trip.bookedSeats - requestedSeatsToCancel);
        
        console.log("✅ Full cancellation - booking removed, seats decremented");
      }

      await trip.save();

      const message = isPartialCancellation
        ? `${requestedSeatsToCancel} seat(s) cancelled. ${booking.seatsBooked} seat(s) remaining.`
        : "Booking cancelled completely and refund initiated";

      console.log("=== CANCELLATION COMPLETE ===");
      console.log(message);

      res.json({ 
        success: true, 
        message,
        cancelledSeats: requestedSeatsToCancel,
        remainingSeats: isPartialCancellation ? booking.seatsBooked : 0,
        refundAmount: refundAmount / 100,
        trip
      });

    } catch (err) {
      console.error(`Refund failed:`, err.message);
      return res.status(500).json({ 
        success: false,
        message: "Refund processing failed. Please contact support." 
      });
    }

  } catch (err) {
    console.error("cancelBooking error:", err);
    res.status(500).json({ 
      success: false,
      message: "Failed to cancel booking" 
    });
  }
};

export const recreationalTripWebhook = async (req, res) => {
  const sig = req.headers["stripe-signature"];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    console.log('✅ Webhook Event Verified:', event.type);
    console.log('📅 Event ID:', event.id);
  } catch (err) {
    console.error("❌ Webhook signature verification failed:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // ✅ IMPORTANT: Always return 200 to Stripe to prevent retries
  // We'll process asynchronously
  res.status(200).json({ received: true });

  if (event.type === "payment_intent.succeeded") {
    const paymentIntent = event.data.object;
    const { tripId, customerId, seats, bookingType } = paymentIntent.metadata || {};

    console.log("💰 Payment Intent Succeeded");
    console.log("  - Payment Intent ID:", paymentIntent.id);
    console.log("  - Amount:", paymentIntent.amount / 100, "USD");
    console.log("  - Metadata:", JSON.stringify(paymentIntent.metadata, null, 2));

    // Check if this is a recreational trip
    if (!tripId) {
      console.log("⚠️ No tripId in metadata - not a recreational trip payment");
      return;
    }

    try {
      // Use metadata if available (preferred)
      if (tripId && customerId) {
        console.log("✅ Processing with metadata");
        await processBookingWithMetadata(tripId, customerId, seats, paymentIntent.id);
      } else {
        // Fallback to PaymentIntent ID lookup
        console.log("⚠️ Using PaymentIntent lookup fallback");
        await processBookingByPaymentIntent(paymentIntent.id);
      }
    } catch (error) {
      console.error("❌ Webhook processing error:", error);
      console.error("   Stack:", error.stack);
      // Don't throw - we already sent 200 to Stripe
    }
  }
};

/**
 * Process booking using metadata (preferred method)
 */
async function processBookingWithMetadata(tripId, customerId, seats, paymentIntentId) {
  console.log("🔍 Finding trip:", tripId);
  
  const trip = await RecreationalTrip.findById(tripId);

  if (!trip) {
    console.error(`❌ Trip ${tripId} not found`);
    return;
  }

  console.log("✅ Trip found:", trip.tripName);
  console.log("   Current bookedSeats:", trip.bookedSeats);
  console.log("   Total seats:", trip.totalSeats);

  const booking = trip.registeredUsers.find(
    u => u.customer.toString() === customerId && u.paymentIntentId === paymentIntentId
  );

  if (!booking) {
    console.error("❌ Booking not found");
    console.error("   Looking for customer:", customerId);
    console.error("   With payment intent:", paymentIntentId);
    console.error("   Available bookings:", trip.registeredUsers.map(u => ({
      customer: u.customer.toString(),
      paymentIntentId: u.paymentIntentId,
      status: u.paymentStatus
    })));
    return;
  }

  console.log("✅ Booking found");
  console.log("   Current status:", booking.paymentStatus);
  console.log("   Seats:", booking.seatsBooked);

  await confirmBooking(trip, booking, seats);
}

/**
 * Process booking by searching all trips for matching PaymentIntent
 */
async function processBookingByPaymentIntent(paymentIntentId) {
  console.log("🔍 Searching all trips for PaymentIntent:", paymentIntentId);

  const trip = await RecreationalTrip.findOne({
    "registeredUsers.paymentIntentId": paymentIntentId
  });

  if (!trip) {
    console.error("❌ No trip found with PaymentIntent:", paymentIntentId);
    return;
  }

  console.log("✅ Trip found:", trip.tripName, trip._id);

  const booking = trip.registeredUsers.find(
    u => u.paymentIntentId === paymentIntentId
  );

  if (!booking) {
    console.error("❌ Booking not found in trip (shouldn't happen)");
    return;
  }

  console.log("✅ Booking found for customer:", booking.customer);
  
  await confirmBooking(trip, booking, null);
}

/**
 * Shared logic to confirm a booking
 * ✅ FIXED: Proper idempotency check and seat increment
 */
async function confirmBooking(trip, booking, seats) {
  console.log("📝 Confirming booking...");
  
  const wasAlreadyPaid = booking.paymentStatus === "Paid";

  if (wasAlreadyPaid) {
    console.log("ℹ️ Booking already confirmed - IDEMPOTENCY CHECK PASSED");
    console.log("   Skipping to prevent double-processing");
    return;
  }

  console.log("✅ New payment - processing confirmation");

  // ✅ Update booking status FIRST
  booking.paymentStatus = "Paid";
  booking.paymentDate = new Date();

  // ✅ Increment booked seats
  const seatsToBook = seats ? parseInt(seats) : booking.seatsBooked;
  
  console.log("💺 Updating seat count");
  console.log("   Seats to add:", seatsToBook);
  console.log("   Current bookedSeats:", trip.bookedSeats);
  console.log("   Total seats:", trip.totalSeats);
  
  // ✅ Safety check: Don't exceed total seats
  const newBookedSeats = trip.bookedSeats + seatsToBook;
  if (newBookedSeats > trip.totalSeats) {
    console.error("❌ CRITICAL ERROR: Booking would exceed total seats!");
    console.error(`   Current: ${trip.bookedSeats}`);
    console.error(`   Adding: ${seatsToBook}`);
    console.error(`   Would be: ${newBookedSeats}`);
    console.error(`   Total: ${trip.totalSeats}`);
    console.error("   REVERTING booking status to Pending");
    
    // Revert status
    booking.paymentStatus = "Pending";
    booking.paymentDate = null;
    return;
  }

  trip.bookedSeats = newBookedSeats;

  console.log("✅ Seat count updated");
  console.log("   New bookedSeats:", trip.bookedSeats);

  try {
    await trip.save();
    console.log("✅ Trip saved to database");
    console.log("====================================");
    console.log("🎉 BOOKING CONFIRMATION COMPLETE");
    console.log("   Trip:", trip.tripName);
    console.log("   Seats confirmed:", seatsToBook);
    console.log("   Total booked:", trip.bookedSeats, "/", trip.totalSeats);
    console.log("====================================");
  } catch (saveError) {
    console.error("❌ ERROR saving trip:", saveError);
    console.error("   Stack:", saveError.stack);
    throw saveError;
  }

  // Send SMS confirmation
  try {
    const Customer = mongoose.model('Customer');
    const customer = await Customer.findById(booking.customer);
    const phoneNumber = customer?.phoneNumber || customer?.phone;

    if (phoneNumber) {
      const tripType = trip.isPrivate ? 'private' : 'shared';
      await sendSMS(
        phoneNumber,
        `✅ Your ${tripType} trip "${trip.tripName}" is confirmed! ${seatsToBook} seat(s). Departure: ${trip.startDateTime.toLocaleDateString()}`
      );
      console.log("📱 SMS confirmation sent to:", phoneNumber);
    } else {
      console.log("⚠️ No phone number found for customer:", booking.customer);
    }
  } catch (smsErr) {
    console.error("❌ SMS notification failed:", smsErr.message);
    // Don't fail webhook if SMS fails
  }
}

/**
 * 🆕 DEBUG ENDPOINT: Check booking status manually
 * Add this route for debugging: GET /api/recreationaltrips/debug-booking/:tripId/:paymentIntentId
 */
export const debugBookingStatus = async (req, res) => {
  try {
    const { tripId, paymentIntentId } = req.params;

    console.log("🔍 DEBUG: Checking booking status");
    console.log("   Trip ID:", tripId);
    console.log("   Payment Intent:", paymentIntentId);

    const trip = await RecreationalTrip.findById(tripId);

    if (!trip) {
      return res.status(404).json({
        success: false,
        error: "Trip not found"
      });
    }

    const booking = trip.registeredUsers.find(
      u => u.paymentIntentId === paymentIntentId
    );

    if (!booking) {
      return res.json({
        success: false,
        error: "Booking not found",
        trip: {
          id: trip._id,
          name: trip.tripName,
          bookedSeats: trip.bookedSeats,
          totalSeats: trip.totalSeats
        },
        allBookings: trip.registeredUsers.map(u => ({
          customer: u.customer,
          paymentIntentId: u.paymentIntentId,
          status: u.paymentStatus,
          seats: u.seatsBooked
        }))
      });
    }

    return res.json({
      success: true,
      trip: {
        id: trip._id,
        name: trip.tripName,
        bookedSeats: trip.bookedSeats,
        totalSeats: trip.totalSeats,
        status: trip.status
      },
      booking: {
        customer: booking.customer,
        paymentIntentId: booking.paymentIntentId,
        paymentStatus: booking.paymentStatus,
        seatsBooked: booking.seatsBooked,
        paidAmount: booking.paidAmount,
        registeredAt: booking.registeredAt,
        paymentDate: booking.paymentDate
      }
    });

  } catch (error) {
    console.error("Debug endpoint error:", error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
