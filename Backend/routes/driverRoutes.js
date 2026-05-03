import express from 'express';
import { getDriverProfile, updateDriverProfile, suspendDriver, getDriverById, updatePhoneNumber, updateEmail, updatePassword, reinstateDriver, getMyAssignedVehicle } from '../controllers/driverController.js';
import { driverSignup, driverSignin } from '../controllers/authController.js'
import { getApprovedDrivers } from '../controllers/driverController.js';
import { requestPasswordReset, resetPassword } from '../controllers/forgetPasswordController.js';
import authenticate from '../middlewares/authenticate.js';
import authorizeDriver from '../middlewares/authorizeDriver.js';
import authorizeAdmin from '../middlewares/authorizeAdmin.js';

const router = express.Router();

router.post('/signup', driverSignup);
router.post('/signin', driverSignin);
router.post('/forgot-password/request', requestPasswordReset);
router.post('/forgot-password/reset', resetPassword);
router.get('/profile', authenticate, authorizeDriver, getDriverProfile);
router.get('/approved', authenticate, authorizeAdmin, getApprovedDrivers);
router.get('/my-vehicle', authenticate, authorizeDriver, getMyAssignedVehicle);
router.get('/:driverId', authenticate, authorizeAdmin, getDriverById);
router.put('/update-profile', authenticate, authorizeDriver, updateDriverProfile);
router.put('/update-phone', authenticate, authorizeDriver, updatePhoneNumber);
router.put('/update-email', authenticate, authorizeDriver, updateEmail);
router.put('/update-password', authenticate, authorizeDriver, updatePassword);
router.put('/suspend/:driverId', authenticate, authorizeAdmin, suspendDriver);
router.put('/reinstate/:driverId', authenticate, authorizeAdmin, reinstateDriver);


export default router;
