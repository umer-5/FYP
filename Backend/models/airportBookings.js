import mongoose from 'mongoose';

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

const stopSchema = new mongoose.Schema({
  address: { type: String, required: true },
  note: { type: String }
}, { _id: false });

const bookingSchema = new mongoose.Schema({
  passengerName: { 
    type: String, 
    required: true 
  },

  passengerPhone: { 
    type: String, 
    required: true 
  },

  // Trip info
  tripType: { 
    type: String, 
    enum: ['one-way', 'two-way'], 
    required: true 
  },

  bookingDateTime: { 
    type: Date, 
    required: true 
  }, 
  pickupLocation: { 
    type: String, 
    required: true 
 },

  dropoffLocation: { 
    type: String, 
    required: true 
  },
  
  via: { 
    type: [String], 
    default: [] 
  },                  // array of stop addresses

  // Return trip (for two-way)
  returnDateTime: { 
    type: Date 
  },

  returnFrom: { 
    type: String 
  },

  returnTo: { 
    type: String 
  },

  customer: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Customer', 
    required: true 
  },

  // Vehicle & payment
  vehicleType: { 
    type: String, 
    enum: ['Standard', 'Executive', 'Minibus', 'Luxury'], 
    required: true 
  },
  payment: {
    method: { 
      type: String, 
      enum: ['Cash', 'Card', 'Online'], 
      required: true 
    },
    amount: { 
      type: Number, 
      required: true 
    },
    status: { 
      type: String, 
      enum: ['Pending', 'Paid'], 
      default: 'Pending' 
    }
  },

  // Misc
  noteForDriver: { 
    type: String, 
    default: '' 
  },
  ccEmails: { 
    type: [String], 
    default: [] 
  },

  // Assignment
  status: {
    type: String,
    enum: ['pending', 'estimated', 'confirmed', 'driver-assigned', 'in-progress', 'completed', 'cancelled'],
    default: 'pending'
  },
  assignedDriver: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', default: null },
  driverInfoSnapshot: {
    name: String,
    phone: String,
    vehicleMake: String,
    vehicleModel: String,
    plateNumber: String,
    picture: String,
  },

  pickupCoords: {
    lat: Number,
    lng: Number
  },
  dropoffCoords: {
    lat: Number,
    lng: Number
  },

  driverLocation: {
    lat: {
      type: Number,
      default: 31.5216000
    },
    lng: {
      type: Number,
      default: 74.4036000
    },
    lastUpdated: Date
  },

  routePolyline: String, // encoded polyline from Google Directions API
  
  // Static distance and duration (cached from initial calculation)
  distance: { 
    type: String, 
    default: null 
  },
  duration: { 
    type: String, 
    default: null 
  },
  
  otpCode: {
    type: String,
    default: null
  },
  
  otpExpiresAt: {
    type: Date,
    default: null
  },

  
  // Continuously updating ETA
  eta: {
    distanceText: String,
    durationText: String,
    distanceValue: Number, // meters
    durationValue: Number, // seconds
    lastUpdated: Date
  },

  reassignmentHistory: [reassignmentHistorySchema],

}, { timestamps: true });

bookingSchema.index({ customer: 1, bookingDateTime: -1 });
bookingSchema.index({ assignedDriver: 1, status: 1 });
bookingSchema.index({ status: 1, bookingDateTime: 1 });

export default mongoose.model('Booking', bookingSchema);
