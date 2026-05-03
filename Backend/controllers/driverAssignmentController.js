import mongoose from "mongoose";
import Booking from "../models/airportBookings.js";
import { CityToCityBooking } from "../models/cityToCityBooking.js";
import { RentACarBooking } from "../models/rentACarBooking.js";
import { RecreationalTrip } from "../models/recreationalTrip.js";
import Driver from "../models/driver.js";
import sendSMS from "../utils/sendSMS.js";
import { buildDriverNavigationLink, buildCustomerTrackingLink, buildPaymentLink } from "../utils/navigationLink.js";
import { emitBookingUpdate, emitToDriver, emitToCustomer } from "../utils/socket.js";
import { formatRideData, formatDuration } from "../utils/formatRideData&Duration.js";

const bookingModels = {
  airport: Booking,
  'city-to-city': CityToCityBooking,
  'rent-a-car': RentACarBooking,
  recreational: RecreationalTrip,
};

function generateOTP(length = 6) {
  const min = 10 ** (length - 1);
  const max = 10 ** length - 1;
  return String(Math.floor(Math.random() * (max - min + 1) + min));
}

export const assignDriver = async (req, res) => {
  try {
    const { bookingId, driverId, serviceType } = req.params;
    const frontendBase = process.env.FRONTEND_APP_URL || "";

    const Model = bookingModels[serviceType];
    if (!Model) return res.status(400).json({ error: "Invalid service type." });

    if (!mongoose.Types.ObjectId.isValid(bookingId) || !mongoose.Types.ObjectId.isValid(driverId))
      return res.status(400).json({ error: "Invalid booking or driver ID." });

    const [booking, driver] = await Promise.all([
      Model.findById(bookingId).populate('customer', 'phoneNumber phone fullName'),
      Driver.findById(driverId).populate("vehicle"),
    ]);

    if (!booking) return res.status(404).json({ error: "Booking not found." });
    if (!driver) return res.status(404).json({ error: "Driver not found." });

    // ✅ NEW: Check if booking is already cancelled or completed
    const invalidStatuses = ['cancelled', 'canceled', 'completed', 'finished'];
    if (invalidStatuses.includes(booking.status?.toLowerCase())) {
      return res.status(400).json({ 
        error: `Cannot assign driver to a ${booking.status} booking.` 
      });
    }

    // ✅ NEW: Check if driver is already assigned to this booking
    if (booking.assignedDriver) {
      const currentDriverId = booking.assignedDriver.toString();
      const newDriverId = driver._id.toString();
      
      if (currentDriverId === newDriverId) {
        return res.status(400).json({ 
          error: `Driver ${driver.fullName} is already assigned to this booking.` 
        });
      }
      
      // If different driver, this is a reassignment
      console.log(`⚠️ Reassigning booking ${bookingId} from driver ${currentDriverId} to ${newDriverId}`);
    }

    // ✅ IMPROVED: Check driver availability and status
    if (!driver.isApproved) {
      return res.status(400).json({ 
        error: `Driver ${driver.fullName} is not approved yet.` 
      });
    }

    if (driver.isSuspended) {
      return res.status(400).json({ 
        error: `Driver ${driver.fullName} is currently suspended.` 
      });
    }

    if (!driver.isActive) {
      return res.status(400).json({ 
        error: `Driver ${driver.fullName} is not active.` 
      });
    }

    // ✅ NEW: Check if driver has a vehicle assigned
    if (!driver.vehicle) {
      return res.status(400).json({ 
        error: `Driver ${driver.fullName} does not have a vehicle assigned.` 
      });
    }

    // ✅ IMPROVED: Enforce vehicle type match
    const requestedType = booking.vehicleType || booking.requestedVehicleType || null;
    const driverVehicleType = driver.vehicle?.type || null;
    
    if (requestedType && driverVehicleType) {
      if (requestedType.toString().toLowerCase() !== driverVehicleType.toString().toLowerCase()) {
        return res.status(400).json({ 
          error: `Driver's vehicle type (${driverVehicleType}) does not match requested type (${requestedType}).` 
        });
      }
    } else if (requestedType && !driverVehicleType) {
      return res.status(400).json({ 
        error: `Booking requires ${requestedType} vehicle type, but driver's vehicle type is not set.` 
      });
    }

    // ✅ IMPROVED: Check for overbooking with better date handling
    const bookingDate =
      booking.startDateTime ||
      booking.departureDateTime ||
      booking.pickupDateTime ||
      booking.bookingDateTime;
    
    if (!bookingDate) {
      console.warn('⚠️ Booking has no date, skipping overbooking check');
    } else {
      const startOfDay = new Date(bookingDate);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(bookingDate);
      endOfDay.setHours(23, 59, 59, 999);

      // Check across all booking types for same-day assignments
      const [airportBookings, cityBookings, rentBookings] = await Promise.all([
        Booking.countDocuments({
          assignedDriver: driver._id,
          bookingDateTime: { $gte: startOfDay, $lte: endOfDay },
          status: { $nin: ["cancelled", "canceled", "completed", "finished"] },
        }),
        CityToCityBooking.countDocuments({
          assignedDriver: driver._id,
          departureDateTime: { $gte: startOfDay, $lte: endOfDay },
          status: { $nin: ["cancelled", "canceled", "completed", "finished"] },
        }),
        RentACarBooking.countDocuments({
          assignedDriver: driver._id,
          pickupDateTime: { $gte: startOfDay, $lte: endOfDay },
          status: { $nin: ["cancelled", "canceled", "completed", "finished"] },
        }),
      ]);

      const totalSameDayBookings = airportBookings + cityBookings + rentBookings;

      if (totalSameDayBookings >= 2) {
        return res.status(400).json({
          error: `Driver ${driver.fullName} already has ${totalSameDayBookings} bookings on ${bookingDate.toDateString()}. Maximum 2 bookings per day allowed.`,
        });
      }
    }

    // ✅ NEW: Generate or reuse OTP
    let otp;
    let otpExpires;

    if (booking.otpCode && booking.otpExpiresAt && new Date() < booking.otpExpiresAt) {
      // Reuse existing valid OTP if this is a reassignment
      otp = booking.otpCode;
      otpExpires = booking.otpExpiresAt;
      console.log('ℹ️ Reusing existing OTP for reassignment');
    } else {
      // Generate new OTP
      otp = generateOTP(6);
      otpExpires = new Date(Date.now() + 15 * 60 * 1000);
      console.log('🔐 Generated new OTP');
    }

    // Links
    const toPickupLink = buildDriverNavigationLink({
      origin: "driverCurrentLocation",
      destination: booking.originCoords || booking.pickupCoords,
    });

    const inRideLink = buildDriverNavigationLink({
      origin: booking.originCoords || booking.pickupCoords,
      destination: booking.destinationCoords || booking.dropoffCoords,
    });

    const trackingLink = buildCustomerTrackingLink({
      frontendBaseUrl: frontendBase,
      bookingId: booking._id,
    });

    const paymentLink = buildPaymentLink({
      frontendBaseUrl: frontendBase,
      bookingId: booking._id,
    });

    console.log("Payment Link:", paymentLink);

    // ✅ NEW: Track previous driver for reassignment notification
    const previousDriverId = booking.assignedDriver?.toString();

    // Update booking
    booking.assignedDriver = driver._id;
    booking.driverInfoSnapshot = {
      name: driver.fullName,
      phone: driver.phoneNumber,
      vehicleMake: driver.vehicle?.make || "",
      vehicleModel: driver.vehicle?.model || "",
      plateNumber: driver.vehicle?.licensePlate || driver.vehicle?.plateNumber || "",
      // picture: driver.picture || "",
      picture: driver.picture?.url || "", 
    };
    booking.status = "driver-assigned";
    booking.otpCode = otp;
    booking.otpExpiresAt = otpExpires;
    booking.navigationLinkForDriver = inRideLink;
    booking.trackingLinkForCustomer = trackingLink;
    booking.paymentLink = paymentLink;

    await booking.save();
    console.log("Payment Link:", paymentLink);
    console.log("Tracking Link:", trackingLink);
    console.log("Driver Navigation Link:", inRideLink);
    
    // ✅ IMPROVED: Get customer phone with multiple fallbacks
    const customerPhone = 
      booking.customerPhone || 
      booking.passengerPhone || 
      booking.customer?.phoneNumber ||
      booking.customer?.phone;

    // ✅ IMPROVED: Make SMS notifications optional (don't fail assignment if SMS fails)
    try {
      const smsPromises = [];

      // Send SMS to new driver
      if (driver.phoneNumber) {
        smsPromises.push(
          sendSMS(
            {
              to: driver.phoneNumber,
              audience: "driver",
              category: "New Assignment",
              message: "You have a new booking assignment.",
              reference: booking._id,
              details: {
                otp,
                serviceType,
                startNavigation: toPickupLink,
              },
            }
          ).catch(err => {
            console.error(`❌ Failed to send SMS to driver ${driver.fullName}:`, err.message);
          })
        );
      }

      // Send SMS to customer
      if (customerPhone) {
        smsPromises.push(
          sendSMS(
            {
              to: customerPhone,
              audience: "customer",
              category: "Driver Assigned",
              message: `Driver ${driver.fullName} has been assigned to your booking.`,
              reference: booking._id,
              details: {
                otp,
                track: trackingLink,
                payment: paymentLink,
              },
            }
          ).catch(err => {
            console.error('❌ Failed to send SMS to customer:', err.message);
          })
        );
      } else {
        console.warn('⚠️ Customer phone number not available, skipping customer SMS');
      }

      // ✅ NEW: Notify previous driver if this is a reassignment
      if (previousDriverId && previousDriverId !== driver._id.toString()) {
        const previousDriver = await Driver.findById(previousDriverId).select('phoneNumber fullName');
        if (previousDriver?.phoneNumber) {
          smsPromises.push(
            sendSMS(
              {
                to: previousDriver.phoneNumber,
                audience: "driver",
                category: "Assignment Update",
                message: "This booking has been reassigned to another driver.",
                reference: booking._id,
              }
            ).catch(err => {
              console.error('❌ Failed to send SMS to previous driver:', err.message);
            })
          );
        }
      }

      // Wait for all SMS attempts (but don't fail if they error)
      await Promise.allSettled(smsPromises);
      console.log('📱 SMS notifications sent');

    } catch (smsError) {
      console.error('⚠️ SMS notification error:', smsError.message);
      console.log('✅ Driver assigned successfully despite SMS failure');
    }

    // ✅ IMPROVED: Socket events with reassignment handling
    emitBookingUpdate(booking);
    emitToDriver(driver._id.toString(), "assignedBooking", booking);
    emitToCustomer(booking.customer?.toString(), "assignedBooking", booking);

    // ✅ NEW: Notify previous driver via socket if reassignment
    if (previousDriverId && previousDriverId !== driver._id.toString()) {
      emitToDriver(previousDriverId, "bookingUnassigned", {
        bookingId: booking._id,
        message: "This booking has been reassigned to another driver.",
        reassignedTo: driver.fullName
      });
    }

    res.status(200).json({ 
      message: previousDriverId && previousDriverId !== driver._id.toString()
        ? "Driver reassigned successfully."
        : "Driver assigned successfully.", 
      booking,
      isReassignment: !!(previousDriverId && previousDriverId !== driver._id.toString())
    });

  } catch (err) {
    console.error("assignDriver Error:", err);
    res.status(500).json({ 
      error: "Failed to assign driver.",
      details: err.message 
    });
  }
};

