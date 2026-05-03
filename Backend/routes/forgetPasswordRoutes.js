import express from 'express';
import { requestPasswordReset, resetPassword } from '../controllers/forgetPasswordController.js';

const router = express.Router();
// Route to request password reset
// This will generate a reset token and send it via SMS
router.post('/request-reset', requestPasswordReset);

// Route to reset password
// This will verify the token and update the password
router.post('/reset-password', resetPassword);

export default router;
