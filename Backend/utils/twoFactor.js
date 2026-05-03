import { randomBytes } from 'crypto';
import sendSMS from './sendSMS.js';

export const generateAndSend2FAToken = async (user) => {
  if (!user.phoneNumber || !user.isPhoneVerified) {
    throw new Error('A verified phone number is required for 2FA');
  }

  const token = randomBytes(3).toString('hex'); // Generates a 6-digit hex token
  user.twoFactorToken = token;
  user.twoFactorExpires = Date.now() + 10 * 60 * 1000; // Expires in 10 minutes
  await user.save();

  await sendSMS(user.phoneNumber, `Your 2FA code is ${token}`);

  return { method: 'SMS' };
};