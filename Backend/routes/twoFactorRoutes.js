import express from 'express';
import {
  generate2FA,
  verify2FA,
  disable2FA,
  check2FAStatus
} from '../controllers/twoFactorController.js';
import authorizeDriver from '../middlewares/authorizeDriver.js';

const router = express.Router();

// @route   POST /api/2fa/generate
// @desc    Generate and send 2FA code to user's phone
router.post('/generate', authorizeDriver, generate2FA);

// @route   POST /api/2fa/verify
// @desc    Verify the entered 2FA token
router.post('/verify', authorizeDriver, verify2FA);

// @route   POST /api/2fa/disable
// @desc    Disable 2FA for the user
router.post('/disable', authorizeDriver, disable2FA);

// @route   GET /api/2fa/status
// @desc    Check if 2FA is enabled
router.get('/status', authorizeDriver, check2FAStatus);

export default router;