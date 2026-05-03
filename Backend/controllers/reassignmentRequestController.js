// import mongoose from "mongoose";
// import { ReassignmentRequest } from "../models/reassignmentRequest.js";
// import Booking from "../models/airportBookings.js";
// import { CityToCityBooking } from "../models/cityToCityBooking.js";
// import { RentACarBooking } from "../models/rentACarBooking.js";
// import { RecreationalTrip } from "../models/recreationalTrip.js";

// // ── helpers ─────────────────────────────────────────────────────────────────

// const bookingModels = {
//   airport: Booking,
//   "city-to-city": CityToCityBooking,
//   "rent-a-car": RentACarBooking,
//   recreational: RecreationalTrip,
// };

// /**
//  * Return the single date field that represents "when the ride starts"
//  * for each service type.  All other fields on the document are irrelevant
//  * for the 50-minute window check.
//  */
// function getPickupTime(booking, serviceType) {
//   switch (serviceType) {
//     case "airport":
//       return booking.bookingDateTime;
//     case "city-to-city":
//       return booking.departureDateTime;
//     case "rent-a-car":
//       return booking.pickupDateTime;
//     case "recreational":
//       return booking.startDateTime;
//     default:
//       return null;
//   }
// }

// const MINUTES_BEFORE_PICKUP = 50;

// // ── Driver: create a request ────────────────────────────────────────────────

// /**
//  * POST /api/reassignment-request
//  * Body  { bookingId, serviceType, reason }
//  * Auth  Bearer <driver-token>   (req.user._id must equal booking.assignedDriver)
//  */
// export const createReassignmentRequest = async (req, res) => {
//   try {
//     const driverId = req.user._id;
//     const { bookingId, serviceType, reason } = req.body;

//     // ── basic validation ──────────────────────────────────────────────────
//     if (!bookingId || !serviceType || !reason || !reason.trim()) {
//       return res.status(400).json({
//         error: "bookingId, serviceType, and reason are all required.",
//       });
//     }

//     if (!mongoose.Types.ObjectId.isValid(bookingId)) {
//       return res.status(400).json({ error: "Invalid bookingId." });
//     }

//     const Model = bookingModels[serviceType];
//     if (!Model) {
//       return res.status(400).json({ error: "Invalid serviceType." });
//     }

//     // ── fetch booking ─────────────────────────────────────────────────────
//     const booking = await Model.findById(bookingId);
//     if (!booking) {
//       return res.status(404).json({ error: "Booking not found." });
//     }

//     // ── ownership check ───────────────────────────────────────────────────
//     if (booking.assignedDriver?.toString() !== driverId.toString()) {
//       return res.status(403).json({
//         error: "You are not the assigned driver for this booking.",
//       });
//     }

//     // ── status check ──────────────────────────────────────────────────────
//     if (booking.status !== "driver-assigned") {
//       return res.status(400).json({
//         error:
//           "Reassignment can only be requested when the booking status is 'driver-assigned'.",
//       });
//     }

//     // ── 50-minute window check ────────────────────────────────────────────
//     const pickupTime = getPickupTime(booking, serviceType);
//     if (!pickupTime) {
//       return res.status(400).json({
//         error: "Could not determine pickup time for this booking.",
//       });
//     }

//     const minutesUntilPickup =
//       (new Date(pickupTime).getTime() - Date.now()) / (1000 * 60);

//     if (minutesUntilPickup < MINUTES_BEFORE_PICKUP) {
//       return res.status(400).json({
//         error: `Reassignment requests must be made at least ${MINUTES_BEFORE_PICKUP} minutes before pickup. Only ${Math.max(0, Math.floor(minutesUntilPickup))} minute(s) remaining.`,
//       });
//     }

//     // ── duplicate-pending guard ───────────────────────────────────────────
//     const existing = await ReassignmentRequest.findOne({
//       bookingId,
//       driver: driverId,
//       status: "pending",
//     });

//     if (existing) {
//       return res.status(409).json({
//         error: "You already have a pending reassignment request for this booking.",
//       });
//     }

//     // ── create ────────────────────────────────────────────────────────────
//     const request = await ReassignmentRequest.create({
//       driver: driverId,
//       bookingId,
//       serviceType,
//       reason: reason.trim(),
//     });

//     res.status(201).json({
//       message: "Reassignment request submitted successfully.",
//       request,
//     });
//   } catch (err) {
//     console.error("createReassignmentRequest error:", err);
//     res.status(500).json({ error: "Failed to create reassignment request." });
//   }
// };

// // ── Admin: list pending requests ────────────────────────────────────────────

// /**
//  * GET /api/admin/reassignment-requests
//  * Query  ?status=pending|approved|denied   (defaults to "pending")
//  * Auth   Bearer <admin-token>
//  */
// export const listReassignmentRequests = async (req, res) => {
//   try {
//     const { status = "pending", page = 1, limit = 20 } = req.query;

