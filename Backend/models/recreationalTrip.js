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

const tripBookingSchema = new mongoose.Schema({
  customer: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "Customer", 
    required: true 
  },

  seatsBooked: { 
    type: Number, 
    required: true, 
    default: 1 
  },
  paymentStatus: { 
    type: String, 
    enum: ["Pending", "Paid", "Refunded", "Cancelled"], 
    default: "Pending" 
  },
  paymentMethod: { 
    type: String, 
    enum: ["Card", "Online"], 
    required: true 
  },
  paidAmount: { 
    type: Number, 
    required: true 
  },
  paymentDate: { 
    type: Date 
  },
  paymentIntentId: { 
    type: String 
  },
}, { _id: false });

const recreationalTripSchema = new mongoose.Schema({
  admin: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "Admin", 
    required: true 
  },
  tripName: { 
    type: String, 
    required: true 
  },
  description: { 
    type: String 
  },
  startLocation: { 
    type: String, 
    required: true 
  },
  // Store coordinates for precise location (optional)
  startCoordinates: {
    lat: { type: Number },
    lng: { type: Number }
  },
  endLocation: { 
    type: String, 
    required: true 
  },
  endCoordinates: {
    lat: { type: Number },
    lng: { type: Number }
  },
  startDateTime: { 
    type: Date, 
    required: true 
  },
  endDateTime: { 
    type: Date 
  },
  pricePerSeat: { 
    type: Number, 
    required: true 
  },
  totalSeats: { 
    type: Number, 
    required: true 
  },
  bookedSeats: { 
    type: Number, 
    default: 0 
  },
  registeredUsers: [tripBookingSchema],
  assignedDriver: { type: mongoose.Schema.Types.ObjectId, ref: "Driver" },

  driverInfoSnapshot: {
    name: String,
    phone: String,
    vehicleMake: String,
    vehicleModel: String,
    plateNumber: String,
    picture: String,
  },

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

  status: {
    type: String,
    enum: ["upcoming", "ongoing", "completed", "cancelled"],
    default: "upcoming"
  },

  reassignmentHistory: [reassignmentHistorySchema],
  
  // ==========================================
  // 🆕 PRIVATE TRIP FIELDS
  // ==========================================
  
  /**
   * Flag indicating if this is a private/exclusive trip
   */
  isPrivate: {
    type: Boolean,
    default: false,
    index: true
  },
  
  /**
   * The customer who booked this private trip
   * Only populated when isPrivate = true
   */
  privateOwner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer'
  },
  
  /**
   * Reference to the template/original trip this private trip was created from
   * Only populated when isPrivate = true
   */
  templateTripId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RecreationalTrip'
  },
  
  /**
   * Admin who created the original template trip
   * For tracking purposes
   */
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  },
  
}, { timestamps: true });

// ==========================================
// INDEXES for better query performance
// ==========================================
recreationalTripSchema.index({ status: 1, isPrivate: 1 });
recreationalTripSchema.index({ privateOwner: 1 });
recreationalTripSchema.index({ templateTripId: 1 });
recreationalTripSchema.index({ startDateTime: 1 });

// ==========================================
// VIRTUALS
// ==========================================

/**
 * Virtual to calculate available seats
 */
recreationalTripSchema.virtual('availableSeats').get(function() {
  return this.totalSeats - this.bookedSeats;
});

// ==========================================
// INSTANCE METHODS
// ==========================================

/**
 * Check if a customer can book seats on this trip
 * @param {number} seatsRequested - Number of seats to book
 * @returns {boolean}
 */
recreationalTripSchema.methods.canBook = function(seatsRequested) {
  // Private trips cannot be booked by others
  if (this.isPrivate) {
    return false;
  }
  
  // Must be upcoming status
  if (this.status !== 'upcoming') {
    return false;
  }
  
  // Must have enough seats
  const availableSeats = this.totalSeats - this.bookedSeats;
  return availableSeats >= seatsRequested;
};

