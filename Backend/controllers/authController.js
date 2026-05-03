import bcrypt from 'bcryptjs';
import { createJWT } from '../utils/createJWT.js';
import { generateAvatar } from '../utils/generateAvatar.js';
import { generateAndSendOTP } from '../utils/generateAndSendOTP.js';
import { formatUser } from '../utils/formatUser.js';
import Customer from '../models/customer.js';
import Driver from '../models/driver.js';
import { generateAndSend2FAToken } from '../utils/twoFactor.js';

// Customer Signup (no password required)
export async function customerSignup(req, res) {
  try {
    const { fullName, phoneNumber, role = 'Customer' } = req.body;

    if (role !== 'Customer') {
      return res.status(400).json({ error: 'Invalid role for customer signup' });
    }

    // Prevent signup if phoneNumber already registered as Driver
    const driverExists = await Driver.findOne({ phoneNumber });
    if (driverExists) {
      return res.status(400).json({ error: 'Phone number already registered as a driver' });
    }

    const existingUser = await Customer.findOne({ phoneNumber });
    if (existingUser) {
      return res.status(400).json({ error: 'Phone number already in use as a customer' });
    }

    const avatarUrl = generateAvatar(fullName);

    const newUser = new Customer({
      fullName,
      phoneNumber,
      picture: avatarUrl,
      role
    });

    await newUser.save();
    await generateAndSendOTP(newUser);

    const jwtToken = createJWT(newUser, role);
    res.status(201).json({
      message: 'Customer signup successful. OTP sent to phone number. Please verify.',
      token: jwtToken,
      user: formatUser(newUser, role)
    });
  } catch (err) {
    console.error('Customer signup error:', err);
    res.status(500).json({ error: 'Customer signup failed' });
  }
}

// Driver Signup (password required, no profile picture)
export async function driverSignup(req, res) {
  try {
    const { fullName, phoneNumber, password, role = 'Driver' } = req.body;

    if (role !== 'Driver') {
      return res.status(400).json({ error: 'Invalid role for driver signup' });
    }

    // Prevent signup if phoneNumber already registered as Customer
    const customerExists = await Customer.findOne({ phoneNumber });
    if (customerExists) {
      return res.status(400).json({ error: 'Phone number already registered as a customer' });
    }

    const existingUser = await Driver.findOne({ phoneNumber });
    if (existingUser) {
      return res.status(400).json({ error: 'Phone number already in use as a driver' });
    }

    if (!password) {
      return res.status(400).json({ error: 'Password is required for driver signup' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new Driver({
      fullName,
      phoneNumber,
      password: hashedPassword,
      // no picture field for driver signup
    });

    await newUser.save();
    await generateAndSendOTP(newUser);

    const jwtToken = createJWT(newUser, role);
    res.status(201).json({
      message: 'Driver signup successful. OTP sent to phone number. Please verify.',
      token: jwtToken,
      user: formatUser(newUser, role)
    });
  } catch (err) {
    console.error('Driver signup error:', err);
    res.status(500).json({ error: 'Driver signup failed' });
  }
}

// Customer Signin (no password required)
export async function customerSignin(req, res) {
  try {
    const { phoneNumber, role = 'Customer' } = req.body;

    if (role !== 'Customer') {
      return res.status(400).json({ error: 'Invalid role for customer signin' });
    }

    const user = await Customer.findOne({ phoneNumber });
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    if (!user.isPhoneVerified) {
      return res.status(403).json({ error: 'Phone number not verified' });
    }

    if (user.twoFactorEnabled) {
      const { method } = await generateAndSend2FAToken(user);
      return res.status(206).json({ message: `2FA code sent on the authorized phone number`, requires2FA: true });
    }

    const jwtToken = createJWT(user, role);
    res.status(200).json({ message: 'Customer sign-in successful', token: jwtToken, user: formatUser(user, role) });
  } catch (err) {
    console.error('Customer signin error:', err);
    res.status(500).json({ error: 'Customer signin failed' });
  }
}

// Driver Signin (password required)
export async function driverSignin(req, res) {
  try {
    const { phoneNumber, password, role = 'Driver' } = req.body;

    if (role !== 'Driver') {
      return res.status(400).json({ error: 'Invalid role for driver signin' });
    }

    const user = await Driver.findOne({ phoneNumber });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    if (!user.isPhoneVerified) {
      return res.status(403).json({ error: 'Phone number not verified' });
    }

    if (user.twoFactorEnabled) {
      const { method } = await generateAndSend2FAToken(user);
      return res.status(206).json({ message: `2FA code sent on the authorized phone number`, requires2FA: true });
    }

    const jwtToken = createJWT(user, role);
    res.status(200).json({ message: 'Driver sign-in successful', token: jwtToken, user: formatUser(user, role) });
  } catch (err) {
    console.error('Driver signin error:', err);
    res.status(500).json({ error: 'Driver signin failed' });
  }
}