//     const filter = {};
//     if (["pending", "approved", "denied"].includes(status)) {
//       filter.status = status;
//     }

//     const skip = (parseInt(page) - 1) * parseInt(limit);

//     const [requests, total] = await Promise.all([
//       ReassignmentRequest.find(filter)
//         .populate("driver", "fullName phoneNumber picture")
//         .sort({ createdAt: -1 })
//         .skip(skip)
//         .limit(parseInt(limit)),
//       ReassignmentRequest.countDocuments(filter),
//     ]);

//     // Attach a small pickup-time snapshot so the admin list can show it
//     // without a second round-trip per row.
//     const enriched = await Promise.all(
//       requests.map(async (r) => {
//         const plain = r.toObject({ virtuals: true });
//         try {
//           const Model = bookingModels[r.serviceType];
//           if (Model) {
//             const booking = await Model.findById(r.bookingId).select(
//               "pickupLocation dropoffLocation bookingDateTime departureDateTime pickupDateTime startDateTime originCity destinationCity status vehicleType"
//             );
//             plain.bookingSnapshot = booking
//               ? {
//                   pickup:
//                     booking.pickupLocation ||
//                     booking.originCity ||
//                     "N/A",
//                   dropoff:
//                     booking.dropoffLocation ||
//                     booking.destinationCity ||
//                     "N/A",
//                   pickupTime: getPickupTime(booking, r.serviceType),
//                   bookingStatus: booking.status,
//                   vehicleType: booking.vehicleType,
//                 }
//               : null;
//           }
//         } catch (_) {
//           plain.bookingSnapshot = null;
//         }
//         return plain;
//       })
//     );

//     res.status(200).json({
//       data: enriched,
//       pagination: {
//         total,
//         page: parseInt(page),
//         limit: parseInt(limit),
//         totalPages: Math.ceil(total / parseInt(limit)),
//       },
//     });
//   } catch (err) {
//     console.error("listReassignmentRequests error:", err);
//     res.status(500).json({ error: "Failed to fetch reassignment requests." });
//   }
// };

// // ── Admin: approve / deny a single request ─────────────────────────────────

// /**
//  * PUT /api/admin/reassignment-requests/:requestId
//  * Body  { status: "approved" | "denied",  adminNote?: string }
//  * Auth  Bearer <admin-token>
//  *
//  * "approved" just flips the status — the actual reassignment (picking the new
//  * driver) is done on the existing Ride-Detail screen via the reassign endpoint
//  * that already exists.  The frontend navigates there automatically.
//  */
// export const updateReassignmentRequest = async (req, res) => {
//   try {
//     const { requestId } = req.params;
//     const { status, adminNote } = req.body;

//     if (!["approved", "denied"].includes(status)) {
//       return res.status(400).json({
//         error: "status must be 'approved' or 'denied'.",
//       });
//     }

//     if (!mongoose.Types.ObjectId.isValid(requestId)) {
//       return res.status(400).json({ error: "Invalid requestId." });
//     }

//     const request = await ReassignmentRequest.findById(requestId);
//     if (!request) {
//       return res.status(404).json({ error: "Request not found." });
//     }

//     if (request.status !== "pending") {
//       return res.status(400).json({
//         error: "Only pending requests can be approved or denied.",
//       });
//     }

//     request.status = status;
//     request.actedBy = req.user._id;
//     request.actedAt = new Date();
//     if (adminNote) request.adminNote = adminNote.trim();

//     await request.save();

//     res.status(200).json({
//       message: `Request ${status}.`,
//       request,
//     });
//   } catch (err) {
//     console.error("updateReassignmentRequest error:", err);
//     res.status(500).json({ error: "Failed to update reassignment request." });
//   }
// };

import mongoose from "mongoose";
import { ReassignmentRequest } from "../models/reassignmentRequest.js";
import Booking from "../models/airportBookings.js";
import { CityToCityBooking } from "../models/cityToCityBooking.js";
import { RentACarBooking } from "../models/rentACarBooking.js";
import { RecreationalTrip } from "../models/recreationalTrip.js";
import Driver from "../models/driver.js";
import sendSMS from "../utils/sendSMS.js";
import { emitToDriver, emitBookingUpdate } from "../utils/socket.js";

// ── helpers ─────────────────────────────────────────────────────────────────

const bookingModels = {
  airport: Booking,
  "city-to-city": CityToCityBooking,
  "rent-a-car": RentACarBooking,
  recreational: RecreationalTrip,
};

/**
 * Return the single date field that represents "when the ride starts"
 * for each service type.  All other fields on the document are irrelevant
 * for the 50-minute window check.
 */
