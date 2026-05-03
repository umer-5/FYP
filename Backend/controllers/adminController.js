import bcrypt from "bcryptjs";
import { Admin, AdminOTP } from "../models/admin.js";
import sendEmail from "../utils/sendEmail.js";
import sendSMS from "../utils/sendSMS.js";
import jwt from "jsonwebtoken";
import Stripe from "stripe";
// const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
import stripe from "../utils/stripe.js";
import customer from "../models/customer.js";
import driver from "../models/driver.js";
import AirportBooking from "../models/airportBookings.js";
import {CityToCityBooking} from "../models/cityToCityBooking.js";
import {RentACarBooking} from "../models/rentACarBooking.js";
import {RecreationalTrip} from "../models/recreationalTrip.js";

/**
 * STEP 1: Admin Login
 */
export const adminLogin = async (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password)
      return res.status(400).json({ message: "Email/Phone and password required" });

    const admin =
      (await Admin.findOne({ email: identifier })) ||
      (await Admin.findOne({ phone: identifier }));

    if (!admin) return res.status(401).json({ message: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) return res.status(401).json({ message: "Invalid credentials" });

    const token = jwt.sign(
      { id: admin._id, role: "Admin" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" } // you can adjust expiry
    );


    res.status(200).json({
      message: "Admin logged in successfully",
      token,
      admin: {
        name: admin.name,
        email: admin.email,
        phone: admin.phone,
        role: admin.role,
        notificationPreference: admin.notificationPreference,
      },
    });
  } catch (error) {
    console.error("Admin login error:", error);
    res.status(500).json({ message: "Server error during admin login" });
  }
};

/**
 * STEP 2: Request to update email or phone number
 */
export const requestUpdateContact = async (req, res) => {
  try {
    const admin = await Admin.findOne();
    const { newEmail, newPhone } = req.body;

    if (!newEmail && !newPhone)
      return res.status(400).json({ message: "Provide new email or phone number" });

    let targetIdentifier = null;
    let type = null;

    // Determine target for OTP (first or subsequent request)
    if (newEmail && !admin.contactUpdateRequested) {
      targetIdentifier = newEmail;
      type = "email";
    } else if (newPhone && !admin.contactUpdateRequested) {
      targetIdentifier = newPhone;
      type = "phone";
    } else if (newEmail && admin.contactUpdateRequested) {
      targetIdentifier = admin.email;
      type = "email";
    } else if (newPhone && admin.contactUpdateRequested) {
      targetIdentifier = admin.phone;
      type = "phone";
    }

    if (!targetIdentifier)
      return res.status(400).json({ message: "Unable to determine OTP target" });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await AdminOTP.deleteMany({ identifier: targetIdentifier });
    await AdminOTP.create({ identifier: targetIdentifier, otp, purpose: "contactUpdate" });

    if (type === "email") {
      await sendEmail(targetIdentifier, "SkyMove Admin Contact Update", `Your OTP is ${otp}`);
    } else {
      await sendSMS({
        to: targetIdentifier,
        audience: "admin",
        category: "Security",
        message: `Your OTP for admin contact update is ${otp}.`,
        details: { purpose: "contact update verification" },
      });
    }

    admin.contactUpdateRequested = true;
    admin.pendingContact = { newEmail, newPhone };
    await admin.save();

    res.status(200).json({ message: `OTP sent to ${targetIdentifier}` });
  } catch (error) {
    console.error("Request contact update error:", error);
    res.status(500).json({ message: "Failed to send OTP" });
  }
};

/**
 * STEP 3: Verify OTP for contact update
 */