/**
 * Check if a trip is fully booked
 * @returns {boolean}
 */
recreationalTripSchema.methods.isFullyBooked = function() {
  return this.bookedSeats >= this.totalSeats;
};

/**
 * Get trip type string
 * @returns {string}
 */
recreationalTripSchema.methods.getTripType = function() {
  return this.isPrivate ? 'Private' : 'Shared';
};

// ==========================================
// STATIC METHODS
// ==========================================

/**
 * Get all template trips (non-private trips that can be used for private bookings)
 * @returns {Promise}
 */
recreationalTripSchema.statics.getTemplateTrips = function(filters = {}) {
  return this.find({ 
    isPrivate: false,
    ...filters 
  })
  .populate("admin", "name email")
  .sort({ startDateTime: 1 });
};

/**
 * Get private trips for a specific customer
 * @param {ObjectId} customerId
 * @returns {Promise}
 */
recreationalTripSchema.statics.getPrivateTripsByCustomer = function(customerId) {
  return this.find({ 
    privateOwner: customerId,
    isPrivate: true 
  })
  .populate("admin", "name email")
  .populate("assignedDriver", "name phone vehicleMake vehicleModel plateNumber")
  .sort({ startDateTime: -1 });
};

/**
 * Create a private trip from a template
 * @param {ObjectId} templateTripId
 * @param {ObjectId} customerId
 * @param {number} groupSize
 * @returns {Promise}
 */
recreationalTripSchema.statics.createPrivateFromTemplate = async function(templateTripId, customerId, groupSize) {
  const templateTrip = await this.findById(templateTripId);
  
  if (!templateTrip) {
    throw new Error('Template trip not found');
  }
  
  if (templateTrip.isPrivate) {
    throw new Error('Cannot create private trip from another private trip');
  }
  
  if (templateTrip.status !== 'upcoming') {
    throw new Error('Template trip must be in upcoming status');
  }
  
  // Create new private trip
  const privateTrip = new this({
    admin: templateTrip.admin,
    tripName: `${templateTrip.tripName} (Private)`,
    description: templateTrip.description,
    startLocation: templateTrip.startLocation,
    startCoordinates: templateTrip.startCoordinates,
    endLocation: templateTrip.endLocation,
    endCoordinates: templateTrip.endCoordinates,
    startDateTime: templateTrip.startDateTime,
    endDateTime: templateTrip.endDateTime,
    pricePerSeat: templateTrip.pricePerSeat,
    totalSeats: groupSize,
    bookedSeats: groupSize, // All seats are booked for private trip
    distance: templateTrip.distance,
    duration: templateTrip.duration,
    status: 'upcoming',
    
    // Private trip specific fields
    isPrivate: true,
    privateOwner: customerId,
    templateTripId: templateTripId,
    createdBy: templateTrip.admin,
  });
  
  return privateTrip;
};

/**
 * Get actually available seats (total - confirmed bookings only)
 * @returns {number}
 */
recreationalTripSchema.methods.getAvailableSeats = function() {
  // Only count confirmed (Paid) bookings
  const confirmedSeats = this.registeredUsers
    .filter(u => u.paymentStatus === 'Paid')
    .reduce((sum, u) => sum + (u.seatsBooked || 0), 0);
  
  return this.totalSeats - confirmedSeats;
};

/**
 * Check if a customer can book seats on this trip
 * @param {number} seatsRequested - Number of seats to book
 * @returns {boolean}
 */
recreationalTripSchema.methods.canBook = function(seatsRequested) {
  // Private trips cannot be booked by others
  if (this.isPrivate) {
    return false;
  }
  
  // Must be upcoming status
  if (this.status !== 'upcoming') {
    return false;
  }
  
  // Must have enough seats (considering only confirmed bookings)
  const availableSeats = this.getAvailableSeats();
  return availableSeats >= seatsRequested;
};

export const RecreationalTrip = mongoose.model("RecreationalTrip", recreationalTripSchema);