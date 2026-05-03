import { FareConfig, RentACarFareConfig } from "../models/fareConfig.js";

/* =========================================================
   RIDE FARE CONFIG
========================================================= */
export const getRideFareConfig = async (req, res) => {
  try {
    const config = await FareConfig.findOne({ singleton: "FARE_CONFIG" });
    if (!config) return res.status(404).json({ error: "Ride fare config not found" });
    res.json(config);
  } catch (err) {
    console.error("getRideFareConfig", err);
    res.status(500).json({ error: "Failed to fetch ride fare config" });
  }
};

export const setRideFareConfig = async (req, res) => {
  try {
    const { basePerKm, vehicleMultipliers, surgeMultiplier } = req.body;

    if (basePerKm !== undefined && (typeof basePerKm !== "number" || basePerKm <= 0)) {
      return res.status(400).json({ error: "basePerKm must be a positive number" });
    }

    const filterVehicleMultipliers = (incoming, allowed) => {
      const out = {};
      if (!incoming || typeof incoming !== "object") return out;
      for (const key of Object.keys(incoming)) {
        if (allowed.includes(key)) {
          const val = Number(incoming[key]);
          if (!Number.isNaN(val)) out[key] = val;
        }
      }
      return out;
    };

    const config = await FareConfig.findOneAndUpdate(
      { singleton: "FARE_CONFIG" },
      {},
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    if (basePerKm !== undefined) config.basePerKm = basePerKm;

    if (vehicleMultipliers) {
      const allowed = config.allowedVehicleTypes || [];
      const filtered = filterVehicleMultipliers(vehicleMultipliers, allowed);
      const existing = Object.fromEntries(config.vehicleMultipliers || []);
      config.vehicleMultipliers = { ...existing, ...filtered };
    }

    if (typeof surgeMultiplier === "number") {
      config.surgeMultiplier = surgeMultiplier;
    }

    config.updatedBy = req.user?._id;
    await config.save();

    res.json({ message: "Ride fare config updated", config });
  } catch (err) {
    console.error("setRideFareConfig", err);
    res.status(500).json({ error: "Failed to update ride fare config" });
  }
};

/* =========================================================
   RENT A CAR FARE CONFIG
========================================================= */
export const getRentFareConfig = async (req, res) => {
  try {
    const config = await RentACarFareConfig.findOne({
      singleton: "FARE_CONFIG_RENT_A_CAR",
    });
    if (!config) return res.status(404).json({ error: "Rent fare config not found" });
    res.json(config);
  } catch (err) {
    console.error("getRentFareConfig", err);
    res.status(500).json({ error: "Failed to fetch rent fare config" });
  }
};

export const setRentFareConfig = async (req, res) => {
  try {
    const {
      baseRatePerHour,
      vehicleMultipliers,
      surgeMultiplier,
      minimumFare,
    } = req.body;

    const config = await RentACarFareConfig.findOneAndUpdate(
      { singleton: "FARE_CONFIG_RENT_A_CAR" },
      {},
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    if (typeof baseRatePerHour === "number" && baseRatePerHour > 0) {
      config.baseRatePerHour = baseRatePerHour;
    }

    if (vehicleMultipliers && typeof vehicleMultipliers === "object") {
      config.vehicleMultipliers = {
        ...config.vehicleMultipliers,
        ...vehicleMultipliers,
      };
    }

    if (typeof surgeMultiplier === "number") {
      config.surgeMultiplier = surgeMultiplier;
    }

    if (typeof minimumFare === "number" && minimumFare >= 0) {
      config.minimumFare = minimumFare;
    }

    await config.save();

    res.json({ message: "Rent-a-car fare config updated", config });
  } catch (err) {
    console.error("setRentFareConfig", err);
    res.status(500).json({ error: "Failed to update rent fare config" });
  }
};
