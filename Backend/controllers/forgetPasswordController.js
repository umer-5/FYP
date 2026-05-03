import Customer from '../models/customer.js';
import Driver from '../models/driver.js';
import { randomBytes } from 'crypto';
import bcrypt from 'bcryptjs';
import sendSMS from '../utils/sendSMS.js';

/**
 * Step 1: Request password reset via phone number
 * - Generates a reset token
 * - Stores it in the DB with expiry
 * - Sends it via SMS
 */
export async function requestPasswordReset(req, res) {
  try {
    const { phoneNumber, role } = req.body;
    const normalizedRole = typeof role === "string" ? role.toLowerCase() : null;

    let user = null;
    if (normalizedRole === "driver") {
      user = await Driver.findOne({ phoneNumber });
    } else if (normalizedRole === "customer") {
      user = await Customer.findOne({ phoneNumber });
    } else {
      user = await Customer.findOne({ phoneNumber });
      if (!user) user = await Driver.findOne({ phoneNumber });
    }

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Generate short reset token (8 hex chars)
    const token = randomBytes(4).toString('hex'); // Example: "1a2b3c4d"
    user.resetToken = token;
    user.resetTokenExpiry = Date.now() + 10 * 60 * 1000; // 10 mins
    await user.save();

    await sendSMS({
      to: user.phoneNumber,
      audience: "user",
      category: "Security",
      message: `Your password reset code is ${token}. It will expire in 10 minutes.`,
      details: { action: "password reset" },
    });

    res.json({ message: 'Password reset code sent via SMS' });
  } catch (err) {
    console.error('Error requesting password reset:', err);
    res.status(500).json({ error: 'Failed to process password reset' });
  }
}

/**
 * Step 2: Reset password using phone number, token, and new password
 * - Validates token and expiry
 * - Updates the password
 */
export async function resetPassword(req, res) {
  try {
    const { phoneNumber, token, newPassword, role } = req.body;
    const normalizedRole = typeof role === "string" ? role.toLowerCase() : null;

    let user = null;
    if (normalizedRole === "driver") {
      user = await Driver.findOne({
        phoneNumber,
        resetToken: token,
        resetTokenExpiry: { $gt: Date.now() },
      });
    } else if (normalizedRole === "customer") {
      user = await Customer.findOne({
        phoneNumber,
        resetToken: token,
        resetTokenExpiry: { $gt: Date.now() },
      });
    } else {
      user = await Customer.findOne({
        phoneNumber,
        resetToken: token,
        resetTokenExpiry: { $gt: Date.now() },
      });
      if (!user) {
        user = await Driver.findOne({
          phoneNumber,
          resetToken: token,
          resetTokenExpiry: { $gt: Date.now() },
        });
      }
    }

    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired reset code' });
    }

    // Update password
    user.password = await bcrypt.hash(newPassword, 10);
    user.resetToken = undefined;
    user.resetTokenExpiry = undefined;
    await user.save();

    res.json({ message: 'Password reset successful' });
  } catch (err) {
    console.error('Error resetting password:', err);
    res.status(500).json({ error: 'Failed to reset password' });
  }
}