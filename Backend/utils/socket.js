import { Server as SocketIO } from 'socket.io';
import jwt from 'jsonwebtoken';
import { getRouteAndETA } from '../utils/routeAndETA.js';
import Booking from '../models/airportBookings.js';
import { CityToCityBooking } from '../models/cityToCityBooking.js';
import { RentACarBooking } from '../models/rentACarBooking.js';
import { RecreationalTrip } from '../models/recreationalTrip.js';

const bookingModels = {
  airport: Booking,
  cityToCity: CityToCityBooking,
  rentACar: RentACarBooking,
  recreational: RecreationalTrip,
};

let io = null;

/**
 * 🔌 Initialize Socket.io with authentication & role-based rooms
 */
export function initSocket(server, { corsOrigins = '*' } = {}) {
  if (io) return io;

  io = new SocketIO(server, {
    cors: {
      origin: corsOrigins || [
        'http://localhost:8080',
        'http://localhost:5173',
        'http://localhost:3000',
        'http://127.0.0.1:8080',
        'http://127.0.0.1:5173',
      ],
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization'],
    },
    pingTimeout: 60000,
    pingInterval: 25000,
    transports: ['websocket', 'polling'],
    allowEIO3: true,
  });

  // ✅ Authenticate user via JWT token or allow guest access
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      
      // If no token, allow connection but mark as guest
      if (!token) {
        console.log('⚠️ Guest connection (no token)');
        socket.user = { id: `guest_${socket.id}`, role: 'Guest' };
        return next();
      }

      try {
        const decoded = jwt.verify(token.replace('Bearer ', ''), process.env.JWT_SECRET);
        socket.user = { id: decoded.id, role: decoded.role };

        // Auto join user-specific rooms
        if (socket.user.role === 'Driver') socket.join(`driver_${socket.user.id}`);
        if (socket.user.role === 'Customer') socket.join(`customer_${socket.user.id}`);
        if (socket.user.role === 'Admin') socket.join(`admin_${socket.user.id}`);

        console.log(`✅ Authenticated user: ${socket.user.id} (${socket.user.role})`);
        return next();
      } catch (jwtError) {
        console.log('⚠️ Invalid token, connecting as guest:', jwtError.message);
        socket.user = { id: `guest_${socket.id}`, role: 'Guest' };
        return next();
      }
    } catch (err) {
      console.error('Socket auth error:', err.message);
      socket.user = { id: `guest_${socket.id}`, role: 'Guest' };
      return next();
    }
  });

  /**
   * 🎯 Connection event
   */
  io.on('connection', (socket) => {
    console.log(`✅ Socket connected: ${socket.id} user:${socket.user?.id} role:${socket.user?.role}`);

    // Send connection confirmation
    socket.emit('connected', { 
      socketId: socket.id, 
      user: socket.user,
      timestamp: new Date().toISOString() 
    });

    // 📦 Join booking room for real-time updates
    socket.on('joinBooking', ({ bookingId }) => {
      if (bookingId) {
        socket.join(`booking_${bookingId}`);
        console.log(`✅ Socket ${socket.id} joined booking_${bookingId}`);
        socket.emit('joinedBooking', { bookingId, timestamp: new Date().toISOString() });
      }
    });

    socket.on('leaveBooking', ({ bookingId }) => {
      if (bookingId) {
        socket.leave(`booking_${bookingId}`);
        console.log(`👋 Socket ${socket.id} left booking_${bookingId}`);
      }
    });

    /**
     * 🚗 Real-time driver location updates with dynamic polyline
     * ENHANCED: Now calculates route from driver to pickup OR driver to destination
     * depending on ride status
     */
    socket.on('driverLocationUpdate', async ({ bookingId, lat, lng, serviceType }) => {
      try {
        if (!bookingId || !lat || !lng || !serviceType) {
          console.log('❌ Invalid driverLocationUpdate payload');
          return;
        }

        const Model = bookingModels[serviceType];
        if (!Model) {
          console.log(`❌ Invalid service type: ${serviceType}`);
          return;
        }

        const booking = await Model.findById(bookingId);
        if (!booking) {
          console.log(`❌ Booking not found: ${bookingId}`);
          return;
        }

        // Update driver location
        booking.driverLocation = { lat, lng, lastUpdated: new Date() };

        let routePolyline = null;
        let eta = null;

        // 🔍 Determine destination based on ride status
        let destination = null;
        let routeType = null;

        if (booking.status === 'driver-assigned' || booking.status === 'confirmed') {
          // Driver hasn't picked up passenger yet → Route to pickup
          destination = booking.pickupCoords;
          routeType = 'driver-to-pickup';
          console.log('🚕 Calculating route: Driver → Pickup');
        } else if (booking.status === 'in-progress' || booking.status === 'ongoing' || booking.status === 'enroute') {
          // Passenger is in car → Route to destination
          destination = booking.dropoffCoords || booking.destinationCoords;
          routeType = 'driver-to-destination';
          console.log('🚕 Calculating route: Driver → Destination');
        }

        // 🗺️ Calculate route and ETA if destination is available
        if (destination?.lat && destination?.lng) {
          try {
            const route = await getRouteAndETA({ lat, lng }, destination);
            if (route) {
              eta = {
                distanceText: route.distanceText,
                durationText: route.durationText,
                distanceValue: route.distanceValue,
                durationValue: route.durationValue,
                lastUpdated: new Date(),
              };
              
              // Store polyline as array (will be sent to client as-is)
              routePolyline = route.polyline;
              
              console.log(`✅ Route calculated: ${route.distanceText}, ${route.durationText}`);
              console.log(`   Polyline points: ${routePolyline?.length || 0}`);
            }
          } catch (routeError) {
            console.warn(`⚠️ Route calculation failed for ${routeType}:`, routeError.message);
          }
        }

        // Update booking with new ETA
        if (eta) {
          booking.eta = eta;
        }

        // Save booking
        await booking.save();

        // 📡 Prepare payload for clients
        const payload = {
          bookingId: booking._id.toString(),
          driverId: socket.user.id,
          lat,
          lng,
          eta,
          customerId: booking.customer?.toString(),
          serviceType,
          timestamp: new Date().toISOString(),
          routePolyline, // Dynamic polyline from current location to target
          routeType, // 'driver-to-pickup' or 'driver-to-destination'
          status: booking.status,
        };

        console.log(`📍 Emitting driver location update for booking ${bookingId}`);
        console.log(`   Route type: ${routeType}`);
        console.log(`   Polyline points: ${routePolyline?.length || 0}`);

        // 🔔 Emit to all relevant rooms
        io.to(`booking_${bookingId}`).emit('driverLocation', payload);
        if (payload.customerId) {
          io.to(`customer_${payload.customerId}`).emit('driverLocation', payload);
        }
        if (booking.assignedDriver) {
          io.to(`driver_${booking.assignedDriver}`).emit('driverLocation', payload);
        }
        io.emit('adminDriverUpdate', payload); // admins receive all updates
      } catch (err) {
        console.error('❌ driverLocationUpdate error:', err.message);
        socket.emit('error', { message: 'Failed to update driver location', error: err.message });
      }
    });

    // Handle ping/pong for connection health
    socket.on('ping', () => {
      socket.emit('pong', { timestamp: new Date().toISOString() });
    });

    socket.on('disconnect', (reason) => {
      console.log(`❌ Socket disconnected: ${socket.id} reason: ${reason}`);
    });

    socket.on('error', (error) => {
      console.error(`❌ Socket error for ${socket.id}:`, error);
    });
  });

  console.log('✅ Socket.IO server initialized with dynamic polyline support');
  return io;
}

