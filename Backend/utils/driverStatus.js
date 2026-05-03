import Driver from "../models/driver.js";
import Vehicle from "../models/vehicle.js";

export const handleDriverStatusChange = async (driverId) => {
  const driver = await Driver.findById(driverId);
  if (!driver) return;

  if (driver.isSuspended || driver.isBlocked) {
    const vehicle = await Vehicle.findOne({ assignedDriver: driverId });
    if (vehicle) {
      vehicle.assignedDriver = null;
      vehicle.status = 'pending';
      await vehicle.save();

      driver.vehicle = null;
      driver.vehicleAssignedAt = null;
      await driver.save();
    }
  }
};