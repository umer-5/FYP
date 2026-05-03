import Driver from '../models/driver.js'; // ⬅️ Change this
import sendSMS from '../utils/sendSMS.js';
import generateOTP from '../utils/generateOTP.js';

export async function generate2FA(req, res) {
  try {
    const driver = await Driver.findById(req.user.id);
    if (!driver) return res.status(404).json({ error: 'User not found' });

    if (!driver.phoneNumber) {
      return res.status(400).json({ error: 'Phone number not found for user' });
    }

    const otp = generateOTP();
    const expiresInMinutes = 10;
    const expirationTime = new Date(Date.now() + expiresInMinutes * 60000);

    driver.twoFactorToken = otp;
    driver.twoFactorExpires = expirationTime;
    await driver.save();

    await sendSMS({
      to: driver.phoneNumber,
      audience: "driver",
      category: "Security",
      message: `Your 2FA verification code is ${otp}. It will expire in 10 minutes.`,
      details: { action: "login verification" },
    });

    return res.status(200).json({ message: 'Verification code sent via SMS successfully' });
  } catch (err) {
    console.error('Error generating 2FA:', err.message);
    res.status(500).json({ error: err.message || 'Failed to generate 2FA code' });
  }
}

export async function verify2FA(req, res) {
  try {
    const { token } = req.body;
    const driver = await Driver.findById(req.user.id);

    if (
      !driver ||
      !driver.twoFactorToken ||
      !driver.twoFactorExpires ||
      Date.now() > new Date(driver.twoFactorExpires).getTime()
    ) {
      return res.status(400).json({ error: '2FA token expired or not found' });
    }

    if (driver.twoFactorToken !== token) {
      return res.status(400).json({ error: 'Invalid 2FA token' });
    }

    driver.twoFactorEnabled = true;
    driver.twoFactorToken = undefined;
    driver.twoFactorExpires = undefined;
    await driver.save();

    return res.status(200).json({ message: '2FA enabled successfully' });
  } catch (err) {
    console.error('Error verifying 2FA:', err);
    res.status(500).json({ error: '2FA verification failed' });
  }
}

export async function disable2FA(req, res) {
  try {
    const driver = await Driver.findById(req.user.id);
    if (!driver) return res.status(404).json({ error: 'User not found' });

    driver.twoFactorEnabled = false;
    driver.twoFactorToken = undefined;
    driver.twoFactorExpires = undefined;
    await driver.save();

    return res.status(200).json({ message: '2FA disabled successfully' });
  } catch (err) {
    console.error('Error disabling 2FA:', err);
    res.status(500).json({ error: 'Failed to disable 2FA' });
  }
}

export async function check2FAStatus(req, res) {
  try {
    const driver = await Driver.findById(req.user.id);
    if (!driver) return res.status(404).json({ error: 'User not found' });

    return res.status(200).json({ twoFactorEnabled: driver.twoFactorEnabled });
  } catch (err) {
    console.error('Error checking 2FA status:', err);
    res.status(500).json({ error: 'Failed to check 2FA status' });
  }
}
// Note: Ensure that the `sendSMS` and `generateOTP` utility functions are correctly implemented to handle SMS sending and OTP generation.
// Also, ensure that the `Driver` model has the necessary fields (`twoFactorToken`, `twoFactorExpires`, and `twoFactorEnabled`) defined in its schema.
// This code assumes that the `Driver` model is similar to the `Customer` model in terms of structure and functionality for 2FA.