export const verifyUpdateContact = async (req, res) => {
  try {
    const admin = await Admin.findOne();
    const { otp, identifier } = req.body;

    if (!otp || !identifier)
      return res.status(400).json({ message: "OTP and identifier required" });

    const record = await AdminOTP.findOne({ identifier, otp });
    if (!record) return res.status(400).json({ message: "Invalid or expired OTP" });

    if (admin.pendingContact?.newEmail) admin.email = admin.pendingContact.newEmail;
    if (admin.pendingContact?.newPhone) admin.phone = admin.pendingContact.newPhone;

    admin.contactUpdateRequested = false;
    admin.pendingContact = { newEmail: null, newPhone: null };
    await admin.save();

    await AdminOTP.deleteMany({ identifier });

    res.status(200).json({
      message: "Admin contact details updated successfully",
      admin: {
        email: admin.email,
        phone: admin.phone,
      },
    });
  } catch (error) {
    console.error("Verify contact update error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * STEP 4: Request password reset (with preference)
 */
export const requestPasswordReset = async (req, res) => {
  try {
    const admin = await Admin.findOne();
    // const { preference } = req.body;

    const notifyType = admin.notificationPreference || "email";
    admin.notificationPreference = notifyType; // persist preference
    await admin.save();

    const targetIdentifier = notifyType === "phone" ? admin.phone : admin.email;
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    await AdminOTP.deleteMany({ identifier: targetIdentifier });
    await AdminOTP.create({ identifier: targetIdentifier, otp, purpose: "passwordReset" });

    if (notifyType === "email") {
      await sendEmail(
        targetIdentifier,
        "SkyMove Admin Password Reset",
        `Your OTP for password reset is ${otp}`
      );
    } else {
      await sendSMS({
        to: targetIdentifier,
        audience: "admin",
        category: "Security",
        message: `Your OTP for admin password reset is ${otp}.`,
        details: { purpose: "password reset verification" },
      });
    }

    res.status(200).json({
      message: `Password reset OTP sent to your ${notifyType}`,
      preferenceSavedAs: notifyType,
    });
  } catch (error) {
    console.error("Password reset request error:", error);
    res.status(500).json({ message: "Failed to send password reset OTP" });
  }
};

/**
 * STEP 5A: Verify Password Reset OTP
 */
export const verifyPasswordResetOTP = async (req, res) => {
  try {
    const { otp, identifier } = req.body;
    const otpTrim = otp != null ? String(otp).trim() : "";
    if (!otpTrim) return res.status(400).json({ message: "OTP is required" });

    const admin = await Admin.findOne();
    if (!admin) return res.status(500).json({ message: "Admin not configured" });

    const notifyType = admin.notificationPreference || "email";
    const targetIdentifier = notifyType === "phone" ? admin.phone : admin.email;

    let record = await AdminOTP.findOne({
      identifier: targetIdentifier,
      otp: otpTrim,
      purpose: "passwordReset",
    });

    if (!record && identifier) {
      const idTrim = String(identifier).trim();
      const matchesAdmin = idTrim === admin.email || idTrim === admin.phone;
      if (matchesAdmin) {
        record = await AdminOTP.findOne({
          identifier: idTrim,
          otp: otpTrim,
          purpose: "passwordReset",
        });
      }
    }

    if (!record) return res.status(400).json({ message: "Invalid or expired OTP" });

    // OTP verified successfully, remove it
    await AdminOTP.deleteMany({ identifier: record.identifier });

    res.status(200).json({
      message: "OTP verified successfully. You may now reset your password.",
    });
  } catch (error) {
    console.error("OTP verification error:", error);
    res.status(500).json({ message: "Server error during OTP verification" });
  }
};


/**
 * STEP 5B: Update Password After OTP Verification
 */
export const updatePasswordAfterReset = async (req, res) => {
  try {
    const { identifier, newPassword } = req.body;

    if (!newPassword)
      return res.status(400).json({ message: "New password is required" });

    let admin = null;
    if (identifier) {
      const idTrim = String(identifier).trim();
      admin = await Admin.findOne({
        $or: [{ email: idTrim }, { phone: idTrim }],
      });
    }
    if (!admin) admin = await Admin.findOne();

    if (!admin) return res.status(404).json({ message: "Admin not found" });

    // Hash and update password
    admin.password = await bcrypt.hash(newPassword, 10);
    await admin.save();

    // Generate login JWT after successful password reset
    const token = jwt.sign(
      { id: admin._id, role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(200).json({
      message: "Password updated successfully. You are now logged in.",
      token,
      admin: {
        name: admin.name,
        email: admin.email,
        phone: admin.phone,
        role: admin.role,
        notificationPreference: admin.notificationPreference,
      },
    });
  } catch (error) {
    console.error("Password update error:", error);
    res.status(500).json({ message: "Server error during password update" });
  }
};


/**
 * STEP 6: View Admin Profile
 */
export const getAdminProfile = async (req, res) => {
  try {
    const admin = await Admin.findOne().select("-password");
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    res.status(200).json(admin);
  } catch (error) {
    console.error("Get admin profile error:", error);
    res.status(500).json({ message: "Failed to fetch profile" });
  }
};

export const updateNotificationPreference = async (req, res) => {
  try {
    const adminId = req.user?.id; // from authenticate middleware
    const { preference } = req.body;

    if (!preference || !["email", "phone"].includes(preference)) {
      return res.status(400).json({
        message: "Invalid preference. Must be 'email' or 'phone'.",
      });
    }

    const admin = await Admin.findById(adminId);
    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    admin.notificationPreference = preference;
    await admin.save();

    res.status(200).json({
      message: "Notification preference updated successfully",
      updatedPreference: admin.notificationPreference,
    });
  } catch (error) {
    console.error("Update notification preference error:", error);
    res.status(500).json({ message: "Failed to update preference" });
  }
};



export const connectStripeAccount = async (req, res) => {
  try {
    const admin = await Admin.findOne();
    const { email } = req.body;

    if (!email) return res.status(400).json({ message: "Email is required" });

    let account;
    if (admin.stripeAccountId) {
      // ✅ Do NOT try to update email here
      account = await stripe.accounts.retrieve(admin.stripeAccountId);
    } else {
      // ✅ Set email only when creating
      account = await stripe.accounts.create({
        type: "express",
        email,
        capabilities: { transfers: { requested: true } },
      });
    }

    admin.stripeAccountId = account.id;
    admin.stripeAccountEmail = email;
    admin.stripeAccountLinked = false;
    await admin.save();

    const accountLink = await stripe.accountLinks.create({
      account: account.id,
      refresh_url: "http://localhost:8080/admin-dashboard", //`${process.env.FRONTEND_URL}/stripe/connect/refresh`,
      return_url: "http://localhost:8080/admin-dashboard", //`${process.env.FRONTEND_URL}/stripe/connect/success`,
      type: "account_onboarding",
    });

    res.status(200).json({
      message: "Stripe account link generated",
      url: accountLink.url,
    });
  } catch (err) {
    console.error("connectStripeAccount error:", err);
    res.status(500).json({ message: err.message || "Failed to connect Stripe account" });
  }
};


/**
 * Verify admin Stripe account
 */
export const markStripeAccountLinked = async (req, res) => {
  try {
    const admin = await Admin.findOne();
    if (!admin.stripeAccountId) return res.status(400).json({ message: "No Stripe account connected" });

    const account = await stripe.accounts.retrieve(admin.stripeAccountId);
    admin.stripeAccountLinked = account.charges_enabled;
    await admin.save();

    res.status(200).json({ message: "Stripe account verified", linked: admin.stripeAccountLinked });
  } catch (err) {
    console.error("markStripeAccountLinked error:", err);
    res.status(500).json({ message: "Failed to verify Stripe account" });
  }
};

/**
 * Update Admin Profile (Name, Email, Phone, Notification Preference)
 */
export const updateAdminProfile = async (req, res) => {
  try {
    const admin = await Admin.findOne();
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    const { name, email, phone, notificationPreference } = req.body;

    // Update provided fields
    if (name) admin.name = name;
    if (email) admin.email = email;
    if (phone) admin.phone = phone;
    if (notificationPreference) admin.notificationPreference = notificationPreference;

    await admin.save();

    res.status(200).json({
      message: "Admin profile updated successfully",
      admin: {
        name: admin.name,
        email: admin.email,
        phone: admin.phone,
        notificationPreference: admin.notificationPreference,
      },
    });
  } catch (error) {
    console.error("Update admin profile error:", error);
    res.status(500).json({ message: "Failed to update admin profile" });
  }
};

/**
 * Get Dashboard Statistics (Total Rides, Active Drivers, Revenue)
 */
export const getDashboardStats = async (req, res) => {
  try {
    // const Driver = require("../models/driver.js").default || require("../models/driver.js");
    // const Customer = require("../models/customer.js").default || require("../models/customer.js");
    
    // Import booking models

    // Count total rides across all booking types
    let totalRides = 0;
    if (AirportBooking) totalRides += await AirportBooking.countDocuments();
    if (CityToCityBooking) totalRides += await CityToCityBooking.countDocuments();
    if (RentACarBooking) totalRides += await RentACarBooking.countDocuments();
    if (RecreationalTrip) totalRides += await RecreationalTrip.countDocuments();

    // Count active drivers (status = online or busy)
    const activeDrivers = await driver.countDocuments({ status: { $in: ["online", "busy"] } });

    // Calculate total revenue (from completed bookings)
    let totalRevenue = 0;
    if (AirportBooking) {
      const airportRevenue = await AirportBooking.aggregate([
        { $match: { status: "completed" } },
        { $group: { _id: null, total: { $sum: "$finalFare" } } }
      ]);
      if (airportRevenue.length > 0) totalRevenue += airportRevenue[0].total;
    }
    if (CityToCityBooking) {
      const cityRevenue = await CityToCityBooking.aggregate([
        { $match: { status: "completed" } },
        { $group: { _id: null, total: { $sum: "$finalFare" } } }
      ]);
      if (cityRevenue.length > 0) totalRevenue += cityRevenue[0].total;
    }
    if (RentACarBooking) {
      const rentRevenue = await RentACarBooking.aggregate([
        { $match: { status: "completed" } },
        { $group: { _id: null, total: { $sum: "$finalFare" } } }
      ]);
      if (rentRevenue.length > 0) totalRevenue += rentRevenue[0].total;
    }

    // Count total customers
    const totalCustomers = await customer.countDocuments();

    // Count pending driver applications
    const pendingDrivers = await driver.countDocuments({ status: "pending" });

    res.status(200).json({
      message: "Dashboard stats fetched successfully",
      stats: {
        totalRides,
        activeDrivers,
        totalRevenue: parseFloat((totalRevenue).toFixed(2)),
        totalCustomers,
        pendingDrivers,
      },
    });
  } catch (err) {
    console.error("getDashboardStats error:", err);
    res.status(500).json({ message: "Failed to fetch dashboard stats" });
  }
};

/**
 * Get all drivers (admin only)
 */
export const getAllDrivers = async (req, res) => {
  try {
    // Basic list for admin view. Could be extended with pagination/search later.
    const drivers = await driver
      .find()
      .select(
        'fullName phoneNumber email picture complianceStatus isApproved isSuspended vehicle createdAt'
      )
      .populate({ path: 'vehicle', select: 'make model licensePlate type' })
      .sort({ createdAt: -1 });

    // res.status(200).json({ message: 'Drivers fetched successfully', drivers });
    res.status(200).json({ 
      message: 'Drivers fetched successfully', 
      data: drivers // ← Changed from 'drivers' to 'data'
    });
  } catch (err) {
    console.error('getAllDrivers error:', err);
    res.status(500).json({ message: 'Failed to fetch drivers' });
  }
};

export const getAllRides = async (req, res) => {
  try {
    // Fetch all airport bookings
    const airportBookings = await AirportBooking.find({
      status: { $nin: ['estimated'] } // ✅ Exclude estimated bookings
    })
      .populate('customer', 'fullName email picture phoneNumber')
      .populate('assignedDriver', 'fullName picture phoneNumber vehicle')
      .sort({ bookingDateTime: -1 })
      .lean();

    // Fetch all city-to-city bookings
    const cityToCityBookings = await CityToCityBooking.find({
      status: { $nin: ['estimated'] } // ✅ Exclude estimated bookings
    })
      .populate('customer', 'fullName email picture phoneNumber')
      .populate('assignedDriver', 'fullName picture phoneNumber vehicle')
      .sort({ departureDateTime: -1 })
      .lean();

    // Fetch all rent-a-car bookings
    const rentACarBookings = await RentACarBooking.find({
      status: { $nin: ['estimated'] } // ✅ Exclude estimated bookings
    })
      .populate('customer', 'fullName email picture phoneNumber')
      .populate('assignedDriver', 'fullName picture phoneNumber vehicle')
      .sort({ pickupDateTime: -1 })
      .lean();

    // ✅ ADD THIS: Fetch all recreational trips
    const recreationalTrips = await RecreationalTrip.find()
      .populate('registeredUsers.customer', 'fullName email picture phoneNumber')
      .sort({ startDateTime: -1 })
      .lean();

    // Transform airport bookings to unified format
    const transformedAirportBookings = airportBookings.map(booking => {
      const timeline = [];
      
      timeline.push({
        event: 'Booking Requested',
        timestamp: booking.createdAt
      });

      if (booking.assignedDriver) {
        timeline.push({
          event: booking.driverInfoSnapshot 
            ? `Driver Assigned: ${booking.driverInfoSnapshot.name}` 
            : 'Driver Assigned',
          timestamp: booking.updatedAt
        });
      }

      if (booking.status === 'in-progress') {
        timeline.push({
          event: 'Ride Started',
          timestamp: booking.updatedAt
        });
      } else if (booking.status === 'completed') {
        timeline.push({
          event: 'Ride Completed',
          timestamp: booking.updatedAt
        });
      } else if (booking.status === 'cancelled') {
        timeline.push({
          event: 'Booking Cancelled',
          timestamp: booking.updatedAt
        });
      }

      timeline.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

      return {
        _id: booking._id,
        id: booking._id,
        type: 'airport',
        customer: booking.customer ? {
          _id: booking.customer._id,
          fullName: booking.customer.fullName,
          email: booking.customer.email,
          picture: booking.customer.picture,
          phoneNumber: booking.customer.phoneNumber,
        } : {
          _id: null,
          fullName: booking.passengerName || 'Unknown',
          email: null,
          picture: null,
          phoneNumber: booking.passengerPhone || null,
        },
        _originalCustomer: booking.customer,
        assignedDriver: booking.assignedDriver ? {
          _id: booking.assignedDriver._id,
          fullName: booking.assignedDriver.fullName,
          picture: booking.assignedDriver.picture,
          phoneNumber: booking.assignedDriver.phoneNumber,
          vehicle: booking.assignedDriver.vehicle,
          vehicleSnapshot: booking.driverInfoSnapshot || null
        } : null,
        _originalDriver: booking.assignedDriver,
        pickupLocation: booking.pickupLocation,
        dropoffLocation: booking.dropoffLocation,
        vehicleType: booking.vehicleType,
        status: booking.status === 'in-progress' ? 'In Progress' : 
                booking.status === 'completed' ? 'Completed' : 
                booking.status === 'cancelled' ? 'Cancelled' :
                booking.status === 'driver-assigned' ? 'Assigned' :
                'Pending',
        payment: booking.payment,
        distance: booking.distance,
        duration: booking.duration,
        timeline: timeline,
        totalFare: booking.payment?.amount,
        finalFare: booking.payment?.amount,
        createdAt: booking.createdAt,
        bookingDateTime: booking.bookingDateTime,
        otpCode: booking.otpCode,
        navigationLinkForDriver: booking.navigationLinkForDriver,
        trackingLinkForCustomer: booking.trackingLinkForCustomer,
        paymentLink: booking.paymentLink,
      };
    });

    // Transform city-to-city bookings to unified format
    const transformedCityToCityBookings = cityToCityBookings.map(booking => {
      const timeline = [];
      
      timeline.push({
        event: 'Booking Requested',
        timestamp: booking.createdAt
      });

      if (booking.assignedDriver) {
        timeline.push({
          event: booking.driverInfoSnapshot 
            ? `Driver Assigned: ${booking.driverInfoSnapshot.name}` 
            : 'Driver Assigned',
          timestamp: booking.updatedAt
        });
      }

      if (booking.status === 'in-progress') {
        timeline.push({
          event: 'Ride Started',
          timestamp: booking.updatedAt
        });
      } else if (booking.status === 'completed') {
        timeline.push({
          event: 'Ride Completed',
          timestamp: booking.updatedAt
        });
      } else if (booking.status === 'cancelled') {
        timeline.push({
          event: 'Booking Cancelled',
          timestamp: booking.updatedAt
        });
      }

      timeline.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

      return {
        _id: booking._id,
        id: booking._id,
        type: 'city-to-city',
        customer: booking.customer ? {
          _id: booking.customer._id,
          fullName: booking.customer.fullName,
          email: booking.customer.email,
          picture: booking.customer.picture,
          phoneNumber: booking.customer.phoneNumber,
        } : null,
        _originalCustomer: booking.customer,
        assignedDriver: booking.assignedDriver ? {
          _id: booking.assignedDriver._id,
          fullName: booking.assignedDriver.fullName,
          picture: booking.assignedDriver.picture,
          phoneNumber: booking.assignedDriver.phoneNumber,
          vehicle: booking.assignedDriver.vehicle,
          vehicleSnapshot: booking.driverInfoSnapshot || null
        } : null,
        _originalDriver: booking.assignedDriver,
        pickupLocation: booking.originCity,
        dropoffLocation: booking.destinationCity,
        vehicleType: booking.vehicleType,
        status: booking.status === 'in-progress' ? 'In Progress' : 
                booking.status === 'completed' ? 'Completed' : 
                booking.status === 'cancelled' ? 'Cancelled' :
                booking.status === 'driver-assigned' ? 'Assigned' :
                'Pending',
        payment: booking.payment,
        distance: booking.distance,
        duration: booking.duration,
        timeline: timeline,
        totalFare: booking.payment?.amount,
        finalFare: booking.payment?.amount,
        createdAt: booking.createdAt,
        bookingDateTime: booking.departureDateTime,
        otpCode: booking.otpCode,
        navigationLinkForDriver: booking.navigationLinkForDriver,
        trackingLinkForCustomer: booking.trackingLinkForCustomer,
        paymentLink: booking.paymentLink,
      };
    });

    // Transform rent-a-car bookings to unified format
    const transformedRentACarBookings = rentACarBookings.map(booking => {
      const timeline = [];
      
      timeline.push({
        event: 'Booking Requested',
        timestamp: booking.createdAt
      });

      if (booking.assignedDriver) {
        timeline.push({
          event: booking.driverInfoSnapshot 
            ? `Driver Assigned: ${booking.driverInfoSnapshot.name}` 
            : 'Driver Assigned',
          timestamp: booking.updatedAt
        });
      }

      if (booking.status === 'in-progress') {
        timeline.push({
          event: 'Ride Started',
          timestamp: booking.updatedAt
        });
      } else if (booking.status === 'completed') {
        timeline.push({
          event: 'Ride Completed',
          timestamp: booking.updatedAt
        });
      } else if (booking.status === 'cancelled') {
        timeline.push({
          event: 'Booking Cancelled',
          timestamp: booking.updatedAt
        });
      }

      timeline.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

      return {
        _id: booking._id,
        id: booking._id,
        type: 'rent-a-car',
        customer: booking.customer ? {
          _id: booking.customer._id,
          fullName: booking.customer.fullName,
          email: booking.customer.email,
          picture: booking.customer.picture,
          phoneNumber: booking.customer.phoneNumber,
        } : null,
        _originalCustomer: booking.customer,
        assignedDriver: booking.assignedDriver ? {
          _id: booking.assignedDriver._id,
          fullName: booking.assignedDriver.fullName,
          picture: booking.assignedDriver.picture,
          phoneNumber: booking.assignedDriver.phoneNumber,
          vehicle: booking.assignedDriver.vehicle,
          vehicleSnapshot: booking.driverInfoSnapshot || null
        } : null,
        _originalDriver: booking.assignedDriver,
        pickupLocation: booking.pickupLocation,
        dropoffLocation: booking.returnLocation,
        vehicleType: booking.vehicleType,
        status: booking.status === 'in-progress' ? 'In Progress' : 
                booking.status === 'completed' ? 'Completed' : 
                booking.status === 'cancelled' ? 'Cancelled' :
                booking.status === 'driver-assigned' ? 'Assigned' :
                'Pending',
        payment: booking.payment,
        distance: booking.distance,
        duration: booking.duration,
        timeline: timeline,
        totalFare: booking.payment?.amount,
        finalFare: booking.payment?.amount,
        createdAt: booking.createdAt,
        bookingDateTime: booking.pickupDateTime,
        otpCode: booking.otpCode,
        navigationLinkForDriver: booking.navigationLinkForDriver,
        trackingLinkForCustomer: booking.trackingLinkForCustomer,
        paymentLink: booking.paymentLink,
      };
    });

    // ✅ UPDATED: Transform recreational trips to unified format
    const transformedRecreationalTrips = recreationalTrips
      .filter(trip => {
        // For private trips, only include if payment is confirmed
        if (trip.isPrivate) {
          const hasConfirmedPayment = trip.registeredUsers.some(
            u => u.paymentStatus === 'Paid'
          );
          return hasConfirmedPayment;
        }
        // For shared trips, always include
        return true;
      })
      .map(trip => {
        const timeline = [];
        
        timeline.push({
          event: 'Trip Created',
          timestamp: trip.createdAt
        });

        // Add booking events
        const paidBookings = trip.registeredUsers.filter(u => u.paymentStatus === 'Paid');
        if (paidBookings.length > 0) {
          timeline.push({
            event: `${paidBookings.length} Booking(s) Confirmed`,
            timestamp: paidBookings[0].paymentDate || trip.createdAt
          });
        }

        if (trip.assignedDriver) {
          timeline.push({
            event: 'Driver Assigned',
            timestamp: trip.updatedAt
          });
        }

        if (trip.status === 'ongoing') {
          timeline.push({
            event: 'Trip Started',
            timestamp: trip.startDateTime
          });
        } else if (trip.status === 'completed') {
          timeline.push({
            event: 'Trip Completed',
            timestamp: trip.endDateTime || trip.updatedAt
          });
        } else if (trip.status === 'cancelled') {
          timeline.push({
            event: 'Trip Cancelled',
            timestamp: trip.updatedAt
          });
        }

        timeline.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

        // ✅ NEW LOGIC: Customer display based on trip type
        let displayCustomer;
        let originalCustomerData;
        
        if (trip.isPrivate) {
          // For private trips: Show the actual customer who booked it
          if (trip.privateOwner) {
            originalCustomerData = trip.privateOwner;
            displayCustomer = {
              _id: trip.privateOwner._id,
              fullName: trip.privateOwner.fullName || trip.privateOwner.name,
              email: trip.privateOwner.email,
              picture: trip.privateOwner.picture,
              phoneNumber: trip.privateOwner.phoneNumber || trip.privateOwner.phone,
            };
          } else {
            // Fallback: use first paid booking customer
            const firstPaidBooking = trip.registeredUsers.find(u => u.paymentStatus === 'Paid');
            originalCustomerData = firstPaidBooking?.customer;
            displayCustomer = firstPaidBooking?.customer ? {
              _id: firstPaidBooking.customer._id,
              fullName: firstPaidBooking.customer.fullName || firstPaidBooking.customer.name,
              email: firstPaidBooking.customer.email,
              picture: firstPaidBooking.customer.picture,
              phoneNumber: firstPaidBooking.customer.phoneNumber || firstPaidBooking.customer.phone,
            } : null;
          }
        } else {
          // For shared/public trips: Show "Admin" as the customer
          originalCustomerData = trip.admin;
          displayCustomer = {
            _id: trip.admin?._id || 'admin',
            fullName: 'Admin',
            email: trip.admin?.email || null,
            picture: null, // No avatar for admin
            phoneNumber: trip.admin?.phone || null,
          };
        }
        
        // Calculate stats
        const confirmedBookings = trip.registeredUsers.filter(u => u.paymentStatus === 'Paid');
        const totalConfirmedSeats = confirmedBookings.reduce((sum, b) => sum + (b.seatsBooked || 0), 0);
        const totalPaidAmount = confirmedBookings.reduce((sum, b) => sum + (b.paidAmount || 0), 0);

        return {
          _id: trip._id,
          id: trip._id,
          type: 'recreational-trip',
          tripType: trip.isPrivate ? 'private' : 'shared',
          tripName: trip.tripName,
          
          // Use the determined customer for display
          customer: displayCustomer,
          _originalCustomer: originalCustomerData,
          
          assignedDriver: trip.assignedDriver ? {
            _id: trip.assignedDriver._id,
            fullName: trip.assignedDriver.fullName,
            picture: trip.assignedDriver.picture,
            phoneNumber: trip.assignedDriver.phoneNumber,
            vehicle: trip.assignedDriver.vehicle,
            vehicleSnapshot: trip.driverInfoSnapshot || null
          } : null,
          _originalDriver: trip.assignedDriver,
          
          pickupLocation: trip.startLocation,
          dropoffLocation: trip.endLocation,
          vehicleType: 'Group Trip',
          
          status: trip.status === 'upcoming' ? 'Upcoming' :
                  trip.status === 'ongoing' ? 'In Progress' :
                  trip.status === 'completed' ? 'Completed' :
                  trip.status === 'cancelled' ? 'Cancelled' :
                  'Pending',
          
          payment: {
            amount: totalPaidAmount,
            status: confirmedBookings.length > 0 ? 'Paid' : 'Pending',
          },
          
          distance: trip.distance || null,
          duration: trip.duration || null,
          timeline: timeline,
          
          // For recreational trips, we show booking stats instead of fare
          totalFare: totalPaidAmount,
          finalFare: totalPaidAmount,
          
          // Additional trip-specific info
          totalSeats: trip.totalSeats,
          bookedSeats: trip.bookedSeats,
          confirmedSeats: totalConfirmedSeats,
          totalBookings: trip.registeredUsers.length,
          confirmedBookings: confirmedBookings.length,
          pendingBookings: trip.registeredUsers.filter(u => u.paymentStatus === 'Pending').length,
          pricePerSeat: trip.pricePerSeat,
          
          // All registered users for detail view
          registeredUsers: trip.registeredUsers,
          
          createdAt: trip.createdAt,
          bookingDateTime: trip.startDateTime,
          description: trip.description,
          isPrivate: trip.isPrivate,
          privateOwner: trip.privateOwner,
          
          // Special flag for UI to know this needs different rendering
          isRecreationalTrip: true,
        };
      });

    // ✅ UPDATE THIS: Combine all bookings including recreational trips
    const allRides = [
      ...transformedAirportBookings,
      ...transformedCityToCityBookings,
      ...transformedRentACarBookings,
      ...transformedRecreationalTrips  // ← Add recreational trips
    ];

    // Sort by date (most recent first)
    allRides.sort((a, b) => new Date(b.bookingDateTime) - new Date(a.bookingDateTime));

    res.status(200).json({
      success: true,
      data: allRides,
      total: allRides.length
    });
  } catch (error) {
    console.error('Error fetching admin rides:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch rides',
      error: error.message
    });
  }
};

/**
 * Get available drivers for assignment/reassignment (excluding previously assigned drivers)
 * This endpoint is specifically for reassignment requests and manual assignments
 */
export const getAvailableDriversForRide = async (req, res) => {
  try {
    const { serviceType, rideId } = req.params;
    
    // Validate service type
    const validServiceTypes = ['airport', 'city-to-city', 'rent-a-car', 'recreational-trip'];
    if (!validServiceTypes.includes(serviceType)) {
      return res.status(400).json({ 
        message: 'Invalid service type',
        validTypes: validServiceTypes 
      });
    }

    // Map service type to booking model
    const bookingModels = {
      'airport': AirportBooking,
      'city-to-city': CityToCityBooking,
      'rent-a-car': RentACarBooking,
      'recreational-trip': RecreationalTrip,
    };

    const BookingModel = bookingModels[serviceType];
    if (!BookingModel) {
      return res.status(400).json({ message: 'Invalid service type' });
    }

    // Fetch the ride/booking
    const ride = await BookingModel.findById(rideId);
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Extract vehicle type from the ride
    const rideVehicleType = ride.vehicleType;
    if (!rideVehicleType) {
      return res.status(400).json({ message: 'Ride does not have a vehicle type specified' });
    }

    // ✅ Collect all previously assigned driver IDs
    const previouslyAssignedDriverIds = new Set();
    
    // Add current driver if exists
    if (ride.assignedDriver) {
      previouslyAssignedDriverIds.add(ride.assignedDriver.toString());
    }
    
    // Add all drivers from reassignment history
    if (ride.reassignmentHistory && Array.isArray(ride.reassignmentHistory)) {
      ride.reassignmentHistory.forEach((history) => {
        // Add old driver
        if (history.oldDriver?.driverId) {
          previouslyAssignedDriverIds.add(history.oldDriver.driverId.toString());
        }
        // Add new driver
        if (history.newDriver?.driverId) {
          previouslyAssignedDriverIds.add(history.newDriver.driverId.toString());
        }
      });
    }

    console.log(`🔍 Ride ${rideId} - Previously assigned drivers:`, Array.from(previouslyAssignedDriverIds));

    // Fetch all approved drivers
    const allDrivers = await driver
      .find({ 
        isApproved: true,
        isSuspended: false 
      })
      .populate({ path: 'vehicle', select: 'make model licensePlate type' })
      .select('fullName phoneNumber email picture vehicle')
      .lean();

    // Filter drivers by:
    // 1. Vehicle type matches the ride's vehicle type
    // 2. Driver has not been previously assigned to this ride
    const eligibleDrivers = allDrivers.filter((driverDoc) => {
      const driverId = driverDoc._id.toString();
      
      // Check if driver was previously assigned
      if (previouslyAssignedDriverIds.has(driverId)) {
        console.log(`🚫 Excluding driver ${driverDoc.fullName} - Previously assigned to this ride`);
        return false;
      }

      // Check vehicle type
      const driverVehicleType = 
        driverDoc.vehicle?.type || 
        driverDoc.vehicleType;

      if (!driverVehicleType) {
        console.log(`⚠️ Excluding driver ${driverDoc.fullName} - No vehicle type`);
        return false;
      }

      // Normalize and compare vehicle types (case-insensitive)
      const normalizedRideVehicleType = rideVehicleType.toLowerCase().trim();
      const normalizedDriverVehicleType = driverVehicleType.toLowerCase().trim();

      const matches = normalizedDriverVehicleType === normalizedRideVehicleType;
      
      if (!matches) {
        console.log(`❌ Excluding driver ${driverDoc.fullName} - Vehicle type "${driverVehicleType}" doesn't match ride type "${rideVehicleType}"`);
      } else {
        console.log(`✅ Including driver ${driverDoc.fullName} - Vehicle type matches`);
      }

      return matches;
    });

    console.log(`✅ Found ${eligibleDrivers.length} eligible drivers for ride ${rideId}`);

    res.status(200).json({
      success: true,
      message: 'Available drivers fetched successfully',
      data: eligibleDrivers,
      total: eligibleDrivers.length,
      metadata: {
        rideId,
        serviceType,
        requiredVehicleType: rideVehicleType,
        excludedDriverCount: previouslyAssignedDriverIds.size
      }
    });
  } catch (err) {
    console.error('getAvailableDriversForRide error:', err);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch available drivers',
      error: err.message 
    });
  }
};

/**
 * Get all customers (admin only)
 */
export const getAllCustomers = async (req, res) => {
  try {
    const customers = await customer
      .find()
      .select('fullName phoneNumber email picture createdAt twoFactorEnabled rideHistory savedLocations')
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: 'Customers fetched successfully',
      data: customers,
    });
  } catch (err) {
    console.error('getAllCustomers error:', err);
    res.status(500).json({ message: 'Failed to fetch customers' });
  }
};

