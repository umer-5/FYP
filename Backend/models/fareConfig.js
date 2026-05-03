
import mongoose from 'mongoose';

const fareConfigSchema = new mongoose.Schema({
  singleton: {
    type: String,
    default: 'FARE_CONFIG',
    unique: true
  },
  basePerKm: { 
    type: Number, 
    required: true, 
    default: 4 
  },

  // Explicit list of allowed vehicle types — frontend will use this list to display multipliers
  allowedVehicleTypes: {
    type: [String],
    default: ['Standard', 'Executive', 'Minibus', 'Luxury'],
  },

  // Store multipliers as a map keyed by vehicle type. Validator ensures only allowed types are present.
  vehicleMultipliers: {
    type: Map,
    of: Number,
    default: {
      Standard: 1,
      Executive: 1.6,
      Minibus: 2.0,
      Luxury: 2.5,
    },
    validate: {
      validator: function (v) {
        try {
          const keys = v instanceof Map ? Array.from(v.keys()) : Object.keys(v || {})
          if (!this.allowedVehicleTypes || !Array.isArray(this.allowedVehicleTypes)) return true
          return keys.every((k) => this.allowedVehicleTypes.includes(k))
        } catch (e) {
          return false
        }
      },
      message: 'vehicleMultipliers contains disallowed vehicle type',
    },
  },

  surgeMultiplier: { 
    type: Number, 
    default: 1 
  },
  serviceAvailability: {
    airport: { type: Boolean, default: true },
    cityToCity: { type: Boolean, default: true },
    rentACar: { type: Boolean, default: true },
    recreationalTrip: { type: Boolean, default: true },
  },
  fareFormulas: {
    airport: { type: String, default: "distance_km * basePerKm * vehicleMultiplier * surgeMultiplier" },
    cityToCity: { type: String, default: "distance_km * basePerKm * vehicleMultiplier * surgeMultiplier" },
    rentACar: { type: String, default: "hours * baseRatePerHour * vehicleMultiplier * surgeMultiplier" },
    recreationalTrip: { type: String, default: "pricePerSeat * seats" },
  },
  airportFareZones: {
    type: [{
      name: { type: String, required: true, trim: true },
      pickup: { type: String, required: true, trim: true },
      dropoff: { type: String, required: true, trim: true },
      fare: { type: Number, required: true, min: 0 },
      vehicleType: { type: String, default: "Any" },
      active: { type: Boolean, default: true },
    }],
    default: [],
  },
  intercityRoutes: {
    type: [{
      origin: { type: String, required: true, trim: true },
      destination: { type: String, required: true, trim: true },
      fareMode: { type: String, enum: ["fixed", "dynamic"], default: "dynamic" },
      fixedFare: { type: Number, min: 0, default: 0 },
      dynamicPerKm: { type: Number, min: 0, default: 0 },
      active: { type: Boolean, default: true },
    }],
    default: [],
  },
  vehicleTypes: {
    type: [{
      name: { type: String, required: true, trim: true },
      enabled: { type: Boolean, default: true },
    }],
    default: [
      { name: "Standard", enabled: true },
      { name: "Executive", enabled: true },
      { name: "Minibus", enabled: true },
      { name: "Luxury", enabled: true },
    ],
  },
  
  updatedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Admin' 
  }
}, { timestamps: true });

const rentACarFareConfigSchema = new mongoose.Schema(
  {
    singleton: {
      type: String,
      default: 'FARE_CONFIG_RENT_A_CAR',
      unique: true
    },
    baseRatePerHour: { 
      type: Number, 
      required: true, 
      default: 500 // PKR per hour
    },
    vehicleMultipliers: {
      Standard: { 
        type: Number, 
        default: 1 
      },
      Executive: { 
        type: Number, 
        default: 1.5 
      },
      Minibus: { 
        type: Number, 
        default: 2 
      },
      Luxury: { 
        type: Number, 
        default: 3 
      },
    },
    surgeMultiplier: { 
      type: Number, 
      default: 1 
    }, // for peak hours
    minimumFare: { 
      type: Number, 
      default: 1000 
    }, // minimum fare
  },
  { timestamps: true }
);

export const RentACarFareConfig = mongoose.model(
  "RentACarFareConfig",
  rentACarFareConfigSchema
);


export const FareConfig = mongoose.model('FareConfig', fareConfigSchema);