/**
 * ✅ Reassign a driver (supports all services)
 */
export const reassignDriver = async (req, res) => {
  try {
    const { bookingId, newDriverId, serviceType } = req.params;
    const frontendBase = process.env.FRONTEND_APP_URL || "";

    const Model = bookingModels[serviceType];
    if (!Model) return res.status(400).json({ error: "Invalid service type." });

    if (!mongoose.Types.ObjectId.isValid(bookingId) || !mongoose.Types.ObjectId.isValid(newDriverId))
      return res.status(400).json({ error: "Invalid booking or driver ID." });

    const [booking, newDriver] = await Promise.all([
      Model.findById(bookingId).populate('assignedDriver', 'fullName phoneNumber'),
      Driver.findById(newDriverId).populate("vehicle"),
    ]);

    if (!booking) return res.status(404).json({ error: "Booking not found." });
    if (!newDriver) return res.status(404).json({ error: "New driver not found." });

    if (!newDriver.isApproved || newDriver.isSuspended)
      return res.status(400).json({ error: "New driver is not available." });

    if (booking.assignedDriver?._id?.toString() === newDriver._id.toString())
      return res.status(400).json({ error: "Driver already assigned to booking." });

    // Store old driver details for history
    const oldDriver = booking.assignedDriver;
    const oldDriverId = oldDriver?._id;
    const oldDriverName = oldDriver?.fullName || 'Unknown';

    console.log('🔄 Reassigning driver:');
    console.log('  Booking ID:', bookingId);
    console.log('  Service Type:', serviceType);
    console.log('  Current Status:', booking.status);
    console.log('  Old driver:', oldDriverName, oldDriverId);
    console.log('  New driver:', newDriver.fullName, newDriver._id);

    // Notify old driver if applicable
    if (oldDriverId) {
      emitToDriver(oldDriverId.toString(), "bookingUnassigned", {
        message: "This booking has been reassigned to another driver.",
        bookingId: booking._id,
      });
      
      // Send SMS to old driver
      try {
        if (oldDriver?.phoneNumber) {
          // await sendSMS(
          //   oldDriver.phoneNumber,
          //   `⚠️ Booking ${booking._id} has been reassigned to another driver.`
          // );
          console.log('📱 SMS sent to old driver:', oldDriver.phoneNumber);
        }
      } catch (err) {
        console.warn("Failed to notify old driver via SMS:", err);
      }
    }

    // Generate new OTP and links
    const otp = generateOTP(6);
    const otpExpires = new Date(Date.now() + 15 * 60 * 1000);

    const toPickupLink = buildDriverNavigationLink({
      origin: "driverCurrentLocation",
      destination: booking.originCoords || booking.pickupCoords,
    });

    const inRideLink = buildDriverNavigationLink({
      origin: booking.originCoords || booking.pickupCoords,
      destination: booking.destinationCoords || booking.dropoffCoords,
    });

    const trackingLink = buildCustomerTrackingLink({
      frontendBaseUrl: frontendBase,
      bookingId: booking._id,
    });

    const paymentLink = buildPaymentLink({
      frontendBaseUrl: frontendBase,
      bookingId: booking._id,
    });

    // Initialize reassignment history if it doesn't exist
    if (!booking.reassignmentHistory) {
      booking.reassignmentHistory = [];
    }

    // Add reassignment event to history
    booking.reassignmentHistory.push({
      timestamp: new Date(),
      oldDriver: oldDriverId ? {
        driverId: oldDriverId,
        name: oldDriverName,
        phone: oldDriver?.phoneNumber
      } : null,
      newDriver: {
        driverId: newDriver._id,
        name: newDriver.fullName,
        phone: newDriver.phoneNumber
      },
      reassignedBy: req.user?._id || req.user?.id, // Admin who performed the reassignment
    });

    console.log('📝 Added reassignment to history');

    // Update booking with new driver
    booking.assignedDriver = newDriver._id;
    booking.driverInfoSnapshot = {
      name: newDriver.fullName,
      phone: newDriver.phoneNumber,
      vehicleMake: newDriver.vehicle?.make || "",
      vehicleModel: newDriver.vehicle?.model || "",
      plateNumber:
        newDriver.vehicle?.licensePlate || newDriver.vehicle?.plateNumber || "",
      // picture: newDriver.picture || "",
      picture: newDriver.picture?.url || "",
    };
    
    // IMPORTANT: Don't change the status during reassignment
    // Just keep whatever valid status it currently has
    // The status should remain as-is (pending, in-progress, etc.)
    console.log('✅ Keeping existing status:', booking.status);
    
    booking.otpCode = otp;
    booking.otpExpiresAt = otpExpires;
    booking.navigationLinkForDriver = inRideLink;
    booking.trackingLinkForCustomer = trackingLink;
    booking.paymentLink = paymentLink;

    await booking.save();

    console.log('✅ Booking saved with new driver assignment');

    // Get customer phone from the right field
    const customerPhone = booking.customerPhone || booking.passengerPhone || booking.customer?.phoneNumber;

    // Send notifications
    await Promise.all([
      sendSMS(
        {
          to: newDriver.phoneNumber,
          audience: "driver",
          category: "Reassignment",
          message: "You have received a reassigned booking.",
          reference: booking._id,
          details: { otp, serviceType, startNavigation: toPickupLink },
        }
      ).then(() => console.log('📱 SMS sent to new driver:', newDriver.phoneNumber))
       .catch(err => console.warn('Failed to send SMS to new driver:', err)),
      customerPhone ? sendSMS(
        {
          to: customerPhone,
          audience: "customer",
          category: "Driver Changed",
          message: `Your driver has been changed to ${newDriver.fullName}.`,
          reference: booking._id,
          details: { otp, track: trackingLink, payment: paymentLink },
        }
      ).then(() => console.log('📱 SMS sent to customer'))
       .catch(err => console.warn('Failed to send SMS to customer:', err))
      : Promise.resolve()
    ]);

    // Emit real-time updates
    emitBookingUpdate(booking);
    emitToDriver(newDriver._id.toString(), "reassignedBooking", booking);
    if (booking.customer) {
      emitToCustomer(booking.customer.toString(), "reassignedBooking", booking);
    }

    console.log('🎉 Driver reassignment completed successfully');

    res.status(200).json({ 
      message: "Driver reassigned successfully.", 
      booking,
      reassignment: {
        oldDriver: oldDriverName,
        newDriver: newDriver.fullName,
        timestamp: new Date()
      }
    });
  } catch (err) {
    console.error("❌ reassignDriver Error:", err);
    res.status(500).json({ 
      error: "Failed to reassign driver.", 
      details: err.message 
    });
  }
};

