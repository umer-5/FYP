// models/refundPolicy.js
import mongoose from "mongoose";

const refundPolicySchema = new mongoose.Schema({
  singleton: { type: String, default: "REFUND_POLICY", unique: true },
  
  // Refund percentages based on cancellation time before pickup
  refundTiers: [
    {
      hoursBeforePickup: { type: Number, required: true }, // e.g., 48, 24, 12
      refundPercentage: { type: Number, required: true, min: 0, max: 100 }, // e.g., 90, 50, 25
    }
  ],
  
  // Service-specific policies
  serviceTypePolicies: {
    airport: {
      enabled: { type: Boolean, default: true },
      processingFee: { type: Number, default: 50 }, // Fixed fee deducted
    },
    cityToCity: {
      enabled: { type: Boolean, default: true },
      processingFee: { type: Number, default: 100 },
    },
    rentACar: {
      enabled: { type: Boolean, default: true },
      processingFee: { type: Number, default: 75 },
    },
    recreationalTrip: {
      enabled: { type: Boolean, default: true },
      processingFee: { type: Number, default: 150 },
      minimumRefundPercentage: { type: Number, default: 10 }, // Never refund less than 10%
    }
  },
  
  // Special rules
  noRefundAfterHours: { type: Number, default: 2 }, // No refund if cancelled within 2 hours
  
}, { timestamps: true });

// Default refund tiers
refundPolicySchema.pre('save', function(next) {
  if (this.isNew && this.refundTiers.length === 0) {
    this.refundTiers = [
      { hoursBeforePickup: 72, refundPercentage: 90 },  // 3 days before: 90%
      { hoursBeforePickup: 48, refundPercentage: 75 },  // 2 days before: 75%
      { hoursBeforePickup: 24, refundPercentage: 50 },  // 1 day before: 50%
      { hoursBeforePickup: 12, refundPercentage: 25 },  // 12 hours before: 25%
      { hoursBeforePickup: 6, refundPercentage: 10 },   // 6 hours before: 10%
    ];
  }
  next();
});

export const RefundPolicy = mongoose.model("RefundPolicy", refundPolicySchema);