function getPickupTime(booking, serviceType) {
  switch (serviceType) {
    case "airport":
      return booking.bookingDateTime;
    case "city-to-city":
      return booking.departureDateTime;
    case "rent-a-car":
      return booking.pickupDateTime;
    case "recreational":
      return booking.startDateTime;
    default:
      return null;
  }
}

const MINUTES_BEFORE_PICKUP = 50;

// ── Driver: create a request ────────────────────────────────────────────────

/**
 * POST /api/reassignment-request
 * Body  { bookingId, serviceType, reason }
 * Auth  Bearer <driver-token>   (req.user._id must equal booking.assignedDriver)
 */
export const createReassignmentRequest = async (req, res) => {
  try {
    const driverId = req.user._id;
    const { bookingId, serviceType, reason } = req.body;

    // ── basic validation ──────────────────────────────────────────────────
    if (!bookingId || !serviceType || !reason || !reason.trim()) {
      return res.status(400).json({
        error: "bookingId, serviceType, and reason are all required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ error: "Invalid bookingId." });
    }

    const Model = bookingModels[serviceType];
    if (!Model) {
      return res.status(400).json({ error: "Invalid serviceType." });
    }

    // ── fetch booking ─────────────────────────────────────────────────────
    const booking = await Model.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ error: "Booking not found." });
    }

    // ── ownership check ───────────────────────────────────────────────────
    if (booking.assignedDriver?.toString() !== driverId.toString()) {
      return res.status(403).json({
        error: "You are not the assigned driver for this booking.",
      });
    }

    // ── status check ──────────────────────────────────────────────────────
    if (booking.status !== "driver-assigned") {
      return res.status(400).json({
        error:
          "Reassignment can only be requested when the booking status is 'driver-assigned'.",
      });
    }

    // ── 50-minute window check ────────────────────────────────────────────
    const pickupTime = getPickupTime(booking, serviceType);
    if (!pickupTime) {
      return res.status(400).json({
        error: "Could not determine pickup time for this booking.",
      });
    }

    const minutesUntilPickup =
      (new Date(pickupTime).getTime() - Date.now()) / (1000 * 60);

    if (minutesUntilPickup < MINUTES_BEFORE_PICKUP) {
      return res.status(400).json({
        error: `Reassignment requests must be made at least ${MINUTES_BEFORE_PICKUP} minutes before pickup. Only ${Math.max(0, Math.floor(minutesUntilPickup))} minute(s) remaining.`,
      });
    }

    // ── duplicate-pending guard ───────────────────────────────────────────
    const existing = await ReassignmentRequest.findOne({
      bookingId,
      driver: driverId,
      status: "pending",
    });

    if (existing) {
      return res.status(409).json({
        error: "You already have a pending reassignment request for this booking.",
      });
    }

    // ── create ────────────────────────────────────────────────────────────
    const request = await ReassignmentRequest.create({
      driver: driverId,
      bookingId,
      serviceType,
      reason: reason.trim(),
    });

    res.status(201).json({
      message: "Reassignment request submitted successfully.",
      request,
    });
  } catch (err) {
    console.error("createReassignmentRequest error:", err);
    res.status(500).json({ error: "Failed to create reassignment request." });
  }
};

// ── Admin: list pending requests ────────────────────────────────────────────

/**
 * GET /api/admin/reassignment-requests
 * Query  ?status=pending|approved|denied   (defaults to "pending")
 * Auth   Bearer <admin-token>
 */
