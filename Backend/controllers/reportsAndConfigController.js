import Booking from "../models/airportBookings.js";
import { CityToCityBooking } from "../models/cityToCityBooking.js";
import { RentACarBooking } from "../models/rentACarBooking.js";
import { RecreationalTrip } from "../models/recreationalTrip.js";
import { FareConfig } from "../models/fareConfig.js";

const SERVICE_MODEL_MAP = [
  { key: "airport", model: Booking, dateField: "bookingDateTime" },
  { key: "city-to-city", model: CityToCityBooking, dateField: "departureDateTime" },
  { key: "rent-a-car", model: RentACarBooking, dateField: "pickupDateTime" },
  { key: "recreational-trip", model: RecreationalTrip, dateField: "startDateTime" },
];

const normalizeStatus = (status = "") => {
  const v = String(status).toLowerCase();
  if (v === "canceled") return "cancelled";
  if (v === "pending") return "pending";
  if (v === "completed") return "completed";
  return v;
};

const statusGroup = (status = "") => {
  const v = normalizeStatus(status);
  if (v === "completed") return "Completed";
  if (v === "cancelled") return "Canceled";
  return "Pending";
};

const getRideIncome = (ride) => {
  if (ride?.payment?.amount !== undefined && ride?.payment?.amount !== null) {
    return Number(ride.payment.amount) || 0;
  }
  if (ride?.finalFare !== undefined && ride?.finalFare !== null) {
    return Number(ride.finalFare) || 0;
  }
  if (ride?.paidAmount !== undefined && ride?.paidAmount !== null) {
    return Number(ride.paidAmount) || 0;
  }
  return 0;
};

export const getReportsAnalytics = async (req, res) => {
  try {
    const {
      startDate,
      endDate,
      driverId,
      serviceType,
      status,
    } = req.query;

    const desiredService = serviceType ? String(serviceType).toLowerCase() : "";
    const desiredStatus = status ? normalizeStatus(status) : "";
    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;

    const services = SERVICE_MODEL_MAP.filter((s) => !desiredService || s.key === desiredService);
    let rides = [];

    for (const service of services) {
      const query = {};
      if (driverId) query.assignedDriver = driverId;
      if (desiredStatus) query.status = desiredStatus;
      if (start || end) {
        query[service.dateField] = {};
        if (start) query[service.dateField].$gte = start;
        if (end) query[service.dateField].$lte = end;
      }
      const docs = await service.model.find(query).select("status payment finalFare paidAmount assignedDriver createdAt bookingDateTime departureDateTime pickupDateTime startDateTime").lean();
      rides = rides.concat(docs.map((d) => ({ ...d, serviceType: service.key })));
    }

    const metrics = {
      totalRides: rides.length,
      totalIncome: 0,
      statusCounts: { Pending: 0, Completed: 0, Canceled: 0 },
      peakHours: {},
      peakDays: {},
      cancellationByDay: {},
      cancellationByService: {},
    };

    rides.forEach((ride) => {
      const rideStatus = statusGroup(ride.status);
      metrics.statusCounts[rideStatus] += 1;

      const income = rideStatus === "Completed" ? getRideIncome(ride) : 0;
      metrics.totalIncome += income;

      const dt = new Date(
        ride.bookingDateTime ||
          ride.departureDateTime ||
          ride.pickupDateTime ||
          ride.startDateTime ||
          ride.createdAt
      );
      if (!Number.isNaN(dt.getTime())) {
        const h = String(dt.getHours()).padStart(2, "0");
        const d = dt.toLocaleDateString("en-US", { weekday: "long" });
        metrics.peakHours[h] = (metrics.peakHours[h] || 0) + 1;
        metrics.peakDays[d] = (metrics.peakDays[d] || 0) + 1;

        if (rideStatus === "Canceled") {
          const dateKey = dt.toISOString().slice(0, 10);
          metrics.cancellationByDay[dateKey] = (metrics.cancellationByDay[dateKey] || 0) + 1;
          metrics.cancellationByService[ride.serviceType] =
            (metrics.cancellationByService[ride.serviceType] || 0) + 1;
        }
      }
    });

    metrics.totalIncome = Number(metrics.totalIncome.toFixed(2));

    const peakBookingHours = Object.entries(metrics.peakHours)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([hour, count]) => ({ hour, count }));

    const peakBookingDays = Object.entries(metrics.peakDays)
      .sort((a, b) => b[1] - a[1])
      .map(([day, count]) => ({ day, count }));

    res.status(200).json({
      success: true,
      filters: {
        startDate: startDate || null,
        endDate: endDate || null,
        driverId: driverId || null,
        serviceType: serviceType || null,
        status: status || null,
      },
      metrics: {
        totalRides: metrics.totalRides,
        totalIncome: metrics.totalIncome,
        statusCounts: metrics.statusCounts,
        peakBookingHours,
        peakBookingDays,
        cancellationTrends: {
          totalCanceled: metrics.statusCounts.Canceled,
          byDay: Object.entries(metrics.cancellationByDay).map(([date, count]) => ({ date, count })),
          byService: Object.entries(metrics.cancellationByService).map(([service, count]) => ({ service, count })),
        },
      },
      rides: rides.map((ride) => ({
        id: ride._id,
        serviceType: ride.serviceType,
        status: statusGroup(ride.status),
        assignedDriver: ride.assignedDriver || null,
        amount: getRideIncome(ride),
        when:
          ride.bookingDateTime ||
          ride.departureDateTime ||
          ride.pickupDateTime ||
          ride.startDateTime ||
          ride.createdAt,
      })),
    });
  } catch (error) {
    console.error("getReportsAnalytics error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch analytics report" });
  }
};

