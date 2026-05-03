import { Schema, model } from "mongoose";

const documentSchema = new Schema({
  url: {
    type: String,
    required: true,
  },
  public_id: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['registration', 'insurance', 'permit', 'other'],
    required: true,
  },
  expiryDate: {
    type: Date,
  },
  isApproved: {
    type: Boolean,
    default: false,
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
  },
});

const vehicleSchema = new Schema(
  {
    make: {
      type: String,
      required: true,
    },
    model: {
      type: String,
      required: true,
    },
    year: {
      type: Number,
      required: true,
    },
    licensePlate: {
      type: String,
      required: true,
    },
    color: {
      type: String,
    },
    type: {
      type: String,
    }, // e.g., Sedan, SUV, etc.

    documents: [documentSchema],

    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },

    assignedDriver: {
      type: Schema.Types.ObjectId,
      ref: 'Driver',
    },
  },
  { timestamps: true }
);

export default model("Vehicle", vehicleSchema);