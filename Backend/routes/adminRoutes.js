import express from 'express';
import multer from 'multer';
import {
  getDriverDocuments,
  updateDriverDocument,
  deleteDriverDocument,
  reviewDriverProfilePicture,
  getPendingDriverApplications,
  approveDriverApplication,
  rejectDriverApplication
} from '../controllers/driverComplianceController.js';
import {
  adminLogin,
  requestUpdateContact,
  verifyUpdateContact,
  requestPasswordReset,
  verifyPasswordResetOTP,
  updatePasswordAfterReset,
  getAdminProfile,
  updateNotificationPreference,
  connectStripeAccount,
  markStripeAccountLinked,
  updateAdminProfile,
  getDashboardStats,
  getAllDrivers,
  getAllRides,
  getAvailableDriversForRide,
  getAllCustomers,
  getCustomerById
} from "../controllers/adminController.js";
import {
  getReportsAnalytics,
  getBookingConfiguration,
  updateBookingConfiguration,
  getServiceAvailability,
  getPublicIntercityRoutes,
} from "../controllers/reportsAndConfigController.js";
import authenticate from '../middlewares/authenticate.js';
import authorizeAdmin from '../middlewares/authorizeAdmin.js'

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// Step 1: Admin login (email or phone + password)
router.post("/login", adminLogin);

// Step 2: Request OTP for updating contact info (email/phone)
router.post("/contact-update/request", authenticate, authorizeAdmin, requestUpdateContact);

// Step 3: Verify OTP and confirm contact update
router.post("/contact-update/verify", authenticate, authorizeAdmin, verifyUpdateContact);

// Step 4: Request password reset OTP (uses stored preference or provided one)
router.post("/password-reset/request", requestPasswordReset);
router.post("/forgot-password/request", requestPasswordReset);

// Step 5: Verify OTP and reset password
router.post("/verify-password-reset-otp", verifyPasswordResetOTP);
router.post("/update-password-after-reset", updatePasswordAfterReset);
router.post("/forgot-password/verify-otp", verifyPasswordResetOTP);
router.post("/forgot-password/reset", updatePasswordAfterReset);


// Step 6: Get Admin Profile (protected)
router.get("/profile", authenticate, authorizeAdmin, getAdminProfile);

// Update Admin Profile (Name, Email, Phone, Notification Preference)
router.put("/profile/update", authenticate, authorizeAdmin, updateAdminProfile);

// Get Dashboard Statistics
router.get("/dashboard/stats", authenticate, authorizeAdmin, getDashboardStats);

// Get all drivers
router.get("/drivers", authenticate, authorizeAdmin, getAllDrivers);

// Get all rides/bookings
router.get("/rides", authenticate, authorizeAdmin, getAllRides);

router.get("/customers", authenticate, authorizeAdmin, getAllCustomers);

router.get('/customers/:id', authenticate, getCustomerById);

router.put(
  "/update-preference",
  authenticate,
  authorizeAdmin,
  updateNotificationPreference
);

// Stripe routes (protected)
router.post("/stripe/connect", authenticate, authorizeAdmin, connectStripeAccount);
router.get("/stripe/status", authenticate, authorizeAdmin, markStripeAccountLinked);
// router.post("/stripe/connect", connectStripeAccount);
// router.get("/stripe/status", markStripeAccountLinked);

// Static paths must be registered before `/:driverId/...` so names like "applications" are not captured as ids.
router.get('/applications/pending', authenticate, authorizeAdmin, getPendingDriverApplications);

// Admin can view a driver's documents
router.get('/:driverId/documents', authenticate, authorizeAdmin, getDriverDocuments);

// Admin: approve / reject profile photo (before `/:driverId/document/:docId` so paths stay unambiguous)
router.put(
  '/:driverId/profile-picture/review',
  authenticate,
  authorizeAdmin,
  reviewDriverProfilePicture
);

// Approve driver application
router.post('/applications/:driverId/approve', authenticate, authorizeAdmin, approveDriverApplication);

// Reject driver application
router.post('/applications/:driverId/reject', authenticate, authorizeAdmin, rejectDriverApplication);

// Admin can approve/reject or update a driver document
router.put('/:driverId/document/:docId', authenticate, authorizeAdmin, upload.single('document'), updateDriverDocument);

// Admin can delete a driver document
router.delete('/:driverId/document/:docId', authenticate, authorizeAdmin, deleteDriverDocument);

router.get(
  '/drivers/available/:serviceType/:rideId',
  authenticate,
  authorizeAdmin,
  getAvailableDriversForRide
);

router.get("/reports/analytics", authenticate, authorizeAdmin, getReportsAnalytics);
router.get("/booking-configuration", authenticate, authorizeAdmin, getBookingConfiguration);
router.put("/booking-configuration", authenticate, authorizeAdmin, updateBookingConfiguration);
router.get("/service-availability", getServiceAvailability);
router.get("/intercity-routes", getPublicIntercityRoutes);

export default router;