export const getBookingConfiguration = async (req, res) => {
  try {
    let config = await FareConfig.findOne({ singleton: "FARE_CONFIG" });
    if (!config) {
      config = await FareConfig.create({});
    }
    res.status(200).json({ success: true, data: config });
  } catch (error) {
    console.error("getBookingConfiguration error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch booking configuration" });
  }
};

export const updateBookingConfiguration = async (req, res) => {
  try {
    const payload = req.body || {};
    const config = await FareConfig.findOneAndUpdate(
      { singleton: "FARE_CONFIG" },
      {},
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    if (payload.serviceAvailability) {
      config.serviceAvailability = {
        ...config.serviceAvailability.toObject?.(),
        ...payload.serviceAvailability,
      };
    }
    if (payload.fareFormulas) {
      config.fareFormulas = {
        ...config.fareFormulas.toObject?.(),
        ...payload.fareFormulas,
      };
    }
    if (Array.isArray(payload.airportFareZones)) {
      config.airportFareZones = payload.airportFareZones;
    }
    if (Array.isArray(payload.intercityRoutes)) {
      config.intercityRoutes = payload.intercityRoutes;
    }
    if (Array.isArray(payload.vehicleTypes)) {
      config.vehicleTypes = payload.vehicleTypes;
    }

    config.updatedBy = req.user?._id;
    await config.save();

    res.status(200).json({ success: true, message: "Booking configuration updated", data: config });
  } catch (error) {
    console.error("updateBookingConfiguration error:", error);
    res.status(500).json({ success: false, message: "Failed to update booking configuration" });
  }
};

export const getServiceAvailability = async (req, res) => {
  try {
    const config = await FareConfig.findOne({ singleton: "FARE_CONFIG" }).lean();
    const availability = config?.serviceAvailability || {
      airport: true,
      cityToCity: true,
      rentACar: true,
      recreationalTrip: true,
    };
    res.status(200).json({ success: true, data: availability });
  } catch (error) {
    console.error("getServiceAvailability error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch service availability" });
  }
};

export const getPublicIntercityRoutes = async (req, res) => {
  try {
    const config = await FareConfig.findOne({ singleton: "FARE_CONFIG" }).lean();
    const routes = (config?.intercityRoutes || []).map((route) => ({
      origin: route.origin,
      destination: route.destination,
      active: route.active !== false,
    }));
    res.status(200).json({ success: true, data: routes });
  } catch (error) {
    console.error("getPublicIntercityRoutes error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch intercity routes" });
  }
};
