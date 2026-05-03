import express from 'express';
import multer from 'multer';
import {
  registerVehicle,
  uploadVehicleDocs,
  assignVehicle,
  unassignVehicle,
  updateVehicleStatus,
  getAllVehicles,
  getVehicleById,
  getVehicleRides
} from '../controllers/vehicleController.js';
import authenticate from '../middlewares/authenticate.js';
import authorizeAdmin from '../middlewares/authorizeAdmin.js';

const router = express.Router();

// Multer in-memory storage for document uploads
const storage = multer.memoryStorage();
const upload = multer({ storage });

// ======================
// Admin Vehicle Routes
// ======================

// Get all vehicles
router.get('/', authenticate, authorizeAdmin, getAllVehicles);

// Get a single vehicle by ID
router.get('/:vehicleId', authenticate, authorizeAdmin, getVehicleById);

// Get rides related to a vehicle
router.get('/:vehicleId/rides', authenticate, authorizeAdmin, getVehicleRides);

// Register a new vehicle
router.post('/register', authenticate, authorizeAdmin, registerVehicle);

// Upload documents for a vehicle
router.post(
  '/upload-docs/:vehicleId',
  authenticate,
  authorizeAdmin,
  upload.array('documents'),
  uploadVehicleDocs
);

// Assign vehicle to an approved driver
router.post(
  '/assign/:vehicleId/:driverId',
  authenticate,
  authorizeAdmin,
  assignVehicle
);

// Unassign vehicle from a driver
router.post(
  '/unassign/:vehicleId',
  authenticate,
  authorizeAdmin,
  unassignVehicle
);

// Update vehicle status
router.patch(
  '/status/:vehicleId',
  authenticate,
  authorizeAdmin,
  updateVehicleStatus
);

export default router;