export const listReassignmentRequests = async (req, res) => {
  try {
    const { status = "pending", page = 1, limit = 20 } = req.query;

    const filter = {};
    if (["pending", "approved", "denied"].includes(status)) {
      filter.status = status;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [requests, total] = await Promise.all([
      ReassignmentRequest.find(filter)
        .populate("driver", "fullName phoneNumber picture")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      ReassignmentRequest.countDocuments(filter),
    ]);

    // Attach a small pickup-time snapshot so the admin list can show it
    // without a second round-trip per row.
    const enriched = await Promise.all(
      requests.map(async (r) => {
        const plain = r.toObject({ virtuals: true });
        try {
          const Model = bookingModels[r.serviceType];
          if (Model) {
            const booking = await Model.findById(r.bookingId).select(
              "pickupLocation dropoffLocation bookingDateTime departureDateTime pickupDateTime startDateTime originCity destinationCity status vehicleType"
            );
            plain.bookingSnapshot = booking
              ? {
                  pickup:
                    booking.pickupLocation ||
                    booking.originCity ||
                    "N/A",
                  dropoff:
                    booking.dropoffLocation ||
                    booking.destinationCity ||
                    "N/A",
                  pickupTime: getPickupTime(booking, r.serviceType),
                  bookingStatus: booking.status,
                  vehicleType: booking.vehicleType,
                }
              : null;
          }
        } catch (_) {
          plain.bookingSnapshot = null;
        }
        return plain;
      })
    );

    res.status(200).json({
      data: enriched,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error("listReassignmentRequests error:", err);
    res.status(500).json({ error: "Failed to fetch reassignment requests." });
  }
};

// ── Admin: approve / deny a single request ─────────────────────────────────

/**
 * PUT /api/admin/reassignment-requests/:requestId
 * Body  { status: "approved" | "denied",  adminNote?: string }
 * Auth  Bearer <admin-token>
 *
 * ✅ UPDATED: When approved, this now unassigns the driver from the booking
 */
export const updateReassignmentRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { status, adminNote } = req.body;

    console.log('📝 Processing reassignment request:', {
      requestId,
      status,
      adminNote
    });

    if (!["approved", "denied"].includes(status)) {
      return res.status(400).json({
        error: "status must be 'approved' or 'denied'.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      return res.status(400).json({ error: "Invalid requestId." });
    }

    const request = await ReassignmentRequest.findById(requestId)
      .populate('driver', 'fullName phoneNumber');
    
    if (!request) {
      return res.status(404).json({ error: "Request not found." });
    }

    if (request.status !== "pending") {
      return res.status(400).json({
        error: "Only pending requests can be approved or denied.",
      });
    }

    // ✅ NEW: If approved, unassign the driver from the booking
    if (status === "approved") {
      console.log('✅ Approval detected, unassigning driver from booking...');
      
      const Model = bookingModels[request.serviceType];
      if (!Model) {
        return res.status(400).json({ 
          error: `Invalid service type: ${request.serviceType}` 
        });
      }

      const booking = await Model.findById(request.bookingId);
      
      if (!booking) {
        console.warn('⚠️ Booking not found, proceeding with request approval only');
      } else {
        console.log('📦 Found booking:', {
          id: booking._id,
          currentDriver: booking.assignedDriver,
          status: booking.status
        });

        // Store the old driver info before unassigning
        const oldDriverId = booking.assignedDriver?.toString();
        const driverName = request.driver?.fullName || 'Driver';

        // Unassign the driver
        booking.assignedDriver = null;
        booking.driverInfoSnapshot = null;
        
        // Reset status to pending (ready for reassignment)
        const previousStatus = booking.status;
        booking.status = "pending";
        
        // Clear OTP and navigation links since there's no driver
        booking.otpCode = null;
        booking.otpExpiresAt = null;
        booking.navigationLinkForDriver = null;

        // ✅ FIX: Don't add to reassignment history to avoid validation errors
        // The schema requires newDriver fields, but we're unassigning (no new driver)
        // We'll just update the booking without adding history for unassignment
        // If you need history, the schema needs to be updated to make newDriver fields optional

        await booking.save();

        console.log('✅ Driver unassigned from booking:', {
          bookingId: booking._id,
          previousStatus,
          newStatus: booking.status,
          unassignedDriver: driverName
        });

        // ✅ Notify the driver via socket
        if (oldDriverId) {
          try {
            emitToDriver(oldDriverId, "bookingUnassigned", {
              bookingId: booking._id,
              message: "Your reassignment request has been approved. You are no longer assigned to this booking.",
              requestId: request._id,
              reason: request.reason
            });
            console.log('📡 Socket notification sent to driver');
          } catch (socketErr) {
            console.warn('⚠️ Failed to send socket notification:', socketErr.message);
          }
        }

        // ✅ Send SMS to driver
        if (request.driver?.phoneNumber) {
          try {
            await sendSMS(
              request.driver.phoneNumber,
              `✅ Your reassignment request for booking ${booking._id.toString().slice(-6)} has been approved. You are no longer assigned to this ride.`
            );
            console.log('📱 SMS sent to driver:', request.driver.phoneNumber);
          } catch (smsErr) {
            console.warn('⚠️ Failed to send SMS to driver:', smsErr.message);
          }
        }

        // ✅ Emit booking update
        try {
          emitBookingUpdate(booking);
          console.log('📡 Booking update emitted');
        } catch (updateErr) {
          console.warn('⚠️ Failed to emit booking update:', updateErr.message);
        }
      }
    }

    // Update the reassignment request status
    request.status = status;
    request.actedBy = req.user._id;
    request.actedAt = new Date();
    if (adminNote) request.adminNote = adminNote.trim();

    await request.save();

    console.log('✅ Reassignment request updated:', {
      requestId: request._id,
      status: request.status,
      actedBy: request.actedBy
    });

    res.status(200).json({
      message: status === "approved" 
        ? "Request approved and driver unassigned successfully." 
        : `Request ${status}.`,
      request,
      driverUnassigned: status === "approved"
    });
  } catch (err) {
    console.error("❌ updateReassignmentRequest error:", err);
    res.status(500).json({ 
      error: "Failed to update reassignment request.",
      details: err.message 
    });
  }
};
