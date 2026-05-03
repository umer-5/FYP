import mongoose from "mongoose";

const reassignmentRequestSchema = new mongoose.Schema(
  {
    /** Driver who owns the current ride and is requesting reassignment */
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Driver",
      required: true,
    },

    /** The booking that should be reassigned */
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    /**
     * Which booking collection the bookingId lives in.
     * Must match the keys used in the existing bookingModels map:
     *   airport | city-to-city | rent-a-car | recreational
     */
    serviceType: {
      type: String,
      enum: ["airport", "city-to-city", "rent-a-car", "recreational"],
      required: true,
    },

    /** Human-readable reason the driver wants out */
    reason: {
      type: String,
      required: true,
      trim: true,
    },

    /** Current lifecycle state of the request */
    status: {
      type: String,
      enum: ["pending", "approved", "denied"],
      default: "pending",
    },

    /** Optional note the admin leaves when approving / denying */
    adminNote: {
      type: String,
      trim: true,
      default: null,
    },

    /** Admin who acted on the request (null while still pending) */
    actedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },

    /** When the admin acted */
    actedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true } // gives us createdAt / updatedAt for free
);

// Index the two most common query patterns
reassignmentRequestSchema.index({ status: 1, createdAt: -1 });
reassignmentRequestSchema.index({ driver: 1, createdAt: -1 });

export const ReassignmentRequest = mongoose.model(
  "ReassignmentRequest",
  reassignmentRequestSchema
);