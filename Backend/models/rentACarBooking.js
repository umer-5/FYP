import mongoose from "mongoose";

const reassignmentHistorySchema = new mongoose.Schema({
  timestamp: { 
    type: Date, 
    default: Date.now 
  },
  oldDriver: {
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver' },
    name: String,
    phone: String
  },
  newDriver: {
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', required: true },
    name: { type: String, required: true },
    phone: String
  },
  reassignedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Admin' 
  }
}, { _id: false });

const rentACarBookingSchema = new mongoose.Schema({
  customer: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "Customer", 
    required: true 
  },

  vehicleType: {
    type: String,
    enum: ["Standard", "Executive", "Minibus", "Luxury"],
    required: true
  },
  pickupLocation: { 
    type: String, 
    required: true 
  },

  pickupCoords: { 
    lat: Number, 
    lng: Number 
  },
  
  returnLocation: { 
    type: String, 
    // required: true 
  },

  returnCoords: { 
    lat: Number, 
    lng: Number 
  },

  pickupDateTime: { 
    type: Date, 
    required: true 
  },
  returnDateTime: { 
    type: Date, 
    required: true 
  },

  payment: {
    method: { 
      type: String, 
      enum: ["Cash", "Card", "Online"], 
      required: true 
    },
    amount: { 
      type: Number, 
      required: true 
    },
    status: { 
      type: String, 
      enum: ["Pending", "Paid"], 
      default: "Pending" 
    }
  },

  assignedDriver: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "Driver" 
  },

  driverInfoSnapshot: {
    name: String,
    phone: String,
    vehicleMake: String,
    vehicleModel: String,
    plateNumber: String,
    picture: String,
  },

  otpCode: String,
  otpExpiresAt: Date,
  navigationLinkForDriver: String,
  trackingLinkForCustomer: String,

  // Route details
  distance: { 
    type: String, 
    default: null 
  },
  duration: { 
    type: String, 
    default: null 
  },

  note: String,
  status: {
    type: String,
    enum: ["pending", "estimated", "driver-assigned", "confirmed", "in-progress", "completed", "cancelled"],
    default: "pending"
  },
  reassignmentHistory: [reassignmentHistorySchema],

}, { timestamps: true });

export const RentACarBooking = mongoose.model("RentACarBooking", rentACarBookingSchema);
