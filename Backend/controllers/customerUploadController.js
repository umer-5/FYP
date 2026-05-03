import Customer from '../models/customer.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../utils/cloudinary.js';

// Upload or replace customer's profile picture
export const uploadCustomerProfilePicture = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded.' });
    }

    // We expect authentication middleware to set req.user
    const userId = req.user?._id || req.user?.id;
    if (!userId) return res.status(401).json({ success: false, error: 'Unauthorized' });

    const customer = await Customer.findById(userId);
    if (!customer) return res.status(404).json({ success: false, error: 'Customer not found' });

    // If existing picture stored as cloudinary public_id or url, attempt delete (best-effort)
    if (customer.picture && typeof customer.picture === 'object' && customer.picture.public_id) {
      try { await deleteFromCloudinary(customer.picture.public_id); } catch (e) { /* ignore */ }
    } 

    const result = await uploadToCloudinary(req.file.buffer, 'customer-profiles');
    customer.picture = result.url;
    await customer.save();

    res.status(200).json({ success: true, message: 'Profile picture uploaded', url: result.url });
  } catch (err) {
    console.error('Customer profile picture upload error:', err);
    res.status(500).json({ success: false, error: 'Failed to upload profile picture' });
  }
};
