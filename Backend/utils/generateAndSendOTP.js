import generateotp from './generateOTP.js';
import sendSMS from './sendSMS.js';

export const generateAndSendOTP = async (user, phoneNumber) => {
  const otp = generateotp();
  user.phoneVerificationOTP = otp;
  user.otpExpiry = Date.now() + 5 * 60 * 1000;
  await user.save();
  
  // Use provided phone number or user's current phone
  const targetPhone = phoneNumber || user.phoneNumber;
  console.log(`Generated OTP for ${targetPhone}: ${otp}`);

  await sendSMS(targetPhone, `Your OTP is: ${otp}`);
};


export const verifyOTP = async (user, otp) => {
  if (!user.phoneVerificationOTP || !user.otpExpiry) {
    throw new Error('OTP not generated or expired');
  }

  if (Date.now() > user.otpExpiry) {
    throw new Error('OTP has expired');
  }

  if (user.phoneVerificationOTP !== otp) {
    throw new Error('Invalid OTP');
  }

  user.isPhoneVerified = true;
  user.phoneVerificationOTP = null;
  user.otpExpiry = null;
  await user.save();
};