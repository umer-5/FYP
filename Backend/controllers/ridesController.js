import mongoose from "mongoose";
import Booking from "../models/airportBookings.js";
import { CityToCityBooking } from "../models/cityToCityBooking.js";
import { RentACarBooking } from "../models/rentACarBooking.js";
import { RecreationalTrip } from "../models/recreationalTrip.js";
import { calculateRefund } from "../utils/refundCalculator.js";
import stripe from "../utils/stripe.js";
import sendSMS from "../utils/sendSMS.js";
import { emitBookingUpdate } from "../utils/socket.js";

const EDIT_WINDOW_MINUTES = 35;

const serviceModels = {
  airport: Booking,
  cityToCity: CityToCityBooking,
  rentACar: RentACarBooking,
  recreationalTrip: RecreationalTrip
};

/**
 * Check if ride can be edited
 * Can edit if: pickup time is in future AND at least 35 minutes away AND status allows it
 */
function canEditRide(pickupTime, status) {
  // Cannot edit these statuses
  if (['in-progress', 'completed', 'cancelled'].includes(status)) {
    return false;
  }

  const now = Date.now();
  const pickup = new Date(pickupTime).getTime();
  const minutesUntilPickup = (pickup - now) / (1000 * 60);

  // Pickup time must be in the future and at least 35 minutes away
  return minutesUntilPickup >= EDIT_WINDOW_MINUTES;
}

/**
 * Check if ride can be cancelled
 * Can cancel if: pickup time is in future AND status allows it
 */
function canCancelRide(pickupTime, status) {
  // Cannot cancel these statuses
  if (['in-progress', 'completed', 'cancelled'].includes(status)) {
    return false;
  }

  const now = Date.now();
  const pickup = new Date(pickupTime).getTime();
  
  // Pickup time must be in the future
  return pickup > now;
}

/**
 * Get all rides for authenticated user
 */
export const getAllUserRides = async (req, res) => {
  try {
    const customerId = req.user._id;
    const { status } = req.query;

    const rides = [];
    const now = new Date();

    // Airport bookings
    const airportQuery = { customer: customerId };
    if (status === 'upcoming') {
      airportQuery.bookingDateTime = { $gte: now };
      airportQuery.status = { $nin: ['cancelled', 'completed'] };
    } else if (status === 'past') {
      airportQuery.$or = [
        { status: { $in: ['cancelled', 'completed'] } },
        { bookingDateTime: { $lt: now } }
      ];
    }

    const airportBookings = await Booking.find(airportQuery)
      .sort({ bookingDateTime: -1 })
      .lean();

    airportBookings.forEach(booking => {
      rides.push({
        ...booking,
        serviceType: 'airport',
        pickupTime: booking.bookingDateTime,
        canEdit: canEditRide(booking.bookingDateTime, booking.status),
        canCancel: canCancelRide(booking.bookingDateTime, booking.status),
        canConfirm: booking.status === 'estimated' && new Date(booking.bookingDateTime) > now
      });
    });

    // City-to-City
    const cityQuery = { customer: customerId };
    if (status === 'upcoming') {
      cityQuery.departureDateTime = { $gte: now };
      cityQuery.status = { $nin: ['cancelled', 'completed'] };
    } else if (status === 'past') {
      cityQuery.$or = [
        { status: { $in: ['cancelled', 'completed'] } },
        { departureDateTime: { $lt: now } }
      ];
    }

    const cityBookings = await CityToCityBooking.find(cityQuery)
      .sort({ departureDateTime: -1 })
      .lean();

    cityBookings.forEach(booking => {
      rides.push({
        ...booking,
        serviceType: 'cityToCity',
        pickupTime: booking.departureDateTime,
        canEdit: canEditRide(booking.departureDateTime, booking.status),
        canCancel: canCancelRide(booking.departureDateTime, booking.status),
        canConfirm: booking.status === 'estimated' && new Date(booking.departureDateTime) > now
      });
    });

    // Rent-a-Car
    const rentQuery = { customer: customerId };
    if (status === 'upcoming') {
      rentQuery.pickupDateTime = { $gte: now };
      rentQuery.status = { $nin: ['cancelled', 'completed'] };
    } else if (status === 'past') {
      rentQuery.$or = [
        { status: { $in: ['cancelled', 'completed'] } },
        { pickupDateTime: { $lt: now } }
      ];
    }

    const rentBookings = await RentACarBooking.find(rentQuery)
      .sort({ pickupDateTime: -1 })
      .lean();

    rentBookings.forEach(booking => {
      rides.push({
        ...booking,
        serviceType: 'rentACar',
        pickupTime: booking.pickupDateTime,
        canEdit: canEditRide(booking.pickupDateTime, booking.status),
        canCancel: canCancelRide(booking.pickupDateTime, booking.status),
        canConfirm: booking.status === 'estimated' && new Date(booking.pickupDateTime) > now
      });
    });

    rides.sort((a, b) => new Date(b.pickupTime) - new Date(a.pickupTime));

    res.json({
      success: true,
      count: rides.length,
      rides
    });

  } catch (error) {
    console.error("Get all rides error:", error);
    res.status(500).json({ error: "Failed to fetch rides" });
  }
};

