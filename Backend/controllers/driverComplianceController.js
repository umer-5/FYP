import mongoose from 'mongoose';
import Driver from '../models/driver.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../utils/cloudinary.js';

const REQUIRED_DOC_TYPES = ['license', 'insurance', 'id_card'];

export const uploadDriverDocs = async (req, res) => {
  try {
    let { expiryDates } = req.body;

    // Parse expiryDates if sent as JSON string
    if (typeof expiryDates === 'string') {
      try {
        expiryDates = JSON.parse(expiryDates);
      } catch (e) {
        expiryDates = {};
      }
    }

    // Support bracketed form fields: expiryDates[license]
    if (!expiryDates) {
      expiryDates = {};
      for (const key of Object.keys(req.body || {})) {
        const m = key.match(/^expiryDates\[(.+)\]$/);
        if (m) expiryDates[m[1]] = req.body[key];
      }
    }

    const files = req.files;
    const driverId = req.user.id;

    if (!files || Object.keys(files).length === 0) {
      return res.status(400).json({ success: false, message: 'No documents uploaded.' });
    }

    // Check for required document types
    const uploadedTypes = Object.keys(files);
    const missingTypes = REQUIRED_DOC_TYPES.filter(type => !uploadedTypes.includes(type));
    if (missingTypes.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required document(s): ${missingTypes.join(', ')}`
      });
    }

    const driver = await Driver.findById(driverId);
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found' });
    }

    if (req.body.cnicNumber) {
      driver.cnicNumber = req.body.cnicNumber;
    }

    const uploadedDocs = [];

    for (const docType of uploadedTypes) {
      // Validate expiry date
      if (!expiryDates?.[docType]) {
        return res.status(400).json({
          success: false,
          message: `Expiry date is required for ${docType}`
        });
      }

      const expiry = new Date(expiryDates[docType]);
      if (expiry <= new Date()) {
        return res.status(400).json({
          success: false,
          message: `${docType} expiry date must be in the future`
        });
      }

      // Validate docType against schema enum
      const allowedTypes = ['license', 'insurance', 'registration', 'id_card', 'other']; // match your schema
      if (!allowedTypes.includes(docType)) {
        return res.status(400).json({
          success: false,
          message: `${docType} is not a valid document type`
        });
      }

      const file = files[docType][0];

      // Upload to Cloudinary and get the string URL
      // const cloudinaryResult = await uploadToCloudinary(file.buffer, 'driver-docs');
      // const urlString = cloudinaryResult.secure_url; // save only string
      const cloudinaryResult = await uploadToCloudinary(file.buffer, 'driver-docs');
      const urlString = cloudinaryResult.url; // just the string for Mongoose

      uploadedDocs.push({
        type: docType,
        url: urlString,
        expiryDate: expiry,
        isApproved: false,
        rejectionReason: null,
      });
    }

    // Merge uploaded documents with existing ones
    for (const newDoc of uploadedDocs) {
      const existingIndex = driver.documents.findIndex(d => d.type === newDoc.type);
      if (existingIndex !== -1) {
        driver.documents[existingIndex] = newDoc;
      } else {
        driver.documents.push(newDoc);
      }
    }

    driver.complianceStatus = 'pending';
    await driver.save();

    res.status(200).json({
      success: true,
      message: 'Documents uploaded successfully. Awaiting admin review.',
      data: driver.documents,
    });

  } catch (err) {
    console.error(`Driver ${req.user?.id} document upload failed:`, err);
    res.status(500).json({ success: false, message: 'Server error during document upload.' });
  }
};


/**
 * Get a driver's compliance documents (Admin-side)
 */
export const getDriverDocuments = async (req, res) => {
  try {
    const { driverId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(driverId)) {
      return res.status(400).json({ success: false, message: 'Invalid driver ID' });
    }

    const driver = await Driver.findById(driverId)
      .select('fullName phoneNumber documents complianceStatus isSuspended');

    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Driver documents fetched successfully.',
      data: driver,
    });
  } catch (err) {
    console.error('Error fetching driver documents:', err);
    res.status(500).json({ success: false, message: 'Server error fetching driver documents.' });
  }
};

export const updateDriverDocument = async (req, res) => {
  try {
    const { driverId, docId } = req.params;
    const { isApproved, rejectionReason, expiryDate } = req.body;
    const file = req.file;

    const driver = await Driver.findById(driverId);
    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });

    const docIndex = driver.documents.findIndex(doc => doc._id.toString() === docId);
    if (docIndex === -1) return res.status(404).json({ success: false, message: 'Document not found' });

    const document = driver.documents[docIndex];

    // Replace file if uploaded
    if (file) {
      if (document.url) await deleteFromCloudinary(document.url);
      const url = await uploadToCloudinary(file.buffer, 'driver-docs');
      document.url = url;
    }

    if (expiryDate) {
      const newExpiry = new Date(expiryDate);
      if (newExpiry <= new Date()) {
        return res.status(400).json({ success: false, message: 'Expiry date must be in the future' });
      }
      document.expiryDate = newExpiry;
    }

    if (isApproved !== undefined) document.isApproved = isApproved;
    document.rejectionReason = rejectionReason || null;

    // Sync complianceStatus and driver.isApproved based on all documents
    const allApproved = driver.documents.every(doc => doc.isApproved);
    const anyRejected = driver.documents.some(doc => doc.rejectionReason);

    if (allApproved) {
      driver.complianceStatus = 'approved';
      driver.isApproved = true; // AUTO-APPROVE DRIVER
      driver.rejectionReason = null;
    } else if (anyRejected) {
      driver.complianceStatus = 'rejected';
      driver.isApproved = false;
    } else {
      driver.complianceStatus = 'pending';
      driver.isApproved = false;
    }

    await driver.save();

    res.status(200).json({
      success: true,
      message: 'Document updated successfully.',
      data: driver.documents,
    });

  } catch (err) {
    console.error('Admin document update error:', err);
    res.status(500).json({ success: false, message: 'Server error updating driver document.' });
  }
};


/**
 * Admin: Delete a specific driver document
 */
export const deleteDriverDocument = async (req, res) => {
  try {
    const { driverId, docId } = req.params;

    const driver = await Driver.findById(driverId);
    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });

    const doc = driver.documents.find(d => d._id.toString() === docId);
    if (doc?.url) {
      await deleteFromCloudinary(doc.url);
    }

    driver.documents = driver.documents.filter(d => d._id.toString() !== docId);

    // Auto-update compliance status after deletion
    const allApproved = driver.documents.every(doc => doc.isApproved);
    const anyRejected = driver.documents.some(doc => doc.rejectionReason);
    if (allApproved) driver.complianceStatus = 'approved';
    else if (anyRejected) driver.complianceStatus = 'rejected';
    else driver.complianceStatus = 'pending';

    await driver.save();

    res.status(200).json({
      success: true,
      message: 'Document deleted successfully.',
      data: driver.documents,
    });
  } catch (err) {
    console.error('Admin document delete error:', err);
    res.status(500).json({ success: false, message: 'Server error deleting document.' });
  }
};

/**
 * Driver: Upload or replace profile picture
 */
export const uploadProfilePicture = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded.' });
    }

    const driverId = req.user.id;
    const driver = await Driver.findById(driverId);
    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });

    if (driver.picture) {
      await deleteFromCloudinary(driver.picture);
    }


    const imageUrl = await uploadToCloudinary(req.file.buffer, 'driver-profiles');
    driver.picture = imageUrl;
    await driver.save();

    res.status(200).json({
      success: true,
      message: 'Profile picture uploaded successfully.',
      data: { url: imageUrl },
    });
  } catch (error) {
    console.error('Profile picture upload error:', error);
    res.status(500).json({ success: false, message: 'Failed to upload profile picture.' });
  }
};

export const getPendingDriverApplications = async (req, res) => {
  try {
    const drivers = await Driver.find({
      complianceStatus: 'pending',
      documents: {
        $all: REQUIRED_DOC_TYPES.map(type => ({
          $elemMatch: { type }
        }))
      }
    }).select(
      'fullName phoneNumber picture documents complianceStatus createdAt licenseNumber'
    );

    const applications = drivers.map((driver) => ({
      id: driver._id.toString(),
      name: driver.fullName,
      phone: driver.phoneNumber,
      avatar: driver.picture?.url || null,
      cnic: driver.licenseNumber || 'N/A',
      applicationDate: driver.createdAt
        ? new Date(driver.createdAt).toLocaleDateString()
        : null,
      documents: Array.isArray(driver.documents)
        ? driver.documents.map((doc) => ({
            type: doc.type
              ? doc.type.charAt(0).toUpperCase() + doc.type.slice(1)
              : 'Unknown',
            url: doc.url,
            expiryDate: doc.expiryDate
              ? new Date(doc.expiryDate).toLocaleDateString()
              : null,
            isApproved: doc.isApproved ?? false,
          }))
        : [],
      status: driver.complianceStatus,
      allDocumentsApproved: Array.isArray(driver.documents)
        ? driver.documents.every((doc) => doc.isApproved)
        : false,
    }));

    res.status(200).json({
      success: true,
      message: 'Pending driver applications fetched',
      data: applications,
    });

  } catch (error) {
    console.error('getPendingDriverApplications error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch driver applications.',
    });
  }
};

export const approveDriverApplication = async (req, res) => {
  try {
    const { driverId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(driverId)) {
      return res.status(400).json({ success: false, message: 'Invalid driver ID' });
    }

    const driver = await Driver.findById(driverId);
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found' });
    }

    // Ensure all documents are approved
    if (!driver.documents.every(doc => doc.isApproved)) {
      return res.status(400).json({
        success: false,
        message: 'All documents must be approved before approving the driver',
      });
    }

    // Sync driver approval
    driver.complianceStatus = 'approved';
    driver.isApproved = true;
    driver.rejectionReason = null;

    await driver.save();

    res.status(200).json({
      success: true,
      message: 'Driver application approved successfully',
      data: { driverId: driver._id, status: driver.complianceStatus },
    });

  } catch (error) {
    console.error('approveDriverApplication error:', error);
    res.status(500).json({ success: false, message: 'Failed to approve driver application.' });
  }
};


/**
 * Reject a driver application (Admin)
 */
export const rejectDriverApplication = async (req, res) => {
  try {
    const { driverId } = req.params;
    const { reason } = req.body;

    if (!mongoose.Types.ObjectId.isValid(driverId)) {
      return res.status(400).json({ success: false, message: 'Invalid driver ID' });
    }

    if (!reason || reason.trim() === '') {
      return res.status(400).json({ success: false, message: 'Rejection reason is required' });
    }

    const driver = await Driver.findById(driverId);
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found' });
    }

    driver.complianceStatus = 'rejected';
    driver.isApproved = false;
    driver.rejectionReason = reason;
    await driver.save();

    res.status(200).json({
      success: true,
      message: 'Driver application rejected',
      data: { driverId: driver._id, status: driver.complianceStatus, reason },
    });
  } catch (error) {
    console.error('rejectDriverApplication error:', error);
    res.status(500).json({ success: false, message: 'Failed to reject driver application.' });
  }
};