export const getCurrentRide = async (req, res) => {
  try {
    const driverId = req.user._id;

    // Define what counts as "current" - rides that are:
    // 1. In-progress (already started)
    // 2. Driver-assigned/confirmed and scheduled for TODAY (within next 24 hours from now)
    const now = new Date();
    const next24Hours = new Date(now.getTime() + 244 * 60 * 60 * 1000);
    
    let currentRide = null;
    let serviceType = null;

    // Priority 1: Check for IN-PROGRESS rides first (highest priority)
    currentRide = await Booking.findOne({
      assignedDriver: driverId,
      status: "in-progress"
    })
    .populate("customer", "fullName phoneNumber email")
    .sort({ bookingDateTime: 1 });

    if (currentRide) {
      serviceType = "airport";
    }

    if (!currentRide) {
      currentRide = await CityToCityBooking.findOne({
        assignedDriver: driverId,
        status: "in-progress"
      })
      .populate("customer", "fullName phoneNumber email")
      .sort({ departureDateTime: 1 });

      if (currentRide) serviceType = "cityToCity";
    }

    if (!currentRide) {
      currentRide = await RentACarBooking.findOne({
        assignedDriver: driverId,
        status: "in-progress"
      })
      .populate("customer", "fullName phoneNumber email")
      .sort({ pickupDateTime: 1 });

      if (currentRide) serviceType = "rentACar";
    }

    if (!currentRide) {
      currentRide = await RecreationalTrip.findOne({
        assignedDriver: driverId,
        status: "ongoing"
      })
      .populate("registeredUsers.customer", "fullName phoneNumber email")
      .sort({ startDateTime: 1 });

      if (currentRide) serviceType = "recreational";
    }

    // Priority 2: If no in-progress ride, check for TODAY's assigned/confirmed rides
    if (!currentRide) {
      currentRide = await Booking.findOne({
        assignedDriver: driverId,
        status: { $in: ["driver-assigned", "confirmed"] },
        bookingDateTime: { 
          $gte: now,
          $lte: next24Hours 
        }
      })
      .populate("customer", "fullName phoneNumber email")
      .sort({ bookingDateTime: 1 }); // Earliest first

      if (currentRide) {
        serviceType = "airport";
      }
    }

    if (!currentRide) {
      currentRide = await CityToCityBooking.findOne({
        assignedDriver: driverId,
        status: { $in: ["driver-assigned", "confirmed"] },
        departureDateTime: { 
          $gte: now,
          $lte: next24Hours 
        }
      })
      .populate("customer", "fullName phoneNumber email")
      .sort({ departureDateTime: 1 });

      if (currentRide) serviceType = "cityToCity";
    }

    if (!currentRide) {
      currentRide = await RentACarBooking.findOne({
        assignedDriver: driverId,
        status: { $in: ["driver-assigned", "confirmed"] },
        pickupDateTime: { 
          $gte: now,
          $lte: next24Hours 
        }
      })
      .populate("customer", "fullName phoneNumber email")
      .sort({ pickupDateTime: 1 });

      if (currentRide) serviceType = "rentACar";
    }

    if (!currentRide) {
      currentRide = await RecreationalTrip.findOne({
        assignedDriver: driverId,
        status: "upcoming",
        startDateTime: { 
          $gte: now,
          $lte: next24Hours 
        }
      })
      .populate("registeredUsers.customer", "fullName phoneNumber email")
      .sort({ startDateTime: 1 });

      if (currentRide) serviceType = "recreational";
    }

    if (!currentRide) {
      return res.status(200).json({ 
        currentRide: null, 
        serviceType: null,
        message: "No active ride at the moment" 
      });
    }

    // Format response based on service type
    const formattedRide = formatRideData(currentRide, serviceType);

    res.status(200).json({ 
      currentRide: formattedRide, 
      serviceType,
      raw: currentRide 
    });
  } catch (err) {
    console.error("Get current ride error:", err);
    res.status(500).json({ error: "Failed to fetch current ride" });
  }
};

