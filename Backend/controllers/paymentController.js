// controllers/paymentController.js
import Booking from "../models/airportBookings.js";
import { Admin } from "../models/admin.js";
import stripe from "../utils/stripe.js";

/**
 * Create a Stripe Payment Intent for a booking
 */
// export const createBookingPayment = async (req, res) => {
//   try {
//     const { bookingId } = req.params;

//     const booking = await Booking.findById(bookingId);
//     if (!booking) return res.status(404).json({ message: "Booking not found" });

//     if (booking.paymentStatus === "paid") 
//       return res.status(400).json({ message: "Booking already paid" });

//     const admin = await Admin.findOne();
//     if (!admin?.stripeAccountId || !admin.stripeAccountLinked)
//       return res.status(500).json({ message: "Admin Stripe account not ready" });

//     // Amount in cents
//     const amount = Math.round(booking.fare * 100);

//     const paymentIntent = await stripe.paymentIntents.create({
//       amount,
//       currency: "usd", // or your currency
//       payment_method_types: ["card"],
//       description: `Payment for ride ${booking._id}`,
//       metadata: { bookingId: booking._id.toString() },
//     });

//     // Save paymentIntentId in booking
//     booking.paymentIntentId = paymentIntent.id;
//     await booking.save();

//     res.status(200).json({ clientSecret: paymentIntent.client_secret });
//   } catch (err) {
//     console.error("createBookingPayment error:", err);
//     res.status(500).json({ message: "Failed to create payment" });
//   }
// };







// export const createBookingPayment = async (req, res) => {
//   try {
//     const { bookingId } = req.params;
//     const { fare, paymentStatus } = req.body || {};

//     // Try to find the booking in DB
//     let booking = await Booking.findById(bookingId).catch(() => null);

//     // If no booking found, create a mock booking (for testing)
//     if (!booking) {
//       // if (isNaN(fare)) return res.status(400).json({ message: "Valid fare is required for mock booking" });
//       if (!fare) return res.status(400).json({ message: "Fare is required for mock booking" });
//       fare = Number(fare);
//       if (isNaN(fare) || fare <= 0)
//         return res.status(400).json({ message: "Fare must be a valid positive number" });
//       booking = {
//         _id: bookingId,
//         fare,
//         paymentStatus: paymentStatus || "unpaid",
//         isMock: true,
//       };
//       console.log("⚠️ Using mock booking for testing:", booking);
//     }

//     if (booking.paymentStatus === "paid")
//       return res.status(400).json({ message: "Booking already paid" });

//     const admin = await Admin.findOne();
//     if (!admin?.stripeAccountId || !admin.stripeAccountLinked)
//       return res.status(500).json({ message: "Admin Stripe account not ready" });

//     // Amount in cents
//     const amount = Math.round(booking.fare * 100);

//     const paymentIntent = await stripe.paymentIntents.create({
//       amount,
//       currency: "usd",
//       payment_method_types: ["card"],
//       description: `Payment for ride ${booking._id}`,
//       metadata: { bookingId: booking._id.toString(), mock: booking.isMock || false },
//     });

//     // Save paymentIntentId if booking exists in DB
//     if (!booking.isMock) {
//       booking.paymentIntentId = paymentIntent.id;
//       await booking.save();
//     }

//     res.status(200).json({
//       message: "Payment Intent created successfully",
//       clientSecret: paymentIntent.client_secret,
//       testMode: booking.isMock || false,
//     });
//   } catch (err) {
//     console.error("createBookingPayment error:", err);
//     res.status(500).json({ message: err.message || "Failed to create payment" });
//   }
// };
export const createBookingPayment = async (req, res) => {
  try {
    const { bookingId } = req.params;
    let { fare, paymentStatus } = req.body || {};

    // Find booking in DB
    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    if (booking.paymentStatus === "paid")
      return res.status(400).json({ message: "Booking already paid" });

    // Ensure fare is a valid number
    fare = fare !== undefined ? Number(fare) : booking.payment.fare;
    if (isNaN(fare) || fare <= 0) {
      return res.status(400).json({ message: "Booking fare is invalid" });
    }

    const admin = await Admin.findOne();
    if (!admin?.stripeAccountId || !admin.stripeAccountLinked)
      return res.status(500).json({ message: "Admin Stripe account not ready" });

    // Convert fare to cents for Stripe
    const amount = Math.round(fare * 100);

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: "usd",
      payment_method_types: ["card"],
      description: `Payment for ride ${booking._id}`,
      metadata: { bookingId: booking._id.toString() },
    });

    booking.paymentIntentId = paymentIntent.id;
    await booking.save();

    res.status(200).json({
      message: "Payment Intent created successfully",
      clientSecret: paymentIntent.client_secret,
      fare, // send back for display
    });
  } catch (err) {
    console.error("createBookingPayment error:", err);
    res.status(500).json({ message: err.message || "Failed to create payment" });
  }
};


