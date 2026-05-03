import Booking from "../models/airportBookings.js";
import { CityToCityBooking } from "../models/cityToCityBooking.js";
import { RentACarBooking } from "../models/rentACarBooking.js";
import { RecreationalTrip } from "../models/recreationalTrip.js";

/**
 * 🛰️ Admin fetches all active rides from all service types
 */
export const getActiveRides = async (req, res) => {
  try {
    const activeStatuses = ["driver-assigned", "enroute", "in-progress"];

    const [airport, cityToCity, rentACar, recreational] = await Promise.all([
      Booking.find({ status: { $in: activeStatuses } })
        .select("pickupLocation dropoffLocation driverLocation customer vehicleType status")
        .populate("assignedDriver", "fullName phoneNumber vehicle"),
      CityToCityBooking.find({ status: { $in: activeStatuses } })
        .select("pickupLocation dropoffLocation driverLocation customer vehicleType status")
        .populate("assignedDriver", "fullName phoneNumber vehicle"),
      RentACarBooking.find({ status: { $in: activeStatuses } })
        .select("pickupLocation dropoffLocation driverLocation customer vehicleType status")
        .populate("assignedDriver", "fullName phoneNumber vehicle"),
      RecreationalTrip.find({ status: { $in: activeStatuses } })
        .select("pickupLocation dropoffLocation driverLocation customer vehicleType status")
        .populate("assignedDriver", "fullName phoneNumber vehicle"),
    ]);

    const allRides = [
      ...airport.map((r) => ({ ...r._doc, serviceType: "airport" })),
      ...cityToCity.map((r) => ({ ...r._doc, serviceType: "cityToCity" })),
      ...rentACar.map((r) => ({ ...r._doc, serviceType: "rentACar" })),
      ...recreational.map((r) => ({ ...r._doc, serviceType: "recreational" })),
    ];

    res.json({ activeRides: allRides });
  } catch (err) {
    console.error("getActiveRides error:", err);
    res.status(500).json({ message: "Failed to fetch active rides" });
  }
};

/**
 * 🔍 Get booking details by ID (searches all service types)
 */
export const getBookingDetails = async (req, res) => {
  try {
    const { bookingId } = req.params;

    // Search in all booking types
    const [airport, cityToCity, rentACar, recreational] = await Promise.all([
      Booking.findById(bookingId)
        .populate("assignedDriver", "fullName phoneNumber vehicle picture rating")
        .populate("customer", "fullName phoneNumber email picture"),
      CityToCityBooking.findById(bookingId)
        .populate("assignedDriver", "fullName phoneNumber vehicle picture rating")
        .populate("customer", "fullName phoneNumber email picture"),
      RentACarBooking.findById(bookingId)
        .populate("assignedDriver", "fullName phoneNumber vehicle picture rating")
        .populate("customer", "fullName phoneNumber email picture"),
      RecreationalTrip.findById(bookingId)
        .populate("assignedDriver", "fullName phoneNumber vehicle picture rating")
        .populate("customer", "fullName phoneNumber email picture"),
    ]);

    const booking = airport || cityToCity || rentACar || recreational;
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    // Determine service type
    let serviceType = "airport";
    if (booking.constructor.collection.name === "citytocitybookings") serviceType = "cityToCity";
    if (booking.constructor.collection.name === "rentacarbookings") serviceType = "rentACar";
    if (booking.constructor.collection.name === "recreationaltrips") serviceType = "recreational";

    res.json({
      booking: {
        ...booking._doc,
        serviceType,
      },
    });
  } catch (err) {
    console.error("getBookingDetails error:", err);
    res.status(500).json({ message: "Failed to fetch booking details" });
  }
};