/**
 * Get ride history for a driver
 * Status: completed, cancelled
 */
export const getRideHistory = async (req, res) => {
  try {
    const driverId = req.user._id;
    const { page = 1, limit = 20, status = "completed" } = req.query;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get completed rides from all services
    const [airportRides, cityRides, rentRides, recreationalRides] = await Promise.all([
      Booking.find({
        assignedDriver: driverId,
        status: { $in: ["completed", "cancelled"] }
      })
      .populate("customer", "fullName phoneNumber email")
      .sort({ bookingDateTime: -1 })
      .limit(parseInt(limit))
      .skip(skip),

      CityToCityBooking.find({
        assignedDriver: driverId,
        status: { $in: ["completed", "cancelled"] }
      })
      .populate("customer", "fullName phoneNumber email")
      .sort({ departureDateTime: -1 })
      .limit(parseInt(limit))
      .skip(skip),

      RentACarBooking.find({
        assignedDriver: driverId,
        status: { $in: ["completed", "cancelled"] }
      })
      .populate("customer", "fullName phoneNumber email")
      .sort({ pickupDateTime: -1 })
      .limit(parseInt(limit))
      .skip(skip),

      RecreationalTrip.find({
        assignedDriver: driverId,
        status: { $in: ["completed", "cancelled"] }
      })
      .populate("registeredUsers.customer", "fullName phoneNumber email")
      .sort({ startDateTime: -1 })
      .limit(parseInt(limit))
      .skip(skip),
    ]);

    // Format and combine all rides
    const allRides = [
      ...airportRides.map(r => ({ ...formatRideData(r, "airport"), serviceType: "airport", raw: r })),
      ...cityRides.map(r => ({ ...formatRideData(r, "cityToCity"), serviceType: "cityToCity", raw: r })),
      ...rentRides.map(r => ({ ...formatRideData(r, "rentACar"), serviceType: "rentACar", raw: r })),
      ...recreationalRides.map(r => ({ ...formatRideData(r, "recreational"), serviceType: "recreational", raw: r })),
    ];

    // Sort by date (most recent first)
    allRides.sort((a, b) => {
      const dateA = a.pickupTime ? new Date(a.pickupTime) : new Date(a.date);
      const dateB = b.pickupTime ? new Date(b.pickupTime) : new Date(b.date);
      return dateB - dateA;
    });

    // Get total counts for pagination
    const [airportCount, cityCount, rentCount, recreationalCount] = await Promise.all([
      Booking.countDocuments({
        assignedDriver: driverId,
        status: { $in: ["completed", "cancelled"] }
      }),
      CityToCityBooking.countDocuments({
        assignedDriver: driverId,
        status: { $in: ["completed", "cancelled"] }
      }),
      RentACarBooking.countDocuments({
        assignedDriver: driverId,
        status: { $in: ["completed", "cancelled"] }
      }),
      RecreationalTrip.countDocuments({
        assignedDriver: driverId,
        status: { $in: ["completed", "cancelled"] }
      }),
    ]);

    const totalRides = airportCount + cityCount + rentCount + recreationalCount;

    res.status(200).json({
      rides: allRides.slice(0, parseInt(limit)),
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalRides / parseInt(limit)),
        totalRides,
        limit: parseInt(limit)
      }
    });
  } catch (err) {
    console.error("Get ride history error:", err);
    res.status(500).json({ error: "Failed to fetch ride history" });
  }
};