/**
 * Update ride
 */
export const updateRide = async (req, res) => {
  try {
    const { rideId } = req.params;
    const { serviceType, ...updates } = req.body;
    const customerId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(rideId)) {
      return res.status(400).json({ error: "Invalid ride ID" });
    }

    const Model = serviceModels[serviceType];
    if (!Model) {
      return res.status(400).json({ error: "Invalid service type" });
    }

    const ride = await Model.findById(rideId);
    
    if (!ride) {
      return res.status(404).json({ error: "Ride not found" });
    }

    // Verify ownership
    const isOwner = serviceType === 'recreationalTrip' 
      ? (ride.privateOwner?.toString() === customerId.toString() ||
         ride.registeredUsers.some(u => u.customer.toString() === customerId.toString()))
      : ride.customer.toString() === customerId.toString();

    if (!isOwner) {
      return res.status(403).json({ error: "Not authorized" });
    }

    // Get pickup time
    const pickupTime = serviceType === 'airport' ? ride.bookingDateTime :
                       serviceType === 'cityToCity' ? ride.departureDateTime :
                       serviceType === 'rentACar' ? ride.pickupDateTime :
                       ride.startDateTime;

    if (!canEditRide(pickupTime, ride.status)) {
      return res.status(400).json({ 
        error: `Cannot edit. Must be at least ${EDIT_WINDOW_MINUTES} minutes before pickup and booking must not be in-progress, completed, or cancelled.`
      });
    }

    // Apply safe updates
    const allowedFields = ['noteForDriver', 'note', 'via', 'specialRequests', 'luggageCount', 'passengerCount'];
    const safeUpdates = {};
    allowedFields.forEach(field => {
      if (updates[field] !== undefined) {
        safeUpdates[field] = updates[field];
      }
    });

    Object.assign(ride, safeUpdates);
    await ride.save();

    emitBookingUpdate(ride);

    const phone = req.user.phone || req.user.phoneNumber;
    if (phone) {
      await sendSMS({
        to: phone,
        audience: "customer",
        category: "Ride Update",
        message: `Your ride details were updated successfully.`,
        reference: rideId,
        details: { serviceType, status: ride.status },
      });
    }

    res.json({
      success: true,
      message: "Ride updated",
      ride: {
        ...ride.toObject(),
        serviceType,
        canEdit: canEditRide(pickupTime, ride.status),
        canCancel: canCancelRide(pickupTime, ride.status)
      }
    });

  } catch (error) {
    console.error("Update ride error:", error);
    res.status(500).json({ error: "Failed to update ride" });
  }
};

/**
 * Cancel ride with refund (supports partial seat cancellation for recreational trips)
 */
