import express from 'express';
import { customerSignup, customerSignin } from '../controllers/authController.js'
import {
  getCustomerProfile,
  updateCustomerProfile,
  getBookingTemplates,
  createBookingTemplate,
  updateBookingTemplate,
  deleteBookingTemplate,
} from '../controllers/customerController.js';
import { uploadCustomerProfilePicture } from '../controllers/customerUploadController.js';
import multer from 'multer';
const upload = multer({ storage: multer.memoryStorage() });
import authenticate from '../middlewares/authenticate.js';

const router = express.Router();

router.post('/signup', customerSignup);
router.post('/signin', customerSignin);
router.get('/profile', authenticate, getCustomerProfile);
router.put('/update-profile', authenticate, updateCustomerProfile);
// Upload profile picture (authenticated)
router.post('/upload-avatar', authenticate, upload.single('avatar'), uploadCustomerProfilePicture);
router.get('/templates', authenticate, getBookingTemplates);
router.post('/templates', authenticate, createBookingTemplate);
router.put('/templates/:templateId', authenticate, updateBookingTemplate);
router.delete('/templates/:templateId', authenticate, deleteBookingTemplate);

export default router;