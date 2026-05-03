// import Booking from "../models/airportBookings.js";
// import { getRouteAndETA } from "../utils/routeAndETA.js";

// export const updateDriverLocation = async (req, res) => {
//   try {
//     const { bookingId } = req.params;
//     const { lat, lng } = req.body;
//     const driverId = req.user._id;

//     if (!bookingId || !lat || !lng)
//       return res.status(400).json({ message: "Missing bookingId or coordinates" });

//     const booking = await Booking.findById(bookingId);
//     if (!booking) return res.status(404).json({ message: "Booking not found" });
//     if (!booking.assignedDriver?.equals(driverId))
//       return res.status(403).json({ message: "Not assigned to this booking" });

//     booking.driverLocation = { lat, lng, lastUpdated: new Date() };

//     // 🔄 Update ETA
//     if (booking.dropoffCoords?.lat && booking.dropoffCoords?.lng) {
//       const route = await getRouteAndETA({ lat, lng }, booking.dropoffCoords);
//       if (route) {
//         booking.eta = {
//           distanceText: route.distanceText,
//           durationText: route.durationText,
//           distanceValue: route.distanceValue,
//           durationValue: route.durationValue,
//           lastUpdated: new Date(),
//         };
//       }
//     }

//     await booking.save();

//     emitDriverLocation(booking._id, {
//       bookingId: booking._id,
//       driverId,
//       lat,
//       lng,
//       customerId: booking.customer,
//       eta: booking.eta,
//     });

//     res.json({ message: "Driver location & ETA updated" });
//   } catch (err) {
//     console.error("updateDriverLocation error:", err);
//     res.status(500).json({ message: "Failed to update driver location" });
//   }
// };
 




import mongoose from "mongoose";
import { getRouteAndETA } from "../utils/routeAndETA.js";
import {
  emitDriverLocation,
  emitBookingUpdate,
} from "../utils/socket.js";

import Booking from "../models/airportBookings.js";
import { CityToCityBooking } from "../models/cityToCityBooking.js";
import { RentACarBooking } from "../models/rentACarBooking.js";
import { RecreationalTrip } from "../models/recreationalTrip.js";

const bookingModels = {
  airport: Booking,
  cityToCity: CityToCityBooking,
  rentACar: RentACarBooking,
  recreational: RecreationalTrip,
};

/**
 * 🚗 Update driver's live location and ETA for any service type
 */
export const updateDriverLocation = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { lat, lng, serviceType } = req.body;
    const driverId = req.user._id;

    if (!bookingId || !lat || !lng || !serviceType)
      return res.status(400).json({ message: "Missing bookingId, coordinates, or serviceType" });

    const Model = bookingModels[serviceType];
    if (!Model) return res.status(400).json({ message: "Invalid service type" });

    if (!mongoose.Types.ObjectId.isValid(bookingId))
      return res.status(400).json({ message: "Invalid booking ID" });

    const booking = await Model.findById(bookingId);
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    if (!booking.assignedDriver?.equals(driverId))
      return res.status(403).json({ message: "Not assigned to this booking" });

    // 📍 Update location
    booking.driverLocation = { lat, lng, lastUpdated: new Date() };

    // 🧭 Update ETA if destination known
    const dropCoords = booking.destinationCoords || booking.dropoffCoords;
    if (dropCoords?.lat && dropCoords?.lng) {
      const route = await getRouteAndETA({ lat, lng }, dropCoords);
      if (route) {
        booking.eta = {
          distanceText: route.distanceText,
          durationText: route.durationText,
          distanceValue: route.distanceValue,
          durationValue: route.durationValue,
          lastUpdated: new Date(),
        };
      }
    }

    await booking.save();

    // 🌍 Emit real-time location update via socket
    emitDriverLocation(booking._id, {
      bookingId: booking._id,
      driverId,
      lat,
      lng,
      customerId: booking.customer,
      eta: booking.eta,
      serviceType,
    });

    emitBookingUpdate(booking);

    res.json({ message: "Driver location & ETA updated", booking });
  } catch (err) {
    console.error("updateDriverLocation error:", err);
    res.status(500).json({ message: "Failed to update driver location" });
  }
};
