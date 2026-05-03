import mongoose from 'mongoose';
import Vehicle from '../models/vehicle.js';
import Driver from '../models/driver.js';
import { uploadToCloudinary } from '../utils/cloudinary.js';

// ===========================
// Admin: Register Vehicle
// ===========================
export const registerVehicle = async (req, res) => {
  try {
    const { make, model, year, licensePlate, color, type } = req.body;

    if (!make || !model || !year || !licensePlate || !color || !type) {
      return res.status(400).json({ message: 'All vehicle fields are required.' });
    }

    const newVehicle = await Vehicle.create({
      make,
      model,
      year,
      licensePlate,
      color,
      type,
      status: 'pending',
      documents: [],
    });

    res.status(201).json({ message: 'Vehicle registered successfully', vehicle: newVehicle });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ===========================
// Admin: Upload Vehicle Documents
// ===========================
export const uploadVehicleDocs = async (req, res) => {
  try {
    const { vehicleId } = req.params;
    const files = req.files;
    const types = req.body.types;
    const expiryDates = req.body.expiryDates;

    if (!files || !types || !expiryDates) {
      return res.status(400).json({ message: 'Missing required fields.' });
    }

    if (!mongoose.Types.ObjectId.isValid(vehicleId)) {
      return res.status(400).json({ message: 'Invalid vehicle ID.' });
    }

    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found.' });

    const uploadedDocs = await Promise.all(
      files.map(async (file, idx) => {
        const result = await uploadToCloudinary(file.buffer, 'vehicle-docs');
        return {
          type: types[idx],
          url: result.secure_url,
          public_id: result.public_id,
          expiryDate: expiryDates[idx] ? new Date(expiryDates[idx]) : null,
          isApproved: false,
        };
      })
    );

    vehicle.documents.push(...uploadedDocs);
    vehicle.status = 'pending';
    await vehicle.save();

    res.status(200).json({ message: 'Vehicle documents uploaded successfully.', vehicle });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ===========================
// Admin: Assign Vehicle to Driver (Only if verified & active)
// ===========================
export const assignVehicle = async (req, res) => {
  try {
    const { vehicleId, driverId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(vehicleId) || !mongoose.Types.ObjectId.isValid(driverId)) {
      return res.status(400).json({ message: 'Invalid vehicle or driver ID.' });
    }

    const [driver, vehicle] = await Promise.all([
      Driver.findById(driverId),
      Vehicle.findById(vehicleId),
    ]);

    if (!driver || !vehicle) {
      return res.status(404).json({ message: 'Driver or Vehicle not found.' });
    }

    // Accept drivers who either have isApproved=true or complianceStatus='approved'
    if (!(driver.isApproved || driver.complianceStatus === 'approved')) {
      return res.status(400).json({ message: 'Driver is not verified or approved yet.' });
    }

    if (driver.isSuspended || driver.isBlocked) {
      return res.status(400).json({ message: 'Driver is currently suspended or blocked.' });
    }

    if (vehicle.assignedDriver) {
      return res.status(400).json({ message: 'Vehicle is already assigned to another driver.' });
    }

    if (driver.vehicle) {
      return res.status(400).json({ message: 'Driver is already assigned to a different vehicle.' });
    }

    // Normalize approval flag if needed
    if (!driver.isApproved && driver.complianceStatus === 'approved') {
      driver.isApproved = true;
    }

    // Assign vehicle to driver
    vehicle.assignedDriver = driver._id;
    vehicle.status = 'approved';
    driver.vehicle = vehicle._id;
    driver.vehicleAssignedAt = new Date();

    await Promise.all([vehicle.save(), driver.save()]);

    // Return populated vehicle so frontend has assignedDriver object
    const updatedVehicle = await Vehicle.findById(vehicle._id).populate('assignedDriver', 'fullName email isApproved isSuspended isBlocked documents');

    res.status(200).json({ message: 'Vehicle successfully assigned to driver.', vehicle: updatedVehicle });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ===========================
// Admin: Unassign Vehicle (Manual or Auto-triggered)
// ===========================
export const unassignVehicle = async (req, res) => {
  try {
    const { vehicleId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(vehicleId)) {
      return res.status(400).json({ message: 'Invalid vehicle ID.' });
    }

    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found.' });

    if (!vehicle.assignedDriver) {
      return res.status(400).json({ message: 'Vehicle is not assigned to any driver.' });
    }

    const driver = await Driver.findById(vehicle.assignedDriver);
    if (driver) {
      driver.vehicle = null;
      driver.vehicleAssignedAt = null;
      await driver.save();
    }

    vehicle.assignedDriver = null;
    vehicle.status = 'pending';
    await vehicle.save();

    // Return populated vehicle for consistency on frontend
    const updatedVehicle = await Vehicle.findById(vehicle._id).populate('assignedDriver', 'fullName email isApproved isSuspended isBlocked documents');

    res.status(200).json({ message: 'Vehicle unassigned successfully.', vehicle: updatedVehicle });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ===========================
// Admin: Update Vehicle Status
// ===========================
export const updateVehicleStatus = async (req, res) => {
  try {
    const { vehicleId } = req.params;
    const { status } = req.body;

    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status provided.' });
    }

    if (!mongoose.Types.ObjectId.isValid(vehicleId)) {
      return res.status(400).json({ message: 'Invalid vehicle ID.' });
    }

    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found.' });

    vehicle.status = status;
    await vehicle.save();

    res.status(200).json({ message: 'Vehicle status updated.', vehicle });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ===========================
// Admin: Get All Vehicles
// ===========================
export const getAllVehicles = async (req, res) => {
  try {
    const vehicles = await Vehicle.find()
      .populate('assignedDriver', 'fullName email isApproved isSuspended isBlocked')
      .sort({ createdAt: -1 });
    res.status(200).json(vehicles);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ===========================
// Admin: Get Single Vehicle Details
// ===========================
export const getVehicleById = async (req, res) => {
  try {
    const { vehicleId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(vehicleId)) {
      return res.status(400).json({ message: 'Invalid vehicle ID.' });
    }

    const vehicle = await Vehicle.findById(vehicleId)
      .populate('assignedDriver', 'fullName email isApproved isSuspended isBlocked documents');

    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found.' });

    res.status(200).json(vehicle);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ===========================
// Admin: Get Rides for a Vehicle
// ===========================
export const getVehicleRides = async (req, res) => {
  try {
    const { vehicleId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(vehicleId)) {
      return res.status(400).json({ message: 'Invalid vehicle ID.' });
    }

    // Find drivers currently assigned to this vehicle
    const drivers = await Driver.find({ vehicle: vehicleId }).select('_id');
    const driverIds = drivers.map((d) => d._id);

    if (driverIds.length === 0) {
      // No drivers using this vehicle, return empty rides
      return res.status(200).json({ rides: [] });
    }

    // Import booking models lazily (to avoid circular import issues)
    const Booking = (await import('../models/airportBookings.js')).default;
    const { CityToCityBooking } = await import('../models/cityToCityBooking.js');
    const { RentACarBooking } = await import('../models/rentACarBooking.js');
    const { RecreationalTrip } = await import('../models/recreationalTrip.js');

    const [airportBookings, cityBookings, rentBookings, recTrips] = await Promise.all([
      Booking.find({ assignedDriver: { $in: driverIds } }).lean(),
      CityToCityBooking.find({ assignedDriver: { $in: driverIds } }).lean(),
      RentACarBooking.find({ assignedDriver: { $in: driverIds } }).lean(),
      RecreationalTrip.find({ assignedDriver: { $in: driverIds } }).lean(),
    ]);

    const normalizeAirport = (b) => ({
      id: b._id,
      serviceType: 'Airport',
      date: b.bookingDateTime || b.createdAt,
      status: b.status,
      customer: b.passengerName,
      route: `${b.pickupLocation} → ${b.dropoffLocation}`,
      amount: b.payment?.amount,
      plateNumber: b.driverInfoSnapshot?.plateNumber || '',
    });

    const normalizeCity = (b) => ({
      id: b._id,
      serviceType: 'CityToCity',
      date: b.departureDateTime || b.createdAt,
      status: b.status,
      customer: b.customer,
      route: `${b.originCity} → ${b.destinationCity}`,
      amount: b.payment?.amount,
      plateNumber: b.driverInfoSnapshot?.plateNumber || '',
    });

    const normalizeRent = (b) => ({
      id: b._id,
      serviceType: 'RentACar',
      date: b.pickupDateTime || b.createdAt,
      status: b.status,
      customer: b.customer,
      route: `${b.pickupLocation} → ${b.returnLocation}`,
      amount: b.payment?.amount,
      plateNumber: b.driverInfoSnapshot?.plateNumber || '',
    });

    const normalizeRec = (b) => ({
      id: b._id,
      serviceType: 'Recreational',
      date: b.startDateTime || b.createdAt,
      status: b.status,
      customer: null,
      route: b.tripName,
      amount: null,
      plateNumber: b.driverInfoSnapshot?.plateNumber || '',
    });

    const rides = [
      ...airportBookings.map(normalizeAirport),
      ...cityBookings.map(normalizeCity),
      ...rentBookings.map(normalizeRent),
      ...recTrips.map(normalizeRec),
    ].sort((a, b) => new Date(b.date) - new Date(a.date));

    res.status(200).json({ rides });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};