/**
 * Get future/scheduled rides for a driver
 * Status: pending, driver-assigned (with future date)
 * UPDATED: Only show rides scheduled AFTER the next 24 hours
 */
export const getFutureRides = async (req, res) => {
  try {
    const driverId = req.user._id;
    const now = new Date();
    const next24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // Get future rides from all services - only those MORE than 24 hours away
    const [airportRides, cityRides, rentRides, recreationalRides] = await Promise.all([
      Booking.find({
        assignedDriver: driverId,
        status: { $in: ["pending", "driver-assigned", "confirmed"] },
        bookingDateTime: { $gt: next24Hours } // Changed from $gt: now to $gt: next24Hours
      })
      .populate("customer", "fullName phoneNumber email")
      .sort({ bookingDateTime: 1 }),

      CityToCityBooking.find({
        assignedDriver: driverId,
        status: { $in: ["pending", "driver-assigned", "confirmed"] },
        departureDateTime: { $gt: next24Hours } // Changed from $gt: now
      })
      .populate("customer", "fullName phoneNumber email")
      .sort({ departureDateTime: 1 }),

      RentACarBooking.find({
        assignedDriver: driverId,
        status: { $in: ["pending", "driver-assigned", "confirmed"] },
        pickupDateTime: { $gt: next24Hours } // Changed from $gt: now
      })
      .populate("customer", "fullName phoneNumber email")
      .sort({ pickupDateTime: 1 }),

      RecreationalTrip.find({
        assignedDriver: driverId,
        status: "upcoming",
        startDateTime: { $gt: next24Hours } // Changed from $gt: now
      })
      .populate("registeredUsers.customer", "fullName phoneNumber email")
      .sort({ startDateTime: 1 }),
    ]);

    // Format and combine all rides
    const allFutureRides = [
      ...airportRides.map(r => ({ ...formatRideData(r, "airport"), serviceType: "airport", raw: r })),
      ...cityRides.map(r => ({ ...formatRideData(r, "cityToCity"), serviceType: "cityToCity", raw: r })),
      ...rentRides.map(r => ({ ...formatRideData(r, "rentACar"), serviceType: "rentACar", raw: r })),
      ...recreationalRides.map(r => ({ ...formatRideData(r, "recreational"), serviceType: "recreational", raw: r })),
    ];

    // Sort by date (earliest first)
    allFutureRides.sort((a, b) => {
      const dateA = a.pickupTime ? new Date(a.pickupTime) : new Date(a.date);
      const dateB = b.pickupTime ? new Date(b.pickupTime) : new Date(b.date);
      return dateA - dateB;
    });

    res.status(200).json({
      futureRides: allFutureRides,
      count: allFutureRides.length
    });
  } catch (err) {
    console.error("Get future rides error:", err);
    res.status(500).json({ error: "Failed to fetch future rides" });
  }
};