/**
 * Get single customer by ID with ride history (admin only)
 */
export const getCustomerById = async (req, res) => {
  try {
    const { id } = req.params;

    const customerDoc = await customer.findById(id)
      .select('-password -phoneVerificationOTP -twoFactorSecret -resetToken');

    if (!customerDoc) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    // Fetch rides across all booking types for this customer
    const [airportRides, cityRides, rentRides] = await Promise.all([
      AirportBooking.find({ customer: id })
        .populate('assignedDriver', 'fullName picture phoneNumber')
        .select('status pickupLocation dropoffLocation finalFare payment createdAt')
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      CityToCityBooking.find({ customer: id })
        .populate('assignedDriver', 'fullName picture phoneNumber')
        .select('status originCity destinationCity finalFare payment createdAt')
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      RentACarBooking.find({ customer: id })
        .populate('assignedDriver', 'fullName picture phoneNumber')
        .select('status pickupLocation returnLocation finalFare payment createdAt')
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
    ]);

    // Normalize rides to a unified format
    const normalize = (rides, type) => rides.map(r => ({
      _id: r._id,
      type,
      route: type === 'airport'
        ? `${r.pickupLocation} → ${r.dropoffLocation}`
        : type === 'city-to-city'
        ? `${r.originCity} → ${r.destinationCity}`
        : `${r.pickupLocation} → ${r.returnLocation}`,
      status: r.status,
      amount: r.payment?.amount || r.finalFare || 0,
      driver: r.assignedDriver,
      createdAt: r.createdAt,
    }));

    const allRides = [
      ...normalize(airportRides, 'airport'),
      ...normalize(cityRides, 'city-to-city'),
      ...normalize(rentRides, 'rent-a-car'),
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const completedRides = allRides.filter(r => r.status === 'completed').length;
    const cancelledRides = allRides.filter(r => r.status === 'cancelled').length;
    const totalSpent = allRides
      .filter(r => r.status === 'completed')
      .reduce((sum, r) => sum + (r.amount || 0), 0);

    res.status(200).json({
      success: true,
      data: {
        ...customerDoc.toObject(),
        recentRides: allRides.slice(0, 10),
        stats: {
          totalRides: allRides.length,
          completedRides,
          cancelledRides,
          totalSpent: parseFloat(totalSpent.toFixed(2)),
          averageRideValue: completedRides > 0
            ? parseFloat((totalSpent / completedRides).toFixed(2))
            : 0,
        },
      },
    });
  } catch (err) {
    console.error('getCustomerById error:', err);
    res.status(500).json({ message: 'Failed to fetch customer details' });
  }
};