export const cancelRide = async (req, res) => {
  try {
    const { rideId } = req.params;
    const { serviceType, seatsToCancel } = req.body;
    const customerId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(rideId)) {
      return res.status(400).json({ error: "Invalid ride ID" });
    }

    const Model = serviceModels[serviceType];
    if (!Model) {
      return res.status(400).json({ error: "Invalid service type" });
    }

    const ride = await Model.findById(rideId);
    
    if (!ride) {
      return res.status(404).json({ error: "Ride not found" });
    }

    // Verify ownership
    const isOwner = serviceType === 'recreationalTrip' 
      ? (ride.privateOwner?.toString() === customerId.toString() ||
         ride.registeredUsers.some(u => u.customer.toString() === customerId.toString()))
      : ride.customer.toString() === customerId.toString();

    if (!isOwner) {
      return res.status(403).json({ error: "Not authorized" });
    }

    // Get pickup time
    const pickupTime = serviceType === 'airport' ? ride.bookingDateTime :
                       serviceType === 'cityToCity' ? ride.departureDateTime :
                       serviceType === 'rentACar' ? ride.pickupDateTime :
                       ride.startDateTime;

    if (!canCancelRide(pickupTime, ride.status)) {
      return res.status(400).json({ error: "Cannot cancel at this stage or pickup time has passed" });
    }

    // Get payment info
    let paidAmount, paymentStatus, paymentIntentId;
    let refundInfo = null;
    
    if (serviceType === 'recreationalTrip') {
      const bookingIndex = ride.registeredUsers.findIndex(
        u => u.customer.toString() === customerId.toString()
      );
      
      if (bookingIndex === -1) {
        return res.status(404).json({ error: "Booking not found in this trip" });
      }
      
      const booking = ride.registeredUsers[bookingIndex];
      const totalSeatsBooked = booking.seatsBooked || 1;
      const isPublicTrip = ride.isPublic;
      
      // Validate seats to cancel for public trips
      let seatsToRemove = totalSeatsBooked;
      
      if (isPublicTrip && seatsToCancel !== undefined) {
        seatsToRemove = parseInt(seatsToCancel);
        
        if (isNaN(seatsToRemove) || seatsToRemove < 1) {
          return res.status(400).json({ error: "Seats to cancel must be at least 1" });
        }
        
        if (seatsToRemove > totalSeatsBooked) {
          return res.status(400).json({ 
            error: `You can only cancel up to ${totalSeatsBooked} seat${totalSeatsBooked > 1 ? 's' : ''}` 
          });
        }
      }
      
      if (!isPublicTrip) {
        seatsToRemove = totalSeatsBooked;
      }
      
      const isPartialCancel = seatsToRemove < totalSeatsBooked;
      
      if (booking.paymentStatus === 'Paid' && booking.paymentIntentId) {
        const totalPaidAmount = booking.paidAmount || 0;
        const pricePerSeat = totalPaidAmount / totalSeatsBooked;
        paidAmount = pricePerSeat * seatsToRemove;
        paymentStatus = booking.paymentStatus;
        paymentIntentId = booking.paymentIntentId;
        
        refundInfo = await calculateRefund({
          paidAmount,
          serviceType: 'recreationalTrip',
          pickupDateTime: pickupTime
        });

        if (refundInfo.refundAmount > 0 && paymentIntentId) {
          try {
            await stripe.refunds.create({
              payment_intent: paymentIntentId,
              amount: Math.round(refundInfo.refundAmount * 100),
              reason: 'requested_by_customer'
            });

            if (isPartialCancel) {
              booking.seatsBooked = totalSeatsBooked - seatsToRemove;
              booking.paidAmount = totalPaidAmount - paidAmount;
            } else {
              booking.paymentStatus = "Refunded";
              booking.refundAmount = refundInfo.refundAmount;
              booking.refundReason = refundInfo.reason;
            }
            
          } catch (stripeError) {
            console.error("Stripe refund error:", stripeError);
            return res.status(500).json({ error: "Refund processing failed" });
          }
        }
      } else {
        if (isPartialCancel) {
          booking.seatsBooked = totalSeatsBooked - seatsToRemove;
        } else {
          booking.paymentStatus = "Cancelled";
        }
      }
      
      if (!isPartialCancel && ride.registeredUsers.length === 1) {
        ride.status = "cancelled";
      }
      
      await ride.save();
      
      const phone = req.user.phone || req.user.phoneNumber;
      if (phone) {
        let smsMessage;
        if (isPartialCancel) {
          smsMessage = `✅ ${seatsToRemove} seat${seatsToRemove > 1 ? 's' : ''} cancelled from trip ${rideId}.`;
          if (refundInfo && refundInfo.refundAmount > 0) {
            // smsMessage += ` Refund of ${refundInfo.refundAmount} PKR will be processed within 5-7 business days.`;
            smsMessage += ` Refund of $ ${refundInfo.refundAmount} has been initiated.`;
          }
        } else {
          smsMessage = `Your ${serviceType} ride has been cancelled.`;
          if (refundInfo && refundInfo.refundAmount > 0) {
            // smsMessage += ` Refund of ${refundInfo.refundAmount} PKR will be processed within 5-7 business days.`;
            smsMessage += ` Refund of $ ${refundInfo.refundAmount} has been initiated.`;
          }
        }
        await sendSMS({
          to: phone,
          audience: "customer",
          category: "Ride Cancellation",
          message: smsMessage,
          reference: rideId,
          details: { serviceType, refund: refundInfo?.refundAmount || 0 },
        });
      }
      
      return res.json({
        success: true,
        message: isPartialCancel 
          ? `${seatsToRemove} seat${seatsToRemove > 1 ? 's' : ''} cancelled successfully`
          : "Booking cancelled successfully",
        refundInfo: refundInfo || { 
          refundAmount: 0, 
          reason: 'Booking cancelled' 
        },
        isPartialCancel,
        seatsRemaining: isPartialCancel ? (totalSeatsBooked - seatsToRemove) : 0,
        ride: {
          ...ride.toObject(),
          serviceType
        }
      });
      
    } else {
      // For other services
      paidAmount = ride.payment?.amount || 0;
      paymentStatus = ride.payment?.status || 'Pending';
      
      if (paymentStatus === "Paid" && ride.payment?.paymentIntentId) {
        refundInfo = await calculateRefund({
          paidAmount,
          serviceType: serviceType === 'cityToCity' ? 'cityToCity' : 
                       serviceType === 'rentACar' ? 'rentACar' : 'airport',
          pickupDateTime: pickupTime
        });

        if (refundInfo.refundAmount > 0) {
          try {
            await stripe.refunds.create({
              payment_intent: ride.payment.paymentIntentId,
              amount: Math.round(refundInfo.refundAmount * 100),
              reason: 'requested_by_customer'
            });

            ride.payment.status = "Refunded";
            ride.payment.refundAmount = refundInfo.refundAmount;
            ride.payment.refundReason = refundInfo.reason;
          } catch (stripeError) {
            console.error("Stripe refund error:", stripeError);
            return res.status(500).json({ error: "Refund processing failed" });
          }
        }
      }
      
      ride.status = "cancelled";
      await ride.save();
      
      const phone = req.user.phone || req.user.phoneNumber;
      if (phone) {
        await sendSMS({
          to: phone,
          audience: "customer",
          category: "Ride Cancellation",
          message: `Your ${serviceType} ride has been cancelled.`,
          reference: rideId,
          details: { refund: refundInfo?.refundAmount || 0 },
        });
      }
      
      return res.json({
        success: true,
        message: "Ride cancelled",
        refundInfo: refundInfo || { 
          refundAmount: 0, 
          reason: 'Booking cancelled. No payment was processed.' 
        },
        ride: {
          ...ride.toObject(),
          serviceType
        }
      });
    }

  } catch (error) {
    console.error("Cancel ride error:", error);
    res.status(500).json({ error: error.message || "Failed to cancel ride" });
  }
};