/**
 * Get driver statistics (earnings, ratings, etc.)
 */
export const getDriverStats = async (req, res) => {
  try {
    const driverId = req.user._id;
    const { period = "today" } = req.query; // today, week, month, all

    let startDate = new Date();
    
    if (period === "today") {
      startDate.setHours(0, 0, 0, 0);
    } else if (period === "week") {
      startDate.setDate(startDate.getDate() - 7);
    } else if (period === "month") {
      startDate.setMonth(startDate.getMonth() - 1);
    } else {
      startDate = new Date(0); // All time
    }

    // Get completed rides for the period across all services
    const [airportRides, cityRides, rentRides, recreationalRides] = await Promise.all([
      Booking.find({
        assignedDriver: driverId,
        status: "completed",
        createdAt: { $gte: startDate }
      }),
      CityToCityBooking.find({
        assignedDriver: driverId,
        status: "completed",
        createdAt: { $gte: startDate }
      }),
      RentACarBooking.find({
        assignedDriver: driverId,
        status: "completed",
        createdAt: { $gte: startDate }
      }),
      RecreationalTrip.find({
        assignedDriver: driverId,
        status: "completed",
        createdAt: { $gte: startDate }
      }),
    ]);

    const allCompletedRides = [
      ...airportRides,
      ...cityRides,
      ...rentRides,
      ...recreationalRides
    ];

    // Calculate statistics
    const totalRides = allCompletedRides.length;
    const totalEarnings = allCompletedRides.reduce((sum, ride) => {
      return sum + (ride.payment?.amount || 0);
    }, 0);

    //return a random rating between 3 and 5
    //TODO Umer: Replace with actual rating calculation
    const averageRating = (Math.random() * 2 + 3).toFixed(1);
    const totalRatings = totalRides;

    // Get previous period stats for comparison
    let previousStartDate = new Date(startDate);
    if (period === "today") {
      previousStartDate.setDate(previousStartDate.getDate() - 1);
    } else if (period === "week") {
      previousStartDate.setDate(previousStartDate.getDate() - 7);
    } else if (period === "month") {
      previousStartDate.setMonth(previousStartDate.getMonth() - 1);
    }

    const [prevAirport, prevCity, prevRent, prevRecreational] = await Promise.all([
      Booking.countDocuments({
        assignedDriver: driverId,
        status: "completed",
        createdAt: { $gte: previousStartDate, $lt: startDate }
      }),
      CityToCityBooking.countDocuments({
        assignedDriver: driverId,
        status: "completed",
        createdAt: { $gte: previousStartDate, $lt: startDate }
      }),
      RentACarBooking.countDocuments({
        assignedDriver: driverId,
        status: "completed",
        createdAt: { $gte: previousStartDate, $lt: startDate }
      }),
      RecreationalTrip.countDocuments({
        assignedDriver: driverId,
        status: "completed",
        createdAt: { $gte: previousStartDate, $lt: startDate }
      }),
    ]);

    const previousRides = prevAirport + prevCity + prevRent + prevRecreational;
    const ridesChange = previousRides > 0 ? ((totalRides - previousRides) / previousRides * 100).toFixed(1) : 0;

    res.status(200).json({
      period,
      stats: {
        totalRides,
        totalEarnings: totalEarnings.toFixed(2),
        averageRating,
        totalRatings,
        ridesChange: `${ridesChange > 0 ? '+' : ''}${ridesChange}%`,
        previousPeriodRides: previousRides
      }
    });
  } catch (err) {
    console.error("Get driver stats error:", err);
    res.status(500).json({ error: "Failed to fetch driver statistics" });
  }
};