/**
 * Get booking details for payment page
 */
export const getBookingDetails = async (req, res) => {
  try {
    const { bookingId } = req.params;

    if (!bookingId) {
      return res.status(400).json({ message: "Booking ID is required" });
    }

    const booking = await Booking.findById(bookingId).populate('customer', 'phone email');
    
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    // Check if already paid
    if (booking.payment?.status === "Paid") {
      return res.status(400).json({ message: "Booking already paid" });
    }

    // Return booking details needed for payment
    res.status(200).json({
      bookingId: booking._id,
      passengerName: booking.passengerName,
      passengerPhone: booking.passengerPhone,
      fare: booking.payment?.amount || 0,
      pickupLocation: booking.pickupLocation,
      dropoffLocation: booking.dropoffLocation,
      bookingDateTime: booking.bookingDateTime,
      vehicleType: booking.vehicleType,
      status: booking.status,
      paymentStatus: booking.payment?.status,
      tripType: booking.tripType,
      via: booking.via || [],
    });
  } catch (err) {
    console.error("getBookingDetails error:", err);
    res.status(500).json({ message: "Failed to fetch booking details" });
  }
};

/**
 * Stripe Webhook: mark booking as paid
 */
// export const stripeWebhook = async (req, res) => {
//   const sig = req.headers["stripe-signature"];
//   const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

//   let event;
//   try {
//     event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
//     console.log('✅ Webhook verified:', event.type);
//   } catch (err) {
//     console.error("Webhook signature verification failed:", err.message);
//     return res.status(400).send(`Webhook Error: ${err.message}`);
//   }

//   console.log('📩 Received event:', event.type);
//   if (event.type === "payment_intent.succeeded") {
//     const paymentIntent = event.data.object;
//     const bookingId = paymentIntent.metadata.bookingId;

//     if (!bookingId) {
//         console.warn('⚠️ No bookingId in metadata, skipping database update');
//         return res.json({ received: true, warning: 'No bookingId in metadata' });
//     }
//     await Booking.findByIdAndUpdate(bookingId, {
//       "payment.status": "Paid",
//       paidAt: new Date(),
//     });
//   }
//   // if (event.type === "payment_intent.succeeded") {
//   //   const paymentIntent = event.data.object;
//   //   const bookingId = paymentIntent.metadata.bookingId;
//   //   const isMock = paymentIntent.metadata.mock === 'true' || paymentIntent.metadata.mock === true;

//   //   if (!isMock) {
//   //     // Only update real bookings
//   //     await Booking.findByIdAndUpdate(bookingId, {
//   //       paymentStatus: "paid",
//   //       paidAt: new Date(),
//   //     });
//   //   } else {
//   //     console.log(`✅ Mock booking ${bookingId} marked as paid (no DB update)`);
//   //   }
//   // }

//   if (updated) {
//     console.log('✅ Booking updated as paid:', bookingId);
//     console.log('   Updated payment status:', updated.payment?.status);
//   } else {
//       console.warn('⚠️ Booking not found:', bookingId);
//     } 
//   res.json({ received: true });
// };


export const stripeWebhook = async (req, res) => {
  const sig = req.headers["stripe-signature"];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    console.log('✅ Regular Booking Webhook - Event verified:', event.type);
  } catch (err) {
    console.error("❌ Webhook signature verification failed:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === "payment_intent.succeeded") {
    const paymentIntent = event.data.object;
    const bookingId = paymentIntent.metadata.bookingId;
    const tripId = paymentIntent.metadata.tripId; // Check if this is a recreational trip

    console.log("💰 Payment Intent Succeeded (Regular Bookings Webhook)");
    console.log("  - Payment Intent ID:", paymentIntent.id);
    console.log("  - Metadata:", paymentIntent.metadata);

    // ✅ FILTER: Only process if this is a regular booking (no tripId)
    if (tripId) {
      console.log("⚠️ This is a recreational trip payment - ignoring in regular bookings webhook");
      return res.json({ received: true, note: 'Recreational trip - handled by other webhook' });
    }

    if (!bookingId) {
      console.warn('⚠️ No bookingId in metadata, skipping database update');
      return res.json({ received: true, warning: 'No bookingId in metadata' });
    }

    try {
      const updated = await Booking.findByIdAndUpdate(
        bookingId,
        {
          "payment.status": "Paid",
          paidAt: new Date(),
          paymentIntentId: paymentIntent.id,
        },
        { new: true }
      );

      if (updated) {
        console.log('✅ Regular booking updated as paid:', bookingId);
        console.log('   Payment status:', updated.payment?.status);
      } else {
        console.warn('⚠️ Booking not found:', bookingId);
      }
    } catch (error) {
      console.error('❌ Error updating booking:', error);
    }
  }

  res.json({ received: true });
};