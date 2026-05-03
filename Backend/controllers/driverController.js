import mongoose from 'mongoose';
import Driver from '../models/driver.js';
import { handleDriverStatusChange } from '../utils/driverStatus.js';
import sendSMS from '../utils/sendSMS.js';
import bcrypt from 'bcrypt';

export const getDriverProfile = async (req, res) => {
  try {
    const driver = await Driver.findById(req.user._id);
    res.status(200).json(driver);
  } catch (err) {
    console.error('Fetch driver error:', err);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

export const getDriverById = async (req, res) => {
  try {
    const { driverId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(driverId)) {
      return res.status(400).json({ message: 'Invalid driver ID.' });
    }

    const driver = await Driver.findById(driverId).populate('vehicle', 'make model year licensePlate color type status');
    if (!driver) return res.status(404).json({ message: 'Driver not found.' });

    res.status(200).json(driver);
  } catch (err) {
    console.error('Get driver error:', err);
    res.status(500).json({ error: 'Failed to fetch driver' });
  }
};

export const updateDriverProfile = async (req, res) => {
  try {
    const updated = await Driver.findByIdAndUpdate(
      req.user._id,
      req.body,
      { new: true }
    );
    res.status(200).json(updated);
  } catch (err) {
    console.error('Update driver error:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
};

export const updatePhoneNumber = async (req, res) => {
  try {
    const { newPhoneNumber } = req.body;
    const driverId = req.user._id;

    if (!newPhoneNumber) {
      return res.status(400).json({ error: 'Phone number is required' });
    }

    // Check if phone number is already in use
    const existingDriver = await Driver.findOne({ 
      phoneNumber: newPhoneNumber,
      _id: { $ne: driverId }
    });

    if (existingDriver) {
      return res.status(400).json({ error: 'Phone number already in use' });
    }

    // Update phone number
    const driver = await Driver.findByIdAndUpdate(
      driverId,
      { phoneNumber: newPhoneNumber },
      { new: true }
    );

    res.status(200).json({ 
      success: true,
      message: 'Phone number updated successfully',
      driver 
    });
  } catch (err) {
    console.error('Update phone number error:', err);
    res.status(500).json({ error: 'Failed to update phone number' });
  }
};

export const getApprovedDrivers = async (req, res) => {
  try {
    // Include drivers that are either explicitly approved or have complianceStatus 'approved'
    // Exclude suspended/blocked drivers and drivers already assigned to a vehicle
    const drivers = await Driver.find({
      $or: [{ isApproved: true }, { complianceStatus: 'approved' }],
      isSuspended: { $ne: true },
      isBlocked: { $ne: true },
      vehicle: null,
    }).select('_id fullName email phoneNumber vehicle');

    res.status(200).json({ drivers });
  } catch (err) {
    console.error('Fetch approved drivers error:', err);
    res.status(500).json({ error: 'Failed to fetch drivers' });
  }
};

export const updateEmail = async (req, res) => {
  try {
    const { newEmail } = req.body;
    const driverId = req.user._id;

    if (!newEmail) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Check if email is already in use
    const existingDriver = await Driver.findOne({ 
      email: newEmail,
      _id: { $ne: driverId }
    });

    if (existingDriver) {
      return res.status(400).json({ error: 'Email already in use' });
    }

    // Update email
    const driver = await Driver.findByIdAndUpdate(
      driverId,
      { email: newEmail },
      { new: true }
    );

    res.status(200).json({ 
      success: true,
      message: 'Email updated successfully',
      driver 
    });
  } catch (err) {
    console.error('Update email error:', err);
    res.status(500).json({ error: 'Failed to update email' });
  }
};

export const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const driverId = req.user._id;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const driver = await Driver.findById(driverId);
    if (!driver) {
      return res.status(404).json({ error: 'Driver not found' });
    }

    // Verify current password
    const isPasswordValid = await bcrypt.compare(currentPassword, driver.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    const updatedDriver = await Driver.findByIdAndUpdate(
      driverId,
      { password: hashedPassword },
      { new: true }
    );

    res.status(200).json({ 
      success: true,
      message: 'Password updated successfully',
      driver: updatedDriver 
    });
  } catch (err) {
    console.error('Update password error:', err);
    res.status(500).json({ error: 'Failed to update password' });
  }
};

export const suspendDriver = async (req, res) => {
  const { driverId } = req.params;
  const { reason } = req.body || {};
  const trimmedReason = typeof reason === 'string' ? reason.trim() : '';
  if (!trimmedReason) {
    return res.status(400).json({ success: false, message: 'Suspension reason is required.' });
  }

  const driver = await Driver.findById(driverId);
  if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });
  
  if (driver.isSuspended) {
  return res.status(400).json({ success: false, message: 'Driver is already suspended.' });
  }
  
  driver.isSuspended = true;
  driver.suspensionReason = trimmedReason;
  await driver.save();

  await handleDriverStatusChange(driverId);

  if (driver.phoneNumber) {
    const reasonSnippet =
      trimmedReason.length > 200 ? `${trimmedReason.slice(0, 197)}...` : trimmedReason;
    sendSMS({
      to: driver.phoneNumber,
      audience: "driver",
      category: "Account Update",
      message: "Your driver account has been suspended. If this seems incorrect, please contact support.",
      details: { reason: reasonSnippet, status: "suspended" },
      reference: driver._id,
    }).catch((err) => console.error('Failed to send suspension SMS to driver:', err.message));
  }

  res.status(200).json({ success: true, message: 'Driver suspended and vehicle unassigned.' });
};

export const reinstateDriver = async (req, res) => {
  try {
    const { driverId } = req.params;
    
    const driver = await Driver.findById(driverId);
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found' });
    }
    
    if (!driver.isSuspended) {
      return res.status(400).json({ success: false, message: 'Driver is not suspended.' });
    }
    
    driver.isSuspended = false;
    driver.suspensionReason = null;
    driver.complianceStatus = driver.isApproved ? 'approved' : 'pending';
    await driver.save();

    if (driver.phoneNumber) {
      sendSMS({
        to: driver.phoneNumber,
        audience: "driver",
        category: "Account Update",
        message: "Your driver account has been reinstated. You can log in again and accept assignments.",
        details: { status: "active" },
        reference: driver._id,
      }).catch((err) => console.error('Failed to send reinstatement SMS to driver:', err.message));
    }

    res.status(200).json({ 
      success: true, 
      message: 'Driver reinstated successfully.',
      driver 
    });
  } catch (err) {
    console.error('Reinstate driver error:', err);
    res.status(500).json({ error: 'Failed to reinstate driver' });
  }
};

// ===========================
// Driver: Get My Assigned Vehicle
// ===========================
export const getMyAssignedVehicle = async (req, res) => {
  try {
    const driverId = req.user._id;

    const driver = await Driver.findById(driverId)
      .populate({
        path: 'vehicle',
        populate: {
          path: 'assignedDriver',
          select: 'fullName email phoneNumber isApproved isSuspended',
        },
      });

    if (!driver) {
      return res.status(404).json({ message: 'Driver not found.' });
    }

    if (!driver.vehicle) {
      return res.status(404).json({ message: 'No vehicle assigned to this driver.' });
    }

    res.status(200).json({
      success: true,
      vehicle: driver.vehicle,
    });
  } catch (err) {
    console.error('Get assigned vehicle error:', err);
    res.status(500).json({ error: 'Failed to fetch assigned vehicle' });
  }
};
