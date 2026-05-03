import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { AlertCircle, MapPin, Phone, Car, Clock, ArrowLeft, Wifi, WifiOff } from 'lucide-react';
import axios from 'axios';
import { useToast } from '@/hooks/use-toast';
import {
  appCardSurface,
  appHeaderBar,
  appHeaderBarInner,
  appPageBackground,
  appPageBody,
} from '@/lib/app-shell';
import { io, Socket } from 'socket.io-client';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet default marker icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface DriverInfo {
  _id: string;
  fullName: string;
  phoneNumber: string;
  picture?: string;
  rating?: number;
  vehicle?: {
    make: string;
    model: string;
    licensePlate: string;
  };
}

interface CustomerInfo {
  _id: string;
  fullName: string;
  phoneNumber: string;
  email?: string;
  picture?: string;
}

interface BookingData {
  _id: string;
  pickupLocation: string;
  dropoffLocation: string;
  status: string;
  driverLocation?: {
    lat: number;
    lng: number;
    lastUpdated: Date;
  };
  assignedDriver?: DriverInfo;
  customer?: CustomerInfo;
  vehicleType?: string;
  eta?: {
    durationText: string;
    distanceText: string;
    durationValue?: number;
    distanceValue?: number;
  };
  serviceType?: string;
  pickupCoords?: {
    lat: number;
    lng: number;
  };
  dropoffCoords?: {
    lat: number;
    lng: number;
  };
  routePolyline?: string | [number, number][];
}

interface DriverLocationUpdate {
  bookingId: string;
  lat: number;
  lng: number;
  eta?: {
    durationText: string;
    distanceText: string;
    durationValue?: number;
    distanceValue?: number;
  };
  routePolyline?: [number, number][];
  routeType?: 'driver-to-pickup' | 'driver-to-destination';
}

