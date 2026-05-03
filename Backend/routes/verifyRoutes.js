import { Router } from 'express';
import {
  sendPhoneOTP,
  verifyPhoneOTP,
} from '../controllers/verifyController.js';
import authenticate from '../middlewares/authenticate.js';

const router = Router();

// router.post('/phone/send', authenticate, sendPhoneOTP);
// router.post('/phone/verify', authenticate, verifyPhoneOTP);
router.post('/phone/send', sendPhoneOTP);
router.post('/phone/verify', verifyPhoneOTP);

export default router;