/**
 * Confirm ride - only for estimated rides
 */
export const confirmRide = async (req, res) => {
  try {
    const { rideId } = req.params;
    const { serviceType } = req.body;
    const customerId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(rideId)) {
      return res.status(400).json({ error: "Invalid ride ID" });
    }

    const Model = serviceModels[serviceType];
    if (!Model) {
      return res.status(400).json({ error: "Invalid service type" });
    }

    const ride = await Model.findById(rideId);
    
    if (!ride) {
      return res.status(404).json({ error: "Ride not found" });
    }

    // Verify ownership
    const isOwner = serviceType === 'recreationalTrip' 
      ? ride.registeredUsers.some(u => u.customer.toString() === customerId.toString())
      : ride.customer.toString() === customerId.toString();

    if (!isOwner) {
      return res.status(403).json({ error: "Not authorized" });
    }

    if (ride.status !== 'estimated') {
      return res.status(400).json({ 
        error: "Only estimated rides can be confirmed." 
      });
    }

    // Check if pickup time is in future
    const pickupTime = serviceType === 'airport' ? ride.bookingDateTime :
                       serviceType === 'cityToCity' ? ride.departureDateTime :
                       serviceType === 'rentACar' ? ride.pickupDateTime :
                       ride.startDateTime;
    
    if (new Date(pickupTime) <= new Date()) {
      return res.status(400).json({ error: "Cannot confirm a ride with past pickup time" });
    }

    ride.status = 'confirmed';
    await ride.save();

    emitBookingUpdate(ride);

    const phone = req.user.phone || req.user.phoneNumber;
    if (phone) {
      await sendSMS({
        to: phone,
        audience: "customer",
        category: "Ride Confirmation",
        message: "Your ride has been confirmed. A driver will be assigned shortly.",
        reference: rideId,
        details: { serviceType, status: ride.status },
      });
    }

    res.json({
      success: true,
      message: "Ride confirmed",
      ride: {
        ...ride.toObject(),
        serviceType
      }
    });

  } catch (error) {
    console.error("Confirm ride error:", error);
    res.status(500).json({ error: "Failed to confirm ride" });
  }
};