export default function TrackBookingPage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [booking, setBooking] = useState<BookingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const driverMarkerRef = useRef<L.Marker | null>(null);
  const pickupMarkerRef = useRef<L.Marker | null>(null);
  const dropoffMarkerRef = useRef<L.Marker | null>(null);
  const dynamicRouteLayerRef = useRef<L.Polyline | null>(null);
  const staticRouteLayerRef = useRef<L.Polyline | null>(null);
  const socketRef = useRef<Socket | null>(null);

  // NEW: Track last route calculation to prevent unnecessary recalculations
  const lastRouteCalculationRef = useRef<{
    driverLat: number;
    driverLng: number;
    status: string;
    timestamp: number;
    routeType: 'driver-to-pickup' | 'driver-to-destination';
  } | null>(null);

  const [currentRouteType, setCurrentRouteType] = useState<'driver-to-pickup' | 'driver-to-destination' | null>(null);

  const baseURL = (import.meta as any).env?.VITE_API_BASE || 'http://localhost:5000';
  const socketURL = (import.meta as any).env?.VITE_SOCKET_URL || baseURL;

  // Configuration constants
  const ROUTE_CALCULATION_DEBOUNCE = 5000; // Only recalculate every 5 seconds
  const MIN_DISTANCE_CHANGE = 0.0005; // Roughly 50 meters in lat/lng

  // Helper function to check if ride is in progress
  const isRideInProgress = (status: string) => {
    const normalizedStatus = status?.toLowerCase();
    return normalizedStatus === 'in-progress' || 
           normalizedStatus === 'ongoing' || 
           normalizedStatus === 'enroute';
  };

  // Helper function to check if ride is pre-start (driver assigned but not started)
  const isRidePreStart = (status: string) => {
    const normalizedStatus = status?.toLowerCase();
    return normalizedStatus === 'pending' ||
           normalizedStatus === 'estimated' ||
           normalizedStatus === 'confirmed' || 
           normalizedStatus === 'driver-assigned' || 
           normalizedStatus === 'assigned';
  };

  // Helper function to calculate distance between two coordinates
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    return Math.sqrt(Math.pow(lat2 - lat1, 2) + Math.pow(lng2 - lng1, 2));
  };

  // IMPROVED: Update dynamic route polyline with validation
  const updateDynamicRoute = useCallback((polyline: [number, number][], routeType: string) => {
    console.log('🎨 updateDynamicRoute called');
    console.log('   Polyline length:', polyline?.length);
    console.log('   Route type:', routeType);

    try {
      if (!mapRef.current) {
        console.warn('⚠️ Map not available for drawing route');
        return;
      }

      // ✅ VALIDATE FIRST - don't remove old route if new one is invalid
      if (!polyline || polyline.length === 0) {
        console.warn('⚠️ No polyline data to draw - keeping existing route');
        return; // Keep the existing route
      }

      // Validate polyline coordinates
      const isValidPolyline = polyline.every(
        (point) => Array.isArray(point) && 
                   typeof point[0] === 'number' && 
                   typeof point[1] === 'number' &&
                   !isNaN(point[0]) && 
                   !isNaN(point[1])
      );

      if (!isValidPolyline) {
        console.error('⚠️ Invalid polyline coordinates - keeping existing route');
        return;
      }

      const map = mapRef.current;

      // ✅ Only remove old route if we have valid new data
      if (dynamicRouteLayerRef.current) {
        console.log('   Removing old dynamic route');
        try {
          map.removeLayer(dynamicRouteLayerRef.current);
        } catch (e) {
          console.error('   Error removing old route:', e);
        }
        dynamicRouteLayerRef.current = null;
      }

      // Add new dynamic route with appropriate color
      const color = routeType === 'driver-to-pickup' ? '#3b82f6' : '#10b981';

      console.log(`   Drawing new ${routeType} route in ${color}`);
      console.log('   First point:', polyline[0]);
      console.log('   Last point:', polyline[polyline.length - 1]);

      dynamicRouteLayerRef.current = L.polyline(polyline, {
        color: color,
        weight: 6,
        opacity: 0.8,
        dashArray: '10, 10',
      }).addTo(map);

      console.log(`✅ Dynamic route drawn successfully with ${polyline.length} points`);

      // Fit map to show the route (optional, comment out if you don't want auto-zoom)
      try {
        const bounds = L.latLngBounds(polyline);
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
        console.log('   Map bounds adjusted');
      } catch (e) {
        console.error('   Failed to adjust map bounds:', e);
      }
    } catch (error) {
      console.error('❌ Critical error in updateDynamicRoute:', error);
      // Keep existing route on error
    }
  }, []);

  // Initialize OpenStreetMap
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current || !booking) return;

    try {
      const center: [number, number] = booking.pickupCoords?.lat && booking.pickupCoords?.lng
        ? [booking.pickupCoords.lat, booking.pickupCoords.lng]
        : [33.6844, 73.0479]; // Islamabad default

      console.log('🗺️ Initializing map at center:', center);

      const map = L.map(mapContainerRef.current).setView(center, 13);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      mapRef.current = map;

      // Add pickup marker - ONLY if ride hasn't started yet
      if (isRidePreStart(booking.status) && booking.pickupCoords?.lat && booking.pickupCoords?.lng) {
        console.log('📍 Adding pickup marker');
        const pickupIcon = L.divIcon({
          html: `
            <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); 
                        width: 40px; height: 40px; border-radius: 50%; 
                        border: 4px solid white; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.5);
                        display: flex; align-items: center; justify-content: center;">
              <span style="font-size: 24px;">📍</span>
            </div>
          `,
          className: 'pickup-marker',
          iconSize: [48, 48],
          iconAnchor: [24, 48],
        });
        pickupMarkerRef.current = L.marker([booking.pickupCoords.lat, booking.pickupCoords.lng], {
          icon: pickupIcon,
        })
          .addTo(map)
          .bindPopup(`<b>Pickup:</b> ${booking.pickupLocation}`);
      }

      // Add dropoff marker - ALWAYS show
      if (booking.dropoffCoords?.lat && booking.dropoffCoords?.lng) {
        console.log('🏁 Adding dropoff marker');
        const dropoffIcon = L.divIcon({
          html: `
            <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); 
                        width: 40px; height: 40px; border-radius: 50%; 
                        border: 4px solid white; box-shadow: 0 4px 12px rgba(239, 68, 68, 0.5);
                        display: flex; align-items: center; justify-content: center;">
              <span style="font-size: 24px;">🏁</span>
            </div>
          `,
          className: 'dropoff-marker',
          iconSize: [48, 48],
          iconAnchor: [24, 48],
        });
        dropoffMarkerRef.current = L.marker([booking.dropoffCoords.lat, booking.dropoffCoords.lng], {
          icon: dropoffIcon,
        })
          .addTo(map)
          .bindPopup(`<b>Dropoff:</b> ${booking.dropoffLocation}`);
      }

      // Add driver marker if location exists
      if (booking.driverLocation?.lat && booking.driverLocation?.lng) {
        console.log('🚗 Adding driver marker');
        const driverIcon = L.divIcon({
          html: `
            <div style="position: relative;">
              <div style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); 
                          width: 48px; height: 48px; border-radius: 50%; 
                          border: 4px solid white; box-shadow: 0 6px 16px rgba(59, 130, 246, 0.6);
                          display: flex; align-items: center; justify-content: center;
                          animation: pulse 2s infinite;">
                <span style="font-size: 28px;">🚗</span>
              </div>
              <div style="position: absolute; top: -8px; right: -8px; 
                          background: #10b981; width: 16px; height: 16px; 
                          border-radius: 50%; border: 2px solid white;
                          animation: ping 2s infinite;"></div>
            </div>
            <style>
              @keyframes pulse {
                0%, 100% { transform: scale(1); }
                50% { transform: scale(1.05); }
              }
              @keyframes ping {
                0% { transform: scale(1); opacity: 1; }
                75%, 100% { transform: scale(1.5); opacity: 0; }
              }
            </style>
          `,
          className: 'driver-marker',
          iconSize: [56, 56],
          iconAnchor: [28, 56],
        });
        driverMarkerRef.current = L.marker([booking.driverLocation.lat, booking.driverLocation.lng], {
          icon: driverIcon,
        })
          .addTo(map)
          .bindPopup('<b>Your Driver</b>');
      }

      // Fit bounds to show all markers
      const bounds: L.LatLngBoundsExpression = [];
      if (booking.pickupCoords?.lat && booking.pickupCoords?.lng) {
        bounds.push([booking.pickupCoords.lat, booking.pickupCoords.lng]);
      }
      if (booking.dropoffCoords?.lat && booking.dropoffCoords?.lng) {
        bounds.push([booking.dropoffCoords.lat, booking.dropoffCoords.lng]);
      }
      if (booking.driverLocation?.lat && booking.driverLocation?.lng) {
        bounds.push([booking.driverLocation.lat, booking.driverLocation.lng]);
      }

      if (bounds.length > 0) {
        map.fitBounds(bounds, { padding: [50, 50] });
      }

      console.log('✅ Map initialized successfully');
    } catch (error) {
      console.error('❌ Error initializing map:', error);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [booking]);

  // Update markers when booking status changes
  useEffect(() => {
    if (!mapRef.current || !booking) return;

    const map = mapRef.current;

    console.log('🔄 Status change detected, updating markers');
    console.log('   Status:', booking.status);
    console.log('   Is pre-start:', isRidePreStart(booking.status));
    console.log('   Is in-progress:', isRideInProgress(booking.status));

    // Remove pickup marker if ride has started
    if (isRideInProgress(booking.status) && pickupMarkerRef.current) {
      console.log('🗺️ Removing pickup marker - ride in progress');
      map.removeLayer(pickupMarkerRef.current);
      pickupMarkerRef.current = null;
    }

    // Remove static route if ride has started
    if (isRideInProgress(booking.status) && staticRouteLayerRef.current) {
      console.log('🗺️ Removing static route - ride in progress');
      map.removeLayer(staticRouteLayerRef.current);
      staticRouteLayerRef.current = null;
    }

    // Add pickup marker if ride hasn't started and marker doesn't exist
    if (isRidePreStart(booking.status) && !pickupMarkerRef.current && booking.pickupCoords?.lat && booking.pickupCoords?.lng) {
      console.log('🗺️ Adding pickup marker - ride not started');
      const pickupIcon = L.divIcon({
        html: `
          <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); 
                      width: 40px; height: 40px; border-radius: 50%; 
                      border: 4px solid white; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.5);
                      display: flex; align-items: center; justify-content: center;">
            <span style="font-size: 24px;">📍</span>
          </div>
        `,
        className: 'pickup-marker',
        iconSize: [48, 48],
        iconAnchor: [24, 48],
      });
      pickupMarkerRef.current = L.marker([booking.pickupCoords.lat, booking.pickupCoords.lng], {
        icon: pickupIcon,
      })
        .addTo(map)
        .bindPopup(`<b>Pickup:</b> ${booking.pickupLocation}`);
    }
  }, [booking?.status]);

  // IMPROVED: Calculate and draw route with debouncing and validation
  useEffect(() => {
    const calculateAndDrawRoute = async () => {
      if (!booking || !booking.driverLocation || !mapRef.current) {
        console.log('⏸️ Skipping route calculation:', {
          hasBooking: !!booking,
          hasDriverLocation: !!booking?.driverLocation,
          hasMap: !!mapRef.current,
        });
        return;
      }

      const driverLocation = booking.driverLocation;
      const now = Date.now();
      const lastCalc = lastRouteCalculationRef.current;

      // Determine destination and route type based on booking status
      let destination = null;
      let routeType: 'driver-to-pickup' | 'driver-to-destination' = 'driver-to-pickup';

      if (isRidePreStart(booking.status)) {
        destination = booking.pickupCoords;
        routeType = 'driver-to-pickup';
      } else if (isRideInProgress(booking.status)) {
        destination = booking.dropoffCoords;
        routeType = 'driver-to-destination';
      }

      if (!destination?.lat || !destination?.lng) {
        console.warn('⚠️ No valid destination for route calculation');
        return;
      }

      // ✅ DEBOUNCE: Skip if calculated recently with same status
      if (lastCalc && 
          lastCalc.status === booking.status &&
          lastCalc.routeType === routeType &&
          now - lastCalc.timestamp < ROUTE_CALCULATION_DEBOUNCE) {
        
        // Check if driver has moved significantly
        const distance = calculateDistance(
          lastCalc.driverLat,
          lastCalc.driverLng,
          driverLocation.lat,
          driverLocation.lng
        );

        if (distance < MIN_DISTANCE_CHANGE) {
          console.log('⏸️ Skipping route calculation - driver hasn\'t moved much');
          console.log(`   Distance moved: ${distance.toFixed(6)} (threshold: ${MIN_DISTANCE_CHANGE})`);
          return;
        }
      }

      console.log('🗺️ Starting route calculation');
      console.log('   Booking status:', booking.status);
      console.log('   Route type:', routeType);
      console.log('   Driver location:', driverLocation);
      console.log('   Destination:', destination);

      try {
        console.log(`📍 Calling route API...`);

        // Call backend route calculation API
        const response = await axios.post(`${baseURL}/api/airport/calculate-route`, {
          from: { lat: driverLocation.lat, lng: driverLocation.lng },
          to: { lat: destination.lat, lng: destination.lng },
        });

        console.log('✅ Route API response:', response.data);

        if (response.data && response.data.coordinates && response.data.coordinates.length > 0) {
          console.log('   Coordinates count:', response.data.coordinates.length);

          // ✅ Update last calculation timestamp BEFORE drawing
          lastRouteCalculationRef.current = {
            driverLat: driverLocation.lat,
            driverLng: driverLocation.lng,
            status: booking.status,
            timestamp: now,
            routeType: routeType,
          };

          // Update ETA in booking state
          setBooking((prev) => {
            if (!prev) return null;
            return {
              ...prev,
              eta: {
                distanceText: response.data.distanceText,
                durationText: response.data.durationText,
                distanceValue: response.data.distance,
                durationValue: response.data.duration,
              },
            };
          });

          // Update route type
          setCurrentRouteType(routeType);

          // Draw the route
          console.log('   Drawing route on map...');
          updateDynamicRoute(response.data.coordinates, routeType);
        } else {
          console.warn('⚠️ No coordinates in route response - keeping existing route');
        }
      } catch (error) {
        console.error('❌ Failed to calculate route:', error);
        if (axios.isAxiosError(error)) {
          console.error('   Error details:', error.response?.data);
        }
        // ✅ Don't remove existing route on error
      }
    };

    // Small delay to ensure map is fully loaded
    const timeoutId = setTimeout(() => {
      calculateAndDrawRoute();
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [booking?.status, booking?.driverLocation?.lat, booking?.driverLocation?.lng, booking?.pickupCoords, booking?.dropoffCoords, updateDynamicRoute, baseURL]);

  // Update driver marker when location changes
  useEffect(() => {
    if (!mapRef.current || !booking?.driverLocation?.lat || !booking?.driverLocation?.lng) return;

    const map = mapRef.current;

    if (driverMarkerRef.current) {
      // Update existing marker position
      driverMarkerRef.current.setLatLng([booking.driverLocation.lat, booking.driverLocation.lng]);
      // Gently pan to new location without disrupting view too much
      // map.panTo([booking.driverLocation.lat, booking.driverLocation.lng], { animate: true, duration: 1 });
    } else {
      // Create new driver marker
      const driverIcon = L.divIcon({
        html: `
          <div style="position: relative;">
            <div style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); 
                        width: 48px; height: 48px; border-radius: 50%; 
                        border: 4px solid white; box-shadow: 0 6px 16px rgba(59, 130, 246, 0.6);
                        display: flex; align-items: center; justify-content: center;
                        animation: pulse 2s infinite;">
              <span style="font-size: 28px;">🚗</span>
            </div>
            <div style="position: absolute; top: -8px; right: -8px; 
                        background: #10b981; width: 16px; height: 16px; 
                        border-radius: 50%; border: 2px solid white;
                        animation: ping 2s infinite;"></div>
          </div>
          <style>
            @keyframes pulse {
              0%, 100% { transform: scale(1); }
              50% { transform: scale(1.05); }
            }
            @keyframes ping {
              0% { transform: scale(1); opacity: 1; }
              75%, 100% { transform: scale(1.5); opacity: 0; }
            }
          </style>
        `,
        className: 'driver-marker',
        iconSize: [56, 56],
        iconAnchor: [28, 56],
      });
      driverMarkerRef.current = L.marker([booking.driverLocation.lat, booking.driverLocation.lng], {
        icon: driverIcon,
      })
        .addTo(map)
        .bindPopup('<b>Your Driver</b>');
    }
  }, [booking?.driverLocation?.lat, booking?.driverLocation?.lng]);

  // Fetch booking details
  const fetchBookingDetails = useCallback(async () => {
    try {
      if (!bookingId) {
        setError('Booking ID not provided');
        setLoading(false);
        return;
      }

      const token = localStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const response = await axios.get(`${baseURL}/api/liveTracking/booking/${bookingId}`, { headers });

      if (response.data?.booking) {
        const bookingData = response.data.booking;
        setBooking(bookingData);
        setError(null);
        setLoading(false);
      } else {
        setError('Booking not found');
        setLoading(false);
      }
    } catch (err: any) {
      console.error('Error fetching booking:', err);
      setError(err.response?.data?.message || 'Failed to fetch booking details');
      setLoading(false);
    }
  }, [bookingId, baseURL]);

  // Initialize Socket.IO
  useEffect(() => {
    if (!bookingId) return;

    fetchBookingDetails();

    // Connect to socket
    const token = localStorage.getItem('token');
    socketRef.current = io(socketURL, {
      auth: {
        token: token || '',
      },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });

    socketRef.current.on('connect', () => {
      console.log('✅ Socket connected');
      setIsConnected(true);

      // Join booking room
      socketRef.current?.emit('joinBooking', { bookingId });
    });

    socketRef.current.on('disconnect', () => {
      console.log('❌ Socket disconnected');
      setIsConnected(false);
    });

    // IMPROVED: Listen for driver location updates with socket polyline preference
    socketRef.current.on('driverLocation', (data: DriverLocationUpdate) => {
      console.log('📍 Driver location update:', data);

      setBooking((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          driverLocation: {
            lat: data.lat,
            lng: data.lng,
            lastUpdated: new Date(),
          },
          eta: data.eta || prev.eta,
        };
      });

      // ✅ PREFER socket polyline if available - this prevents recalculation
      if ((data as any).routePolyline && mapRef.current) {
        console.log('   Using route polyline from socket data');
        const routeType = (data as any).routeType || currentRouteType || 'driver-to-pickup';
        setCurrentRouteType(routeType);
        updateDynamicRoute((data as any).routePolyline, routeType);

        // ✅ Mark that we don't need to recalculate
        const now = Date.now();
        lastRouteCalculationRef.current = {
          driverLat: data.lat,
          driverLng: data.lng,
          status: booking?.status || '',
          timestamp: now,
          routeType: routeType,
        };
      }
    });

    socketRef.current.on('bookingUpdated', (updatedBooking: BookingData) => {
      console.log('🔄 Booking updated:', updatedBooking);
      setBooking(updatedBooking);
    });

    socketRef.current.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.emit('leaveBooking', { bookingId });
        socketRef.current.disconnect();
      }
    };
  }, [bookingId, socketURL, fetchBookingDetails, currentRouteType, updateDynamicRoute]);

  if (loading) {
    return (
      <div className={`${appPageBackground} flex items-center justify-center p-4`}>
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-2 border-gray-200 border-t-[#f97015]" />
          <p className="text-gray-600">Loading tracking information...</p>
        </div>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className={`${appPageBackground} p-4`}>
        <div className="mx-auto mt-8 max-w-md">
          <Card className={`${appCardSurface} border-red-200`}>
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 mt-1 flex-shrink-0" />
                <div>
                  <p className="font-medium text-red-900">{error || 'Booking not found'}</p>
                  <Button
                    variant="outline"
                    className="mt-4 rounded-none bg-transparent w-full"
                    onClick={() => navigate(-1)}
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Go Back
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const driver = booking.assignedDriver;
  const customer = booking.customer;
  
  // Normalize status for comparison
  const normalizedStatus = booking.status?.toLowerCase();
  
  const statusColor =
    normalizedStatus === 'completed'
      ? 'bg-green-100 text-green-800'
      : normalizedStatus === 'in-progress' || normalizedStatus === 'ongoing' || normalizedStatus === 'enroute'
        ? 'bg-blue-100 text-blue-800'
      : normalizedStatus === 'driver-assigned' || normalizedStatus === 'confirmed'
        ? 'bg-purple-100 text-purple-800'
      : normalizedStatus === 'estimated'
        ? 'bg-indigo-100 text-indigo-800'
      : normalizedStatus === 'pending'
        ? 'bg-yellow-100 text-yellow-800'
      : normalizedStatus === 'cancelled'
        ? 'bg-red-100 text-red-800'
        : 'bg-orange-100 text-orange-800';

  // Format status for display
  const formatStatus = (status: string) => {
    return status
      ?.split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ') || 'Unknown';
  };

  return (
    <div className={appPageBackground}>
      {/* Header */}
      <header className={`${appHeaderBar} z-10`}>
        <div className={`${appHeaderBarInner} items-center gap-4`}>
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="shrink-0 rounded-lg">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div className="flex-1">
            <h1 className="text-xl md:text-2xl font-bold text-gray-900">Live Tracking</h1>
            <div className="flex items-center gap-3 mt-1">
              <Badge className={`rounded-none ${statusColor}`}>{formatStatus(booking.status)}</Badge>
              <div className="flex items-center gap-1">
                {isConnected ? (
                  <>
                    <Wifi className="w-3 h-3 text-green-600" />
                    <span className="text-xs text-green-600">Connected</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3 h-3 text-red-600" />
                    <span className="text-xs text-red-600">Disconnected</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className={appPageBody}>
        <div className="mx-auto max-w-4xl space-y-6">
          {/* Status Information Banner */}
          {booking.status && (
            <Card className="rounded-none shadow-none border-l-4" style={{
              borderLeftColor: 
                normalizedStatus === 'completed' ? '#10b981' :
                normalizedStatus === 'in-progress' ? '#3b82f6' :
                normalizedStatus === 'driver-assigned' || normalizedStatus === 'confirmed' ? '#8b5cf6' :
                normalizedStatus === 'estimated' ? '#6366f1' :
                normalizedStatus === 'pending' ? '#f59e0b' :
                normalizedStatus === 'cancelled' ? '#ef4444' : '#f97316'
            }}>
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900 mb-1">
                      {normalizedStatus === 'pending' && '⏳ Ride Pending'}
                      {normalizedStatus === 'estimated' && '📊 Fare Estimated'}
                      {normalizedStatus === 'confirmed' && '✅ Ride Confirmed'}
                      {normalizedStatus === 'driver-assigned' && '🚗 Driver Assigned'}
                      {normalizedStatus === 'in-progress' && '🚦 Ride in Progress'}
                      {normalizedStatus === 'completed' && '✅ Ride Completed'}
                      {normalizedStatus === 'cancelled' && '❌ Ride Cancelled'}
                    </p>
                    <p className="text-sm text-gray-600">
                      {normalizedStatus === 'pending' && 'Waiting for fare calculation and confirmation'}
                      {normalizedStatus === 'estimated' && 'Fare has been calculated, awaiting customer confirmation'}
                      {normalizedStatus === 'confirmed' && 'Customer has confirmed, searching for available driver'}
                      {normalizedStatus === 'driver-assigned' && 'Driver is on the way to pickup location'}
                      {normalizedStatus === 'in-progress' && 'Driver is heading to destination'}
                      {normalizedStatus === 'completed' && 'Ride has been completed successfully'}
                      {normalizedStatus === 'cancelled' && 'This ride has been cancelled'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Map Section */}
          <Card className="rounded-none shadow-none">
            <CardContent className="p-0">
              <div
                ref={mapContainerRef}
                id="track-map"
                className="w-full h-80 md:h-96 bg-gray-100"
                style={{ position: 'relative' }}
              />
              <div className="p-4 border-t border-gray-200 text-sm text-gray-600">
                {booking.driverLocation ? (
                  <div className="space-y-2">
                    <p>
                      <strong>Driver Location:</strong> {booking.driverLocation.lat.toFixed(6)},{' '}
                      {booking.driverLocation.lng.toFixed(6)}
                    </p>
                    {booking.eta && (
                      <p>
                        <strong>ETA:</strong> {booking.eta.durationText} ({booking.eta.distanceText})
                      </p>
                    )}
                    {currentRouteType && (
                      <div className="flex items-center gap-2 mt-2">
                        <div
                          className={`w-3 h-3 rounded-full ${
                            currentRouteType === 'driver-to-pickup' ? 'bg-blue-500' : 'bg-green-500'
                          }`}
                        />
                        <span className="font-medium">
                          {currentRouteType === 'driver-to-pickup' ? 'En route to pickup' : 'Heading to destination'}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-orange-600">Awaiting driver location...</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Route Information */}
          <Card className="rounded-none shadow-none">
            <CardHeader>
              <CardTitle>Route Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="w-3 h-3 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900">Pickup Location</p>
                  <p className="text-gray-600 mt-1">{booking.pickupLocation}</p>
                  {isRidePreStart(booking.status) && booking.driverLocation && (
                    <p className="text-xs text-blue-600 mt-1 flex items-center gap-1">
                      <Car className="w-3 h-3" />
                      Driver is {currentRouteType === 'driver-to-pickup' ? 'on the way' : 'heading to pickup'}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4 ml-1">
                <div className="w-1 h-8 bg-gray-300"></div>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Clock className="w-4 h-4" />
                  <span>
                    {booking.eta?.durationText || 'Calculating...'}
                    {currentRouteType === 'driver-to-pickup' && ' (to pickup)'}
                    {currentRouteType === 'driver-to-destination' && ' (to destination)'}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-3 h-3 bg-red-500 rounded-full mt-2 flex-shrink-0"></div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900">Dropoff Location</p>
                  <p className="text-gray-600 mt-1">{booking.dropoffLocation}</p>
                  {isRideInProgress(booking.status) && booking.driverLocation && (
                    <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                      <Car className="w-3 h-3" />
                      Driver is heading to destination
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Driver Information */}
            <Card className="rounded-none shadow-none">
              <CardHeader>
                <CardTitle>Driver Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {driver ? (
                  <>
                    <div className="flex items-start gap-4">
                      <Avatar className="w-16 h-16">
                        <AvatarImage src={driver.picture || '/placeholder.svg'} />
                        <AvatarFallback>
                          {driver.fullName
                            .split(' ')
                            .map((n: string) => n[0])
                            .join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="font-bold text-lg text-gray-900">{driver.fullName}</p>
                        {driver.rating && <p className="text-sm text-gray-600 mt-1">⭐ {driver.rating} rating</p>}
                      </div>
                    </div>

                    <div className="space-y-2 border-t pt-4">
                      {driver.phoneNumber && (
                        <div className="flex items-center gap-3">
                          <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <span className="text-gray-700">{driver.phoneNumber}</span>
                        </div>
                      )}
                      {driver.vehicle && (
                        <div className="flex items-center gap-3">
                          <Car className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <span className="text-gray-700">
                            {driver.vehicle.make} {driver.vehicle.model}
                            {driver.vehicle.licensePlate && ` (${driver.vehicle.licensePlate})`}
                          </span>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="text-center py-6">
                    <div className="w-16 h-16 bg-gray-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                      <Car className="w-8 h-8 text-gray-400" />
                    </div>
                    <p className="text-gray-500 mb-2">No driver assigned yet</p>
                    <p className="text-xs text-gray-400">
                      {normalizedStatus === 'pending' && 'Waiting for ride confirmation'}
                      {normalizedStatus === 'estimated' && 'Waiting for customer approval'}
                      {normalizedStatus === 'confirmed' && 'Searching for available driver...'}
                      {normalizedStatus === 'cancelled' && 'Ride was cancelled'}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Passenger Information */}
            {customer && (
              <Card className="rounded-none shadow-none">
                <CardHeader>
                  <CardTitle>Passenger Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-start gap-4">
                    <Avatar className="w-16 h-16">
                      <AvatarImage src={customer.picture || '/placeholder.svg'} />
                      <AvatarFallback>
                        {customer.fullName
                          .split(' ')
                          .map((n: string) => n[0])
                          .join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="font-bold text-lg text-gray-900">{customer.fullName}</p>
                    </div>
                  </div>

                  <div className="space-y-2 border-t pt-4">
                    {customer.phoneNumber && (
                      <div className="flex items-center gap-3">
                        <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        <span className="text-gray-700">{customer.phoneNumber}</span>
                      </div>
                    )}
                    {customer.email && <div className="text-sm text-gray-700">Email: {customer.email}</div>}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Quick Actions */}
          <Card className="rounded-none shadow-none">
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {driver?.phoneNumber && (
                <Button
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-none"
                  onClick={() => (window.location.href = `tel:${driver.phoneNumber}`)}
                >
                  <Phone className="w-4 h-4 mr-2" />
                  Call Driver
                </Button>
              )}
              {customer?.phoneNumber && (
                <Button
                  variant="outline"
                  className="w-full rounded-none bg-transparent"
                  onClick={() => (window.location.href = `tel:${customer.phoneNumber}`)}
                >
                  <Phone className="w-4 h-4 mr-2" />
                  Call Passenger
                </Button>
              )}
              {booking.driverLocation && (
                <Button
                  variant="outline"
                  className="w-full rounded-none bg-transparent"
                  onClick={() => {
                    window.open(
                      `https://maps.google.com/?q=${booking.driverLocation?.lat},${booking.driverLocation?.lng}`,
                      '_blank'
                    );
                  }}
                >
                  <MapPin className="w-4 h-4 mr-2" />
                  View Driver on Google Maps
                </Button>
              )}
              
              {/* Status-specific action hints */}
              {normalizedStatus === 'pending' && (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
                  ⏳ Waiting for fare calculation
                </div>
              )}
              {normalizedStatus === 'estimated' && (
                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded text-sm text-indigo-800">
                  📊 Waiting for customer confirmation
                </div>
              )}
              {normalizedStatus === 'confirmed' && !driver && (
                <div className="p-3 bg-purple-50 border border-purple-200 rounded text-sm text-purple-800">
                  🔍 Searching for available driver
                </div>
              )}
              {normalizedStatus === 'cancelled' && (
                <div className="p-3 bg-red-50 border border-red-200 rounded text-sm text-red-800">
                  ❌ This ride has been cancelled
                </div>
              )}
            </CardContent>
          </Card>

          {/* Live Updates */}
          <div className="text-center text-sm text-gray-500 pb-8">
            <div className="flex items-center justify-center gap-2">
              <div
                className={`w-2 h-2 rounded-full animate-pulse ${isConnected ? 'bg-green-600' : 'bg-red-600'}`}
              ></div>
              <span>{isConnected ? 'Live tracking active' : 'Reconnecting...'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}



// import React, { useEffect, useState, useCallback, useRef } from 'react';
// import { useParams, useNavigate } from 'react-router-dom';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Button } from '@/components/ui/button';
// import { Badge } from '@/components/ui/badge';
// import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
// import { AlertCircle, MapPin, Phone, Car, Clock, ArrowLeft, Wifi, WifiOff } from 'lucide-react';
// import axios from 'axios';
// import { useToast } from '@/hooks/use-toast';
// import { io, Socket } from 'socket.io-client';
// import L from 'leaflet';
// import 'leaflet/dist/leaflet.css';

// // Fix Leaflet default marker icon issue
// delete (L.Icon.Default.prototype as any)._getIconUrl;
// L.Icon.Default.mergeOptions({
//   iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
//   iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
//   shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
// });

// interface DriverInfo {
//   _id: string;
//   fullName: string;
//   phoneNumber: string;
//   picture?: string;
//   rating?: number;
//   vehicle?: {
//     make: string;
//     model: string;
//     licensePlate: string;
//   };
// }

// interface CustomerInfo {
//   _id: string;
//   fullName: string;
//   phoneNumber: string;
//   email?: string;
//   picture?: string;
// }

// interface BookingData {
//   _id: string;
//   pickupLocation: string;
//   dropoffLocation: string;
//   status: string;
//   driverLocation?: {
//     lat: number;
//     lng: number;
//     lastUpdated: Date;
//   };
//   assignedDriver?: DriverInfo;
//   customer?: CustomerInfo;
//   vehicleType?: string;
//   eta?: {
//     durationText: string;
//     distanceText: string;
//     durationValue?: number;
//     distanceValue?: number;
//   };
//   serviceType?: string;
//   pickupCoords?: {
//     lat: number;
//     lng: number;
//   };
//   dropoffCoords?: {
//     lat: number;
//     lng: number;
//   };
//   routePolyline?: string | [number, number][];
// }

// interface DriverLocationUpdate {
//   bookingId: string;
//   lat: number;
//   lng: number;
//   eta?: {
//     durationText: string;
//     distanceText: string;
//     durationValue?: number;
//     distanceValue?: number;
//   };
//   routePolyline?: [number, number][];
//   routeType?: 'driver-to-pickup' | 'driver-to-destination';
// }

// export default function TrackBookingPage() {
//   const { bookingId } = useParams<{ bookingId: string }>();
//   const navigate = useNavigate();
//   const { toast } = useToast();

//   const [booking, setBooking] = useState<BookingData | null>(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);
//   const [isConnected, setIsConnected] = useState(false);

//   const mapContainerRef = useRef<HTMLDivElement | null>(null);
//   const mapRef = useRef<L.Map | null>(null);
//   const driverMarkerRef = useRef<L.Marker | null>(null);
//   const pickupMarkerRef = useRef<L.Marker | null>(null);
//   const dropoffMarkerRef = useRef<L.Marker | null>(null);
//   const dynamicRouteLayerRef = useRef<L.Polyline | null>(null);
//   const staticRouteLayerRef = useRef<L.Polyline | null>(null);
//   const socketRef = useRef<Socket | null>(null);

//   const [currentRouteType, setCurrentRouteType] = useState<'driver-to-pickup' | 'driver-to-destination' | null>(null);

//   const baseURL = (import.meta as any).env?.VITE_API_BASE || 'http://localhost:5000';
//   const socketURL = (import.meta as any).env?.VITE_SOCKET_URL || baseURL;

//   // Helper function to check if ride is in progress
//   const isRideInProgress = (status: string) => {
//     const normalizedStatus = status?.toLowerCase();
//     return normalizedStatus === 'in-progress' || 
//            normalizedStatus === 'ongoing' || 
//            normalizedStatus === 'enroute';
//   };

//   // Helper function to check if ride is pre-start (driver assigned but not started)
//   const isRidePreStart = (status: string) => {
//     const normalizedStatus = status?.toLowerCase();
//     return normalizedStatus === 'pending' ||
//            normalizedStatus === 'estimated' ||
//            normalizedStatus === 'confirmed' || 
//            normalizedStatus === 'driver-assigned' || 
//            normalizedStatus === 'assigned';
//   };

//   // Update dynamic route polyline
//   const updateDynamicRoute = (polyline: [number, number][], routeType: string) => {
//     console.log('🎨 updateDynamicRoute called');
//     console.log('   Polyline length:', polyline?.length);
//     console.log('   Route type:', routeType);

//     if (!mapRef.current) {
//       console.warn('⚠️ Map not available for drawing route');
//       return;
//     }

//     const map = mapRef.current;

//     // Remove old dynamic route
//     if (dynamicRouteLayerRef.current) {
//       console.log('   Removing old dynamic route');
//       map.removeLayer(dynamicRouteLayerRef.current);
//       dynamicRouteLayerRef.current = null;
//     }

//     // Add new dynamic route with appropriate color
//     if (polyline && polyline.length > 0) {
//       const color = routeType === 'driver-to-pickup' ? '#3b82f6' : '#10b981';

//       console.log(`   Drawing new ${routeType} route in ${color}`);
//       console.log('   First point:', polyline[0]);
//       console.log('   Last point:', polyline[polyline.length - 1]);

//       dynamicRouteLayerRef.current = L.polyline(polyline, {
//         color: color,
//         weight: 6,
//         opacity: 0.8,
//         dashArray: '10, 10',
//       }).addTo(map);

//       console.log(`✅ Dynamic route drawn successfully`);

//       // Fit map to show the route
//       try {
//         const bounds = L.latLngBounds(polyline);
//         map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
//         console.log('   Map bounds adjusted');
//       } catch (e) {
//         console.error('   Failed to adjust map bounds:', e);
//       }
//     } else {
//       console.warn('⚠️ No polyline data to draw');
//     }
//   };

//   // Initialize OpenStreetMap
//   useEffect(() => {
//     if (!mapContainerRef.current || mapRef.current || !booking) return;

//     try {
//       const center: [number, number] = booking.pickupCoords?.lat && booking.pickupCoords?.lng
//         ? [booking.pickupCoords.lat, booking.pickupCoords.lng]
//         : [33.6844, 73.0479]; // Islamabad default

//       console.log('🗺️ Initializing map at center:', center);

//       const map = L.map(mapContainerRef.current).setView(center, 13);

//       L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
//         attribution: '© OpenStreetMap contributors',
//         maxZoom: 19,
//       }).addTo(map);

//       mapRef.current = map;

//       // Add pickup marker - ONLY if ride hasn't started yet
//       if (isRidePreStart(booking.status) && booking.pickupCoords?.lat && booking.pickupCoords?.lng) {
//         console.log('📍 Adding pickup marker');
//         const pickupIcon = L.divIcon({
//           html: `
//             <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); 
//                         width: 40px; height: 40px; border-radius: 50%; 
//                         border: 4px solid white; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.5);
//                         display: flex; align-items: center; justify-content: center;">
//               <span style="font-size: 24px;">📍</span>
//             </div>
//           `,
//           className: 'pickup-marker',
//           iconSize: [48, 48],
//           iconAnchor: [24, 48],
//         });
//         pickupMarkerRef.current = L.marker([booking.pickupCoords.lat, booking.pickupCoords.lng], {
//           icon: pickupIcon,
//         })
//           .addTo(map)
//           .bindPopup(`<b>Pickup:</b> ${booking.pickupLocation}`);
//       }

//       // Add dropoff marker - ALWAYS show
//       if (booking.dropoffCoords?.lat && booking.dropoffCoords?.lng) {
//         console.log('🏁 Adding dropoff marker');
//         const dropoffIcon = L.divIcon({
//           html: `
//             <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); 
//                         width: 40px; height: 40px; border-radius: 50%; 
//                         border: 4px solid white; box-shadow: 0 4px 12px rgba(239, 68, 68, 0.5);
//                         display: flex; align-items: center; justify-content: center;">
//               <span style="font-size: 24px;">🏁</span>
//             </div>
//           `,
//           className: 'dropoff-marker',
//           iconSize: [48, 48],
//           iconAnchor: [24, 48],
//         });
//         dropoffMarkerRef.current = L.marker([booking.dropoffCoords.lat, booking.dropoffCoords.lng], {
//           icon: dropoffIcon,
//         })
//           .addTo(map)
//           .bindPopup(`<b>Dropoff:</b> ${booking.dropoffLocation}`);
//       }

//       // Add driver marker if location exists
//       if (booking.driverLocation?.lat && booking.driverLocation?.lng) {
//         console.log('🚗 Adding driver marker');
//         const driverIcon = L.divIcon({
//           html: `
//             <div style="position: relative;">
//               <div style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); 
//                           width: 48px; height: 48px; border-radius: 50%; 
//                           border: 4px solid white; box-shadow: 0 6px 16px rgba(59, 130, 246, 0.6);
//                           display: flex; align-items: center; justify-content: center;
//                           animation: pulse 2s infinite;">
//                 <span style="font-size: 28px;">🚗</span>
//               </div>
//               <div style="position: absolute; top: -8px; right: -8px; 
//                           background: #10b981; width: 16px; height: 16px; 
//                           border-radius: 50%; border: 2px solid white;
//                           animation: ping 2s infinite;"></div>
//             </div>
//             <style>
//               @keyframes pulse {
//                 0%, 100% { transform: scale(1); }
//                 50% { transform: scale(1.05); }
//               }
//               @keyframes ping {
//                 0% { transform: scale(1); opacity: 1; }
//                 75%, 100% { transform: scale(1.5); opacity: 0; }
//               }
//             </style>
//           `,
//           className: 'driver-marker',
//           iconSize: [56, 56],
//           iconAnchor: [28, 56],
//         });
//         driverMarkerRef.current = L.marker([booking.driverLocation.lat, booking.driverLocation.lng], {
//           icon: driverIcon,
//         })
//           .addTo(map)
//           .bindPopup('<b>Your Driver</b>');
//       }

//       // Fit bounds to show all markers
//       const bounds: L.LatLngBoundsExpression = [];
//       if (booking.pickupCoords?.lat && booking.pickupCoords?.lng) {
//         bounds.push([booking.pickupCoords.lat, booking.pickupCoords.lng]);
//       }
//       if (booking.dropoffCoords?.lat && booking.dropoffCoords?.lng) {
//         bounds.push([booking.dropoffCoords.lat, booking.dropoffCoords.lng]);
//       }
//       if (booking.driverLocation?.lat && booking.driverLocation?.lng) {
//         bounds.push([booking.driverLocation.lat, booking.driverLocation.lng]);
//       }

//       if (bounds.length > 0) {
//         map.fitBounds(bounds, { padding: [50, 50] });
//       }

//       console.log('✅ Map initialized successfully');
//     } catch (error) {
//       console.error('❌ Error initializing map:', error);
//     }

//     return () => {
//       if (mapRef.current) {
//         mapRef.current.remove();
//         mapRef.current = null;
//       }
//     };
//   }, [booking]);

//   // Update markers when booking status changes
//   useEffect(() => {
//     if (!mapRef.current || !booking) return;

//     const map = mapRef.current;

//     console.log('🔄 Status change detected, updating markers');
//     console.log('   Status:', booking.status);
//     console.log('   Is pre-start:', isRidePreStart(booking.status));
//     console.log('   Is in-progress:', isRideInProgress(booking.status));

//     // Remove pickup marker if ride has started
//     if (isRideInProgress(booking.status) && pickupMarkerRef.current) {
//       console.log('🗺️ Removing pickup marker - ride in progress');
//       map.removeLayer(pickupMarkerRef.current);
//       pickupMarkerRef.current = null;
//     }

//     // Remove static route if ride has started
//     if (isRideInProgress(booking.status) && staticRouteLayerRef.current) {
//       console.log('🗺️ Removing static route - ride in progress');
//       map.removeLayer(staticRouteLayerRef.current);
//       staticRouteLayerRef.current = null;
//     }

//     // Add pickup marker if ride hasn't started and marker doesn't exist
//     if (isRidePreStart(booking.status) && !pickupMarkerRef.current && booking.pickupCoords?.lat && booking.pickupCoords?.lng) {
//       console.log('🗺️ Adding pickup marker - ride not started');
//       const pickupIcon = L.divIcon({
//         html: `
//           <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); 
//                       width: 40px; height: 40px; border-radius: 50%; 
//                       border: 4px solid white; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.5);
//                       display: flex; align-items: center; justify-content: center;">
//             <span style="font-size: 24px;">📍</span>
//           </div>
//         `,
//         className: 'pickup-marker',
//         iconSize: [48, 48],
//         iconAnchor: [24, 48],
//       });
//       pickupMarkerRef.current = L.marker([booking.pickupCoords.lat, booking.pickupCoords.lng], {
//         icon: pickupIcon,
//       })
//         .addTo(map)
//         .bindPopup(`<b>Pickup:</b> ${booking.pickupLocation}`);
//     }
//   }, [booking?.status]);

//   // Calculate and draw route whenever driver location or booking status changes
//   useEffect(() => {
//     const calculateAndDrawRoute = async () => {
//       if (!booking || !booking.driverLocation || !mapRef.current) {
//         console.log('⏸️ Skipping route calculation:', {
//           hasBooking: !!booking,
//           hasDriverLocation: !!booking?.driverLocation,
//           hasMap: !!mapRef.current,
//         });
//         return;
//       }

//       const driverLocation = booking.driverLocation;

//       console.log('🗺️ Starting route calculation');
//       console.log('   Booking status:', booking.status);
//       console.log('   Driver location:', driverLocation);

//       // Determine destination based on booking status
//       let destination = null;
//       let routeType: 'driver-to-pickup' | 'driver-to-destination' = 'driver-to-pickup';

//       // Before ride starts: show route to pickup
//       if (isRidePreStart(booking.status)) {
//         destination = booking.pickupCoords;
//         routeType = 'driver-to-pickup';
//         console.log('   Route type: Driver → Pickup');
//       }
//       // After ride starts: show route to dropoff
//       else if (isRideInProgress(booking.status)) {
//         destination = booking.dropoffCoords;
//         routeType = 'driver-to-destination';
//         console.log('   Route type: Driver → Dropoff');
//       }

//       if (!destination?.lat || !destination?.lng) {
//         console.warn('⚠️ No valid destination for route calculation');
//         return;
//       }

//       console.log('   Destination:', destination);

//       try {
//         console.log(`📍 Calling route API...`);

//         // Call backend route calculation API
//         const response = await axios.post(`${baseURL}/api/airport/calculate-route`, {
//           from: { lat: driverLocation.lat, lng: driverLocation.lng },
//           to: { lat: destination.lat, lng: destination.lng },
//         });

//         console.log('✅ Route API response:', response.data);

//         if (response.data && response.data.coordinates) {
//           console.log('   Coordinates count:', response.data.coordinates.length);

//           // Update ETA in booking state
//           setBooking((prev) => {
//             if (!prev) return null;
//             return {
//               ...prev,
//               eta: {
//                 distanceText: response.data.distanceText,
//                 durationText: response.data.durationText,
//                 distanceValue: response.data.distance,
//                 durationValue: response.data.duration,
//               },
//             };
//           });

//           // Update route type
//           setCurrentRouteType(routeType);

//           // Draw the route
//           console.log('   Drawing route on map...');
//           updateDynamicRoute(response.data.coordinates, routeType);
//         } else {
//           console.warn('⚠️ No coordinates in route response');
//         }
//       } catch (error) {
//         console.error('❌ Failed to calculate route:', error);
//         if (axios.isAxiosError(error)) {
//           console.error('   Error details:', error.response?.data);
//         }
//       }
//     };

//     // Small delay to ensure map is fully loaded
//     const timeoutId = setTimeout(() => {
//       calculateAndDrawRoute();
//     }, 500);

//     return () => clearTimeout(timeoutId);
//   }, [booking?.status, booking?.driverLocation?.lat, booking?.driverLocation?.lng, booking?.pickupCoords, booking?.dropoffCoords]);

//   // Update driver marker when location changes
//   useEffect(() => {
//     if (!mapRef.current || !booking?.driverLocation?.lat || !booking?.driverLocation?.lng) return;

//     const map = mapRef.current;

//     if (driverMarkerRef.current) {
//       // Update existing marker position
//       driverMarkerRef.current.setLatLng([booking.driverLocation.lat, booking.driverLocation.lng]);
//       map.panTo([booking.driverLocation.lat, booking.driverLocation.lng]);
//     } else {
//       // Create new driver marker
//       const driverIcon = L.divIcon({
//         html: `
//           <div style="position: relative;">
//             <div style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); 
//                         width: 48px; height: 48px; border-radius: 50%; 
//                         border: 4px solid white; box-shadow: 0 6px 16px rgba(59, 130, 246, 0.6);
//                         display: flex; align-items: center; justify-content: center;
//                         animation: pulse 2s infinite;">
//               <span style="font-size: 28px;">🚗</span>
//             </div>
//             <div style="position: absolute; top: -8px; right: -8px; 
//                         background: #10b981; width: 16px; height: 16px; 
//                         border-radius: 50%; border: 2px solid white;
//                         animation: ping 2s infinite;"></div>
//           </div>
//           <style>
//             @keyframes pulse {
//               0%, 100% { transform: scale(1); }
//               50% { transform: scale(1.05); }
//             }
//             @keyframes ping {
//               0% { transform: scale(1); opacity: 1; }
//               75%, 100% { transform: scale(1.5); opacity: 0; }
//             }
//           </style>
//         `,
//         className: 'driver-marker',
//         iconSize: [56, 56],
//         iconAnchor: [28, 56],
//       });
//       driverMarkerRef.current = L.marker([booking.driverLocation.lat, booking.driverLocation.lng], {
//         icon: driverIcon,
//       })
//         .addTo(map)
//         .bindPopup('<b>Your Driver</b>');
//     }
//   }, [booking?.driverLocation?.lat, booking?.driverLocation?.lng]);

//   // Fetch booking details
//   const fetchBookingDetails = useCallback(async () => {
//     try {
//       if (!bookingId) {
//         setError('Booking ID not provided');
//         setLoading(false);
//         return;
//       }

//       const token = localStorage.getItem('token');
//       const headers = token ? { Authorization: `Bearer ${token}` } : {};

//       const response = await axios.get(`${baseURL}/api/liveTracking/booking/${bookingId}`, { headers });

//       if (response.data?.booking) {
//         const bookingData = response.data.booking;
//         setBooking(bookingData);
//         setError(null);
//         setLoading(false);
//       } else {
//         setError('Booking not found');
//         setLoading(false);
//       }
//     } catch (err: any) {
//       console.error('Error fetching booking:', err);
//       setError(err.response?.data?.message || 'Failed to fetch booking details');
//       setLoading(false);
//     }
//   }, [bookingId, baseURL]);

//   // Initialize Socket.IO
//   useEffect(() => {
//     if (!bookingId) return;

//     fetchBookingDetails();

//     // Connect to socket
//     const token = localStorage.getItem('token');
//     socketRef.current = io(socketURL, {
//       auth: {
//         token: token || '',
//       },
//       reconnection: true,
//       reconnectionDelay: 1000,
//       reconnectionAttempts: 10,
//     });

//     socketRef.current.on('connect', () => {
//       console.log('✅ Socket connected');
//       setIsConnected(true);

//       // Join booking room
//       socketRef.current?.emit('joinBooking', { bookingId });
//     });

//     socketRef.current.on('disconnect', () => {
//       console.log('❌ Socket disconnected');
//       setIsConnected(false);
//     });

//     // Listen for driver location updates
//     socketRef.current.on('driverLocation', (data: DriverLocationUpdate) => {
//       console.log('📍 Driver location update:', data);

//       setBooking((prev) => {
//         if (!prev) return null;
//         return {
//           ...prev,
//           driverLocation: {
//             lat: data.lat,
//             lng: data.lng,
//             lastUpdated: new Date(),
//           },
//           eta: data.eta || prev.eta,
//         };
//       });

//       // If route polyline is provided by server, draw it
//       if ((data as any).routePolyline && mapRef.current) {
//         console.log('   Drawing route from socket data');
//         const routeType = (data as any).routeType || currentRouteType || 'driver-to-pickup';
//         setCurrentRouteType(routeType);
//         updateDynamicRoute((data as any).routePolyline, routeType);
//       }
//     });

//     socketRef.current.on('bookingUpdated', (updatedBooking: BookingData) => {
//       console.log('🔄 Booking updated:', updatedBooking);
//       setBooking(updatedBooking);
//     });

//     socketRef.current.on('connect_error', (error) => {
//       console.error('Socket connection error:', error);
//     });

//     return () => {
//       if (socketRef.current) {
//         socketRef.current.emit('leaveBooking', { bookingId });
//         socketRef.current.disconnect();
//       }
//     };
//   }, [bookingId, socketURL, fetchBookingDetails]);

//   if (loading) {
//     return (
//       <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
//         <div className="text-center">
//           <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
//           <p className="text-gray-600">Loading tracking information...</p>
//         </div>
//       </div>
//     );
//   }

//   if (error || !booking) {
//     return (
//       <div className="min-h-screen bg-gray-50 p-4">
//         <div className="max-w-md mx-auto mt-8">
//           <Card className="rounded-none shadow-none border-red-200">
//             <CardContent className="pt-6">
//               <div className="flex items-start gap-3">
//                 <AlertCircle className="w-5 h-5 text-red-600 mt-1 flex-shrink-0" />
//                 <div>
//                   <p className="font-medium text-red-900">{error || 'Booking not found'}</p>
//                   <Button
//                     variant="outline"
//                     className="mt-4 rounded-none bg-transparent w-full"
//                     onClick={() => navigate(-1)}
//                   >
//                     <ArrowLeft className="w-4 h-4 mr-2" />
//                     Go Back
//                   </Button>
//                 </div>
//               </div>
//             </CardContent>
//           </Card>
//         </div>
//       </div>
//     );
//   }

//   const driver = booking.assignedDriver;
//   const customer = booking.customer;
  
//   // Normalize status for comparison
//   const normalizedStatus = booking.status?.toLowerCase();
  
//   const statusColor =
//     normalizedStatus === 'completed'
//       ? 'bg-green-100 text-green-800'
//       : normalizedStatus === 'in-progress' || normalizedStatus === 'ongoing' || normalizedStatus === 'enroute'
//         ? 'bg-blue-100 text-blue-800'
//       : normalizedStatus === 'driver-assigned' || normalizedStatus === 'confirmed'
//         ? 'bg-purple-100 text-purple-800'
//       : normalizedStatus === 'estimated'
//         ? 'bg-indigo-100 text-indigo-800'
//       : normalizedStatus === 'pending'
//         ? 'bg-yellow-100 text-yellow-800'
//       : normalizedStatus === 'cancelled'
//         ? 'bg-red-100 text-red-800'
//         : 'bg-orange-100 text-orange-800';

//   // Format status for display
//   const formatStatus = (status: string) => {
//     return status
//       ?.split('-')
//       .map(word => word.charAt(0).toUpperCase() + word.slice(1))
//       .join(' ') || 'Unknown';
//   };

//   return (
//     <div className="min-h-screen bg-gray-50">
//       {/* Header */}
//       <div className="bg-white border-b border-gray-200 px-4 md:px-8 py-4 sticky top-0 z-10">
//         <div className="flex items-center gap-4">
//           <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="rounded-none">
//             <ArrowLeft className="w-4 h-4 mr-2" />
//             Back
//           </Button>
//           <div className="flex-1">
//             <h1 className="text-xl md:text-2xl font-bold text-gray-900">Live Tracking</h1>
//             <div className="flex items-center gap-3 mt-1">
//               <Badge className={`rounded-none ${statusColor}`}>{formatStatus(booking.status)}</Badge>
//               <div className="flex items-center gap-1">
//                 {isConnected ? (
//                   <>
//                     <Wifi className="w-3 h-3 text-green-600" />
//                     <span className="text-xs text-green-600">Connected</span>
//                   </>
//                 ) : (
//                   <>
//                     <WifiOff className="w-3 h-3 text-red-600" />
//                     <span className="text-xs text-red-600">Disconnected</span>
//                   </>
//                 )}
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>

//       <div className="p-4 md:p-8">
//         <div className="max-w-4xl mx-auto space-y-6">
//           {/* Status Information Banner */}
//           {booking.status && (
//             <Card className="rounded-none shadow-none border-l-4" style={{
//               borderLeftColor: 
//                 normalizedStatus === 'completed' ? '#10b981' :
//                 normalizedStatus === 'in-progress' ? '#3b82f6' :
//                 normalizedStatus === 'driver-assigned' || normalizedStatus === 'confirmed' ? '#8b5cf6' :
//                 normalizedStatus === 'estimated' ? '#6366f1' :
//                 normalizedStatus === 'pending' ? '#f59e0b' :
//                 normalizedStatus === 'cancelled' ? '#ef4444' : '#f97316'
//             }}>
//               <CardContent className="pt-6">
//                 <div className="flex items-start gap-3">
//                   <div className="flex-1">
//                     <p className="font-semibold text-gray-900 mb-1">
//                       {normalizedStatus === 'pending' && '⏳ Ride Pending'}
//                       {normalizedStatus === 'estimated' && '📊 Fare Estimated'}
//                       {normalizedStatus === 'confirmed' && '✅ Ride Confirmed'}
//                       {normalizedStatus === 'driver-assigned' && '🚗 Driver Assigned'}
//                       {normalizedStatus === 'in-progress' && '🚦 Ride in Progress'}
//                       {normalizedStatus === 'completed' && '✅ Ride Completed'}
//                       {normalizedStatus === 'cancelled' && '❌ Ride Cancelled'}
//                     </p>
//                     <p className="text-sm text-gray-600">
//                       {normalizedStatus === 'pending' && 'Waiting for fare calculation and confirmation'}
//                       {normalizedStatus === 'estimated' && 'Fare has been calculated, awaiting customer confirmation'}
//                       {normalizedStatus === 'confirmed' && 'Customer has confirmed, searching for available driver'}
//                       {normalizedStatus === 'driver-assigned' && 'Driver is on the way to pickup location'}
//                       {normalizedStatus === 'in-progress' && 'Driver is heading to destination'}
//                       {normalizedStatus === 'completed' && 'Ride has been completed successfully'}
//                       {normalizedStatus === 'cancelled' && 'This ride has been cancelled'}
//                     </p>
//                   </div>
//                 </div>
//               </CardContent>
//             </Card>
//           )}

//           {/* Map Section */}
//           <Card className="rounded-none shadow-none">
//             <CardContent className="p-0">
//               <div
//                 ref={mapContainerRef}
//                 id="track-map"
//                 className="w-full h-80 md:h-96 bg-gray-100"
//                 style={{ position: 'relative' }}
//               />
//               <div className="p-4 border-t border-gray-200 text-sm text-gray-600">
//                 {booking.driverLocation ? (
//                   <div className="space-y-2">
//                     <p>
//                       <strong>Driver Location:</strong> {booking.driverLocation.lat.toFixed(6)},{' '}
//                       {booking.driverLocation.lng.toFixed(6)}
//                     </p>
//                     {booking.eta && (
//                       <p>
//                         <strong>ETA:</strong> {booking.eta.durationText} ({booking.eta.distanceText})
//                       </p>
//                     )}
//                     {currentRouteType && (
//                       <div className="flex items-center gap-2 mt-2">
//                         <div
//                           className={`w-3 h-3 rounded-full ${
//                             currentRouteType === 'driver-to-pickup' ? 'bg-blue-500' : 'bg-green-500'
//                           }`}
//                         />
//                         <span className="font-medium">
//                           {currentRouteType === 'driver-to-pickup' ? 'En route to pickup' : 'Heading to destination'}
//                         </span>
//                       </div>
//                     )}
//                   </div>
//                 ) : (
//                   <p className="text-orange-600">Awaiting driver location...</p>
//                 )}
//               </div>
//             </CardContent>
//           </Card>

//           {/* Route Information */}
//           <Card className="rounded-none shadow-none">
//             <CardHeader>
//               <CardTitle>Route Details</CardTitle>
//             </CardHeader>
//             <CardContent className="space-y-4">
//               <div className="flex items-start gap-4">
//                 <div className="w-3 h-3 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
//                 <div className="flex-1">
//                   <p className="font-medium text-gray-900">Pickup Location</p>
//                   <p className="text-gray-600 mt-1">{booking.pickupLocation}</p>
//                   {isRidePreStart(booking.status) && booking.driverLocation && (
//                     <p className="text-xs text-blue-600 mt-1 flex items-center gap-1">
//                       <Car className="w-3 h-3" />
//                       Driver is {currentRouteType === 'driver-to-pickup' ? 'on the way' : 'heading to pickup'}
//                     </p>
//                   )}
//                 </div>
//               </div>

//               <div className="flex items-center gap-4 ml-1">
//                 <div className="w-1 h-8 bg-gray-300"></div>
//                 <div className="flex items-center gap-2 text-sm text-gray-500">
//                   <Clock className="w-4 h-4" />
//                   <span>
//                     {booking.eta?.durationText || 'Calculating...'}
//                     {currentRouteType === 'driver-to-pickup' && ' (to pickup)'}
//                     {currentRouteType === 'driver-to-destination' && ' (to destination)'}
//                   </span>
//                 </div>
//               </div>

//               <div className="flex items-start gap-4">
//                 <div className="w-3 h-3 bg-red-500 rounded-full mt-2 flex-shrink-0"></div>
//                 <div className="flex-1">
//                   <p className="font-medium text-gray-900">Dropoff Location</p>
//                   <p className="text-gray-600 mt-1">{booking.dropoffLocation}</p>
//                   {isRideInProgress(booking.status) && booking.driverLocation && (
//                     <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
//                       <Car className="w-3 h-3" />
//                       Driver is heading to destination
//                     </p>
//                   )}
//                 </div>
//               </div>
//             </CardContent>
//           </Card>

//           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//             {/* Driver Information */}
//             <Card className="rounded-none shadow-none">
//               <CardHeader>
//                 <CardTitle>Driver Information</CardTitle>
//               </CardHeader>
//               <CardContent className="space-y-4">
//                 {driver ? (
//                   <>
//                     <div className="flex items-start gap-4">
//                       <Avatar className="w-16 h-16">
//                         <AvatarImage src={driver.picture || '/placeholder.svg'} />
//                         <AvatarFallback>
//                           {driver.fullName
//                             .split(' ')
//                             .map((n: string) => n[0])
//                             .join('')}
//                         </AvatarFallback>
//                       </Avatar>
//                       <div className="flex-1">
//                         <p className="font-bold text-lg text-gray-900">{driver.fullName}</p>
//                         {driver.rating && <p className="text-sm text-gray-600 mt-1">⭐ {driver.rating} rating</p>}
//                       </div>
//                     </div>

//                     <div className="space-y-2 border-t pt-4">
//                       {driver.phoneNumber && (
//                         <div className="flex items-center gap-3">
//                           <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
//                           <span className="text-gray-700">{driver.phoneNumber}</span>
//                         </div>
//                       )}
//                       {driver.vehicle && (
//                         <div className="flex items-center gap-3">
//                           <Car className="w-4 h-4 text-gray-400 flex-shrink-0" />
//                           <span className="text-gray-700">
//                             {driver.vehicle.make} {driver.vehicle.model}
//                             {driver.vehicle.licensePlate && ` (${driver.vehicle.licensePlate})`}
//                           </span>
//                         </div>
//                       )}
//                     </div>
//                   </>
//                 ) : (
//                   <div className="text-center py-6">
//                     <div className="w-16 h-16 bg-gray-100 rounded-full mx-auto mb-4 flex items-center justify-center">
//                       <Car className="w-8 h-8 text-gray-400" />
//                     </div>
//                     <p className="text-gray-500 mb-2">No driver assigned yet</p>
//                     <p className="text-xs text-gray-400">
//                       {normalizedStatus === 'pending' && 'Waiting for ride confirmation'}
//                       {normalizedStatus === 'estimated' && 'Waiting for customer approval'}
//                       {normalizedStatus === 'confirmed' && 'Searching for available driver...'}
//                       {normalizedStatus === 'cancelled' && 'Ride was cancelled'}
//                     </p>
//                   </div>
//                 )}
//               </CardContent>
//             </Card>

//             {/* Passenger Information */}
//             {customer && (
//               <Card className="rounded-none shadow-none">
//                 <CardHeader>
//                   <CardTitle>Passenger Information</CardTitle>
//                 </CardHeader>
//                 <CardContent className="space-y-4">
//                   <div className="flex items-start gap-4">
//                     <Avatar className="w-16 h-16">
//                       <AvatarImage src={customer.picture || '/placeholder.svg'} />
//                       <AvatarFallback>
//                         {customer.fullName
//                           .split(' ')
//                           .map((n: string) => n[0])
//                           .join('')}
//                       </AvatarFallback>
//                     </Avatar>
//                     <div className="flex-1">
//                       <p className="font-bold text-lg text-gray-900">{customer.fullName}</p>
//                     </div>
//                   </div>

//                   <div className="space-y-2 border-t pt-4">
//                     {customer.phoneNumber && (
//                       <div className="flex items-center gap-3">
//                         <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
//                         <span className="text-gray-700">{customer.phoneNumber}</span>
//                       </div>
//                     )}
//                     {customer.email && <div className="text-sm text-gray-700">Email: {customer.email}</div>}
//                   </div>
//                 </CardContent>
//               </Card>
//             )}
//           </div>

//           {/* Quick Actions */}
//           <Card className="rounded-none shadow-none">
//             <CardHeader>
//               <CardTitle>Actions</CardTitle>
//             </CardHeader>
//             <CardContent className="space-y-3">
//               {driver?.phoneNumber && (
//                 <Button
//                   className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-none"
//                   onClick={() => (window.location.href = `tel:${driver.phoneNumber}`)}
//                 >
//                   <Phone className="w-4 h-4 mr-2" />
//                   Call Driver
//                 </Button>
//               )}
//               {customer?.phoneNumber && (
//                 <Button
//                   variant="outline"
//                   className="w-full rounded-none bg-transparent"
//                   onClick={() => (window.location.href = `tel:${customer.phoneNumber}`)}
//                 >
//                   <Phone className="w-4 h-4 mr-2" />
//                   Call Passenger
//                 </Button>
//               )}
//               {booking.driverLocation && (
//                 <Button
//                   variant="outline"
//                   className="w-full rounded-none bg-transparent"
//                   onClick={() => {
//                     window.open(
//                       `https://maps.google.com/?q=${booking.driverLocation?.lat},${booking.driverLocation?.lng}`,
//                       '_blank'
//                     );
//                   }}
//                 >
//                   <MapPin className="w-4 h-4 mr-2" />
//                   View Driver on Google Maps
//                 </Button>
//               )}
              
//               {/* Status-specific action hints */}
//               {normalizedStatus === 'pending' && (
//                 <div className="p-3 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
//                   ⏳ Waiting for fare calculation
//                 </div>
//               )}
//               {normalizedStatus === 'estimated' && (
//                 <div className="p-3 bg-indigo-50 border border-indigo-200 rounded text-sm text-indigo-800">
//                   📊 Waiting for customer confirmation
//                 </div>
//               )}
//               {normalizedStatus === 'confirmed' && !driver && (
//                 <div className="p-3 bg-purple-50 border border-purple-200 rounded text-sm text-purple-800">
//                   🔍 Searching for available driver
//                 </div>
//               )}
//               {normalizedStatus === 'cancelled' && (
//                 <div className="p-3 bg-red-50 border border-red-200 rounded text-sm text-red-800">
//                   ❌ This ride has been cancelled
//                 </div>
//               )}
//             </CardContent>
//           </Card>

//           {/* Live Updates */}
//           <div className="text-center text-sm text-gray-500 pb-8">
//             <div className="flex items-center justify-center gap-2">
//               <div
//                 className={`w-2 h-2 rounded-full animate-pulse ${isConnected ? 'bg-green-600' : 'bg-red-600'}`}
//               ></div>
//               <span>{isConnected ? 'Live tracking active' : 'Reconnecting...'}</span>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }