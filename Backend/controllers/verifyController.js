import Customer from '../models/customer.js';
import Driver from '../models/driver.js';
import { generateAndSendOTP } from '../utils/generateAndSendOTP.js';

export async function sendPhoneOTP(req, res) {
  try {
    const { phoneNumber, role } = req.body;
    const Model = role === 'Driver' ? Driver : Customer;
    
    // If user is authenticated, use their ID; otherwise search by phone number
    let user;
    if (req.user && req.user._id) {
      user = await Model.findById(req.user._id);
    } else {
      user = await Model.findOne({ phoneNumber });
    }

    if (!user) return res.status(404).json({ error: 'User not found' });

    // Send OTP to the new phone number (from request body)
    await generateAndSendOTP(user, phoneNumber);
    res.status(200).json({ message: 'OTP sent to phone' });
  } catch (err) {
    console.error('Error sending phone OTP:', err);
    res.status(500).json({ error: 'Sending OTP failed' });
  }
}

export async function verifyPhoneOTP(req, res) {
  try {
    const { phoneNumber, role, phoneVerificationOTP } = req.body;
    const Model = role === 'Driver' ? Driver : Customer;
    
    // If user is authenticated, use their ID; otherwise search by phone number
    let user;
    if (req.user && req.user._id) {
      user = await Model.findById(req.user._id);
    } else {
      user = await Model.findOne({ phoneNumber });
    }

    if (!user) return res.status(404).json({ error: 'User not found' });

    const storedOTP = user.phoneVerificationOTP;
    const sentOTP = phoneVerificationOTP;

    if (
      storedOTP &&
      sentOTP &&
      storedOTP.toString() === sentOTP.toString() &&
      user.otpExpiry &&
      user.otpExpiry > Date.now()
    ) {
      user.isPhoneVerified = true;
      user.phoneVerificationOTP = undefined;
      user.otpExpiry = undefined;
      await user.save();
      return res.status(200).json({ message: 'Phone verified successfully' });
    } else {
      res.status(400).json({ error: 'Invalid or expired OTP' });
    }
  } catch (err) {
    console.error('Error verifying phone OTP:', err);
    res.status(500).json({ error: 'OTP verification failed' });
  }
}
