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

const cityToCityBookingSchema = new mongoose.Schema({
  customer: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "Customer", 
    required: true 
  },

  originCity: { 
    type: String, 
    required: true 
  },
  
  originCoords: { 
    lat: Number, 
    lng: Number 
  },

  destinationCity: { 
    type: String, 
    required: true 
  },
  destinationCoords: { 
    lat: Number, 
    lng: Number 
  },

  departureDateTime: { 
    type: Date, 
    required: true 
  },
  returnDateTime: { 
    type: Date 
  },

  passengers: { 
    type: Number, 
    required: true 
  },

  vehicleType: {
    type: String,
    enum: ["Standard", "Executive", "Minibus", "Luxury"],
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

export const CityToCityBooking = mongoose.model("CityToCityBooking", cityToCityBookingSchema);