export const getMyRides = async (req, res) => {
  try {
    const userId = req.user._id;
    const userRole = req.user.role.toLowerCase();
    
    let rides = [];
    
    if (userRole === "passenger" || userRole === "customer") {
      // Fetch all ride types for customer
      const [airportRides, rentRides, cityRides, trips] = await Promise.all([
        Booking.find({ customer: userId }).select('pickupLocation dropoffLocation status createdAt').lean(),
        RentACarBooking.find({ customer: userId }).select('pickupLocation status createdAt').lean(),
        CityToCityBooking.find({ customer: userId }).select('originCity destinationCity status createdAt').lean(),
        RecreationalTrip.find({ 'registeredUsers.customer': userId }).select('startLocation endLocation status createdAt').lean()
      ]);
      
      rides = [
        ...airportRides.map(r => ({ ...r, type: 'airport-transfer' })),
        ...rentRides.map(r => ({ ...r, type: 'rent-a-car' })),
        ...cityRides.map(r => ({ ...r, type: 'city-to-city' })),
        ...trips.map(r => ({ ...r, type: 'trip' }))
      ];
    } else if (userRole === "driver") {
      // Fetch rides assigned to driver
      const [airportRides, rentRides, cityRides] = await Promise.all([
        AirportBooking.find({ assignedDriver: userId }).select('pickupLocation dropoffLocation status createdAt').lean(),
        RentACarBooking.find({ assignedDriver: userId }).select('pickupLocation status createdAt').lean(),
        CityToCityBooking.find({ assignedDriver: userId }).select('originCity destinationCity status createdAt').lean()
      ]);
      
      rides = [
        ...airportRides.map(r => ({ ...r, type: 'airport-transfer' })),
        ...rentRides.map(r => ({ ...r, type: 'rent-a-car' })),
        ...cityRides.map(r => ({ ...r, type: 'city-to-city' }))
      ];
    }
    
    res.json({ success: true, data: rides });
  } catch (err) {
    console.error("Error fetching user rides:", err);
    res.status(500).json({ error: "Failed to fetch rides" });
  }
};