import { RefundPolicy } from "../models/refundPolicy.js";

/**
 * Calculate refund amount based on cancellation time and policy
 * @param {Object} params - { paidAmount, serviceType, pickupDateTime }
 * @returns {Object} - { refundAmount, refundPercentage, processingFee, reason }
 */
export const calculateRefund = async ({ paidAmount, serviceType, pickupDateTime }) => {
  try {
    const policy = await RefundPolicy.findOne({ singleton: "REFUND_POLICY" });
    
    if (!policy) {
      throw new Error("Refund policy not found");
    }

    const servicePolicy = policy.serviceTypePolicies[serviceType];
    
    if (!servicePolicy?.enabled) {
      return {
        refundAmount: 0,
        refundPercentage: 0,
        processingFee: 0,
        reason: "Refunds not available for this service type"
      };
    }

    const now = new Date();
    const pickup = new Date(pickupDateTime);
    const hoursUntilPickup = (pickup - now) / (1000 * 60 * 60);

    // No refund if cancelled too close to pickup time
    if (hoursUntilPickup < policy.noRefundAfterHours) {
      return {
        refundAmount: 0,
        refundPercentage: 0,
        processingFee: paidAmount,
        reason: `Cancellations within ${policy.noRefundAfterHours} hours of pickup are non-refundable`
      };
    }

    // Find applicable refund tier
    const sortedTiers = [...policy.refundTiers].sort((a, b) => 
      b.hoursBeforePickup - a.hoursBeforePickup
    );

    let refundPercentage = 0;
    
    for (const tier of sortedTiers) {
      if (hoursUntilPickup >= tier.hoursBeforePickup) {
        refundPercentage = tier.refundPercentage;
        break;
      }
    }

    // Apply minimum refund percentage for recreational trips
    if (serviceType === 'recreationalTrip' && refundPercentage < servicePolicy.minimumRefundPercentage) {
      refundPercentage = servicePolicy.minimumRefundPercentage;
    }

    // Calculate refund
    let refundAmount = (paidAmount * refundPercentage) / 100;
    
    // Deduct processing fee
    refundAmount = Math.max(0, refundAmount - servicePolicy.processingFee);

    return {
      refundAmount: Math.round(refundAmount),
      refundPercentage,
      processingFee: servicePolicy.processingFee,
      reason: `${refundPercentage}% refund (cancelled ${Math.round(hoursUntilPickup)}h before pickup)`
    };

  } catch (error) {
    console.error("Refund calculation error:", error);
    throw error;
  }
};