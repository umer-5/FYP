import mongoose from "mongoose";

const issueSchema = new mongoose.Schema(
  {
    issueType: {
      type: String,
      enum: ["support", "safety", "vehicle"],
      required: true,
    },
    reporterType: {
      type: String,
      enum: ["Driver", "Customer"],
      required: true,
    },
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "reporterType",
      required: true,
    },
    serviceType: {
      type: String,
      // enum: ["rent-a-car", "trip", "city-to-city", "airport-transfer", "vehicle"],
      enum: [
        "RentACarBooking",
        "RecreationalTrip",
        "CityToCityBooking",
        "Booking",
        "Vehicle",
        "vehicle"
      ],
      required: true,
    },
    rideId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "serviceTypeRef",
      required: function () {
        // rideId is required for service-related issues, not vehicle issues
        return this.serviceType !== "Vehicle" && this.serviceType !== "vehicle";
      },
    },
    serviceTypeRef: {
      type: String,
      required: function () {
        return this.serviceType !== "Vehicle" && this.serviceType !== "vehicle";
      },
      enum: [
        "RentACarBooking",
        "RecreationalTrip",
        "CityToCityBooking",
        "Booking",
        "Vehicle"
      ],
    },
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      required: function () {
        // return this.serviceType === "Vehicle" && this.serviceType === "vehicle";
        return this.serviceType === "Vehicle" || this.serviceType === "vehicle";
      },
    },
    subject: {
      type: String,
      trim: true,
    },
    incidentType: {
      type: String,
      enum: [
        "harassment",
        "theft",
        "accident",
        "unsafe-driving",
        "other",
        null,
      ],
      default: null,
    },
    description: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["open", "in-progress", "resolved", "closed"],
      default: "open",
    },
    adminResponse: {
      type: String,
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// 🔄 Pre-save middleware to auto-update `updatedAt`
issueSchema.pre("save", function (next) {
  this.updatedAt = new Date();
  next();
});

export default mongoose.model("Issue", issueSchema);
