import express from 'express';
import multer from 'multer';
import {
  uploadDriverDocs,
  getDriverDocuments,
  updateDriverDocument,
  deleteDriverDocument,
  uploadProfilePicture
} from '../controllers/driverComplianceController.js';
import authenticate from '../middlewares/authenticate.js';
import authorizeDriver from '../middlewares/authorizeDriver.js';
import authorizeAdmin from '../middlewares/authorizeAdmin.js'; // ✅ Added

const router = express.Router();
const storage = multer.memoryStorage();
const upload = multer({ storage });

// Driver uploads all required compliance documents
router.post(
  '/upload',
  authenticate,
  authorizeDriver,
  upload.fields([
    { name: 'license', maxCount: 1 },
    { name: 'insurance', maxCount: 1 },
    { name: 'id_card', maxCount: 1 },
    { name: 'registration', maxCount: 1 }
  ]),
  uploadDriverDocs
);

// Driver uploads/updates profile picture
router.post(
  '/profile-picture',
  authenticate,
  authorizeDriver,
  upload.single('profilePicture'),
  uploadProfilePicture
);

// View driver documents (Driver or Admin can access)
router.get('/:driverId/documents', authenticate, getDriverDocuments);

// Update a specific driver document (Admin only)
router.put(
  '/:driverId/documents/:docId',
  authenticate,
  authorizeAdmin,
  upload.single('document'),
  updateDriverDocument
);

// Delete a specific driver document (Admin only)
router.delete(
  '/:driverId/documents/:docId',
  authenticate,
  authorizeAdmin,
  deleteDriverDocument
);

export default router;