/**
 * 🌐 Retrieve existing io instance
 */
export function getIO() {
  if (!io) throw new Error('Socket.io not initialized. Call initSocket(server) first.');
  return io;
}

/**
 * 🚕 Emit full booking update (status, route, ETA, etc.)
 */
export function emitBookingUpdate(booking) {
  try {
    const ioLocal = getIO();
    
    // Parse routePolyline if it's a JSON string (from DB)
    let bookingData = booking.toObject ? booking.toObject() : booking;
    if (bookingData.routePolyline && typeof bookingData.routePolyline === 'string') {
      try {
        bookingData.routePolyline = JSON.parse(bookingData.routePolyline);
      } catch (e) {
        console.warn('Failed to parse routePolyline in emitBookingUpdate:', e);
      }
    }
    
    ioLocal.to(`booking_${booking._id}`).emit('bookingUpdated', bookingData);
    if (booking.assignedDriver) {
      ioLocal.to(`driver_${booking.assignedDriver}`).emit('bookingUpdated', bookingData);
    }
    if (booking.customer) {
      ioLocal.to(`customer_${booking.customer}`).emit('bookingUpdated', bookingData);
    }
    ioLocal.emit('adminBookingUpdate', bookingData);
  } catch (err) {
    console.error('emitBookingUpdate error:', err.message);
  }
}

/**
 * 🛰️ Emit driver location and ETA updates
 */
export function emitDriverLocation(bookingId, payload) {
  try {
    const ioLocal = getIO();
    ioLocal.to(`booking_${bookingId}`).emit('driverLocation', payload);
    if (payload.customerId) {
      ioLocal.to(`customer_${payload.customerId}`).emit('driverLocation', payload);
    }
    ioLocal.emit('adminDriverUpdate', payload);
  } catch (err) {
    console.error('emitDriverLocation error:', err.message);
  }
}

/**
 * 👨‍✈️ Emit to driver-specific room
 */
export function emitToDriver(driverId, event, payload) {
  try {
    const ioLocal = getIO();
    ioLocal.to(`driver_${driverId}`).emit(event, payload);
  } catch (err) {
    console.error('emitToDriver error:', err.message);
  }
}

/**
 * 👤 Emit to customer-specific room
 */
export function emitToCustomer(customerId, event, payload) {
  try {
    const ioLocal = getIO();
    ioLocal.to(`customer_${customerId}`).emit(event, payload);
  } catch (err) {
    console.error('emitToCustomer error:', err.message);
  }
}