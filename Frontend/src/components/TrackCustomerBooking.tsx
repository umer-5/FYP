//For testing use the second version of the code as it contains the simulation of driver location updates via socket. 
// The first version is the original code without the simulation and dynamic route updates.

// "use client"

// import { useState, useRef, useEffect } from "react"
// import { useNavigate } from "react-router-dom"
// import {
//   MapPin,
//   Phone,
//   MessageSquare,
//   Navigation,
//   Car,
//   Clock,
//   AlertCircle,
//   CheckCircle,
//   User,
//   CreditCard,
//   Route as RouteIcon,
//   Share2,
//   X,
//   ChevronDown,
//   ChevronUp,
//   Shield,
//   Star,
//   Wifi,
//   WifiOff,
// } from "lucide-react"
// import { SkyMoveLogoLoader } from "@/components/SkyMoveLogoLoader"
// import { Button } from "@/components/ui/button"
// import axios from "axios"
// import L from "leaflet"
// import "leaflet/dist/leaflet.css"
// import io, { Socket } from "socket.io-client"
// import { useToast } from "@/hooks/use-toast"
// import {
//   appHeaderBar,
//   appHeaderBarInner,
//   appPageBackground,
//   appPageBody,
// } from "@/lib/app-shell"

// // Fix Leaflet default marker icon issue
// delete (L.Icon.Default.prototype as any)._getIconUrl
// L.Icon.Default.mergeOptions({
//   iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
//   iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
//   shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
// })

// const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000"

// interface Coordinates {
//   lat: number
//   lng: number
//   lastUpdated?: Date
// }

// interface ETAInfo {
//   distanceText: string
//   durationText: string
//   distanceValue: number
//   durationValue: number
//   lastUpdated: Date
// }

// interface DriverInfo {
//   name: string
//   phone: string
//   vehicleMake: string
//   vehicleModel: string
//   plateNumber: string
//   fullName?: string
//   phoneNumber?: string
//   picture?: string
//   rating?: number
// }

// interface BookingData {
//   _id: string
//   passengerName: string
//   passengerPhone: string
//   tripType: string
//   bookingDateTime: string
//   pickupLocation: string
//   dropoffLocation: string
//   pickupCoords?: Coordinates
//   dropoffCoords?: Coordinates
//   via: any[]
//   vehicleType: string
//   status: string
//   otpCode?: string
//   otpExpiresAt?: string
//   payment?: {
//     method?: string
//     amount?: number
//     status?: string
//   }
//   driverInfoSnapshot?: DriverInfo
//   assignedDriver?: string | DriverInfo
//   driverLocation?: Coordinates
//   eta?: ETAInfo
//   routePolyline?: string | [number, number][]
//   navigationLinkForDriver?: string
//   trackingLinkForCustomer?: string
//   paymentLink?: string
//   noteForDriver?: string
//   serviceType?: string
// }

// interface CustomerTrackingProps {
//   bookingId: string
// }

// const CustomerTracking = ({ bookingId }: CustomerTrackingProps) => {
//   const navigate = useNavigate()
//   const { toast } = useToast()
  
//   const [booking, setBooking] = useState<BookingData | null>(null)
//   const [isLoading, setIsLoading] = useState(true)
//   const [error, setError] = useState<string | null>(null)
//   const [driverLocation, setDriverLocation] = useState<Coordinates | null>(null)
//   const [eta, setEta] = useState<ETAInfo | null>(null)
//   const [showDetails, setShowDetails] = useState(false)
//   const [connectionStatus, setConnectionStatus] = useState<"connecting" | "connected" | "disconnected">("connecting")
//   const [reconnectAttempts, setReconnectAttempts] = useState(0)
//   const [currentRouteType, setCurrentRouteType] = useState<'driver-to-pickup' | 'driver-to-destination' | 'static' | null>(null)
  
//   const mapRef = useRef<HTMLDivElement>(null)
//   const mapInstanceRef = useRef<L.Map | null>(null)
//   const driverMarkerRef = useRef<L.Marker | null>(null)
//   const pickupMarkerRef = useRef<L.Marker | null>(null)
//   const dropoffMarkerRef = useRef<L.Marker | null>(null)
//   const dynamicRouteLayerRef = useRef<L.Polyline | null>(null)
//   const staticRouteLayerRef = useRef<L.Polyline | null>(null)
//   const socketRef = useRef<Socket | null>(null)
//   const hasInitializedRef = useRef(false)
//   const routeApiThrottleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
//   const routeApiAbortRef = useRef<AbortController | null>(null)
//   const lastRouteApiAttemptRef = useRef(0)
//   /** Minimum gap between OpenRoute calls (socket can emit driverLocation very frequently). */
//   const ROUTE_API_MIN_INTERVAL_MS = 12000
//   const ROUTE_MAP_SETTLE_MS = 500

//   // Helper function to check if ride is in progress
//   const isRideInProgress = (status: string) => {
//     return status === 'in-progress' || status === 'ongoing' || status === 'enroute'
//   }

//   // Helper function to check if ride is pre-start (driver assigned but not started)
//   const isRidePreStart = (status: string) => {
//     return status === 'driver-assigned' || status === 'confirmed' || status === 'assigned'
//   }

//   // Fetch booking details
//   useEffect(() => {
//     const fetchBooking = async () => {
//       try {
//         setIsLoading(true)
//         console.log(`📡 Fetching booking ${bookingId} from ${BACKEND_URL}`)
        
//         const token = localStorage.getItem('token') || localStorage.getItem('authToken')
//         const headers = token ? { Authorization: `Bearer ${token}` } : {}
        
//         const response = await axios.get(
//           `${BACKEND_URL}/api/liveTracking/booking/${bookingId}`,
//           { headers }
//         )

//         let bookingData = response.data.booking || response.data
        
//         console.log('📦 Raw API response:', response.data)
//         console.log('📋 Extracted booking data:', bookingData)

//         // Parse routePolyline if it's a JSON string
//         if (bookingData.routePolyline && typeof bookingData.routePolyline === 'string') {
//           try {
//             bookingData.routePolyline = JSON.parse(bookingData.routePolyline)
//           } catch (e) {
//             console.warn("Failed to parse routePolyline:", e)
//           }
//         }

//         console.log('✅ Booking data loaded successfully')
//         console.log('📋 Status:', bookingData.status)
//         console.log('📍 Pickup coords:', bookingData.pickupCoords)
//         console.log('📍 Dropoff coords:', bookingData.dropoffCoords)
//         console.log('🚗 Driver location from API:', bookingData.driverLocation)
        
//         setBooking(bookingData)
        
//         // Set driver location
//         const initialDriverLocation = bookingData.driverLocation
//         console.log('🚗 Using driver location:', initialDriverLocation)
//         if (initialDriverLocation?.lat && initialDriverLocation?.lng) {
//           setDriverLocation(initialDriverLocation)
//         }
        
//         setEta(bookingData.eta || null)
//         setError(null)
//       } catch (err: any) {
//         console.error("❌ Failed to fetch booking:", err)
//         const errorMessage = err.response?.data?.error || err.response?.data?.message || "Failed to load booking details"
//         setError(errorMessage)
//         toast({
//           title: "Error",
//           description: errorMessage,
//           variant: "destructive",
//         })
//       } finally {
//         setIsLoading(false)
//       }
//     }

//     if (bookingId && !hasInitializedRef.current) {
//       hasInitializedRef.current = true
//       fetchBooking()
//     }
//   }, [bookingId, toast])

//   // Calculate and draw route when status/endpoints change; throttle heavily on driver GPS updates
//   // so we do not hit OpenRouteService / backend limits (socket can emit many times per second).
//   useEffect(() => {
//     if (!booking || !driverLocation) {
//       return
//     }

//     let destination: Coordinates | null | undefined = null
//     let routeType: 'driver-to-pickup' | 'driver-to-destination' = 'driver-to-pickup'

//     if (isRidePreStart(booking.status)) {
//       destination = booking.pickupCoords
//       routeType = 'driver-to-pickup'
//     } else if (isRideInProgress(booking.status)) {
//       destination = booking.dropoffCoords
//       routeType = 'driver-to-destination'
//     }

//     if (!destination?.lat || !destination?.lng) {
//       return
//     }

//     if (routeApiThrottleTimerRef.current) {
//       clearTimeout(routeApiThrottleTimerRef.current)
//       routeApiThrottleTimerRef.current = null
//     }
//     routeApiAbortRef.current?.abort()

//     const controller = new AbortController()
//     routeApiAbortRef.current = controller

//     const run = async () => {
//       if (!mapInstanceRef.current) {
//         console.log('⏸️ Skipping route calculation: map not ready')
//         return
//       }

//       console.log('🗺️ Starting route calculation (throttled)')
//       console.log('   Booking status:', booking.status)
//       console.log('   Driver location:', driverLocation)

//       try {
//         lastRouteApiAttemptRef.current = Date.now()
//         const response = await axios.post(
//           `${BACKEND_URL}/api/airport/calculate-route`,
//           {
//             from: { lat: driverLocation.lat, lng: driverLocation.lng },
//             to: { lat: destination!.lat, lng: destination!.lng },
//           },
//           { signal: controller.signal }
//         )

//         if (controller.signal.aborted) return

//         if (response.data?.coordinates?.length) {
//           setEta({
//             distanceText: response.data.distanceText,
//             durationText: response.data.durationText,
//             distanceValue: response.data.distance,
//             durationValue: response.data.duration,
//             lastUpdated: new Date(),
//           })
//           setCurrentRouteType(routeType)
//           updateDynamicRoute(response.data.coordinates, routeType)
//         }
//       } catch (error) {
//         if (axios.isAxiosError(error) && error.code === 'ERR_CANCELED') return
//         console.error('❌ Failed to calculate route:', error)
//         if (axios.isAxiosError(error)) {
//           console.error('   Error details:', error.response?.data)
//         }
//       }
//     }

//     const now = Date.now()
//     const waitMs =
//       Math.max(0, ROUTE_API_MIN_INTERVAL_MS - (now - lastRouteApiAttemptRef.current)) +
//       ROUTE_MAP_SETTLE_MS

//     routeApiThrottleTimerRef.current = setTimeout(() => {
//       routeApiThrottleTimerRef.current = null
//       void run()
//     }, waitMs)

//     return () => {
//       if (routeApiThrottleTimerRef.current) {
//         clearTimeout(routeApiThrottleTimerRef.current)
//         routeApiThrottleTimerRef.current = null
//       }
//       controller.abort()
//     }
//   }, [
//     booking?.status,
//     driverLocation?.lat,
//     driverLocation?.lng,
//     booking?.pickupCoords?.lat,
//     booking?.pickupCoords?.lng,
//     booking?.dropoffCoords?.lat,
//     booking?.dropoffCoords?.lng,
//   ])

//   // Initialize Socket.IO connection
//   useEffect(() => {
//     if (!booking?._id) {
//       console.log('⏳ Waiting for booking data before initializing socket...')
//       return
//     }

//     if (socketRef.current?.connected) {
//       console.log('✅ Socket already connected, skipping initialization')
//       return
//     }

//     console.log(`🔌 Initializing Socket.IO connection to ${BACKEND_URL}`)
    
//     const token = localStorage.getItem('token') || localStorage.getItem('authToken')
    
//     const socket = io(BACKEND_URL, {
//       auth: token ? { token: `Bearer ${token}` } : {},
//       transports: ['websocket', 'polling'],
//       reconnection: true,
//       reconnectionDelay: 1000,
//       reconnectionDelayMax: 5000,
//       reconnectionAttempts: 10,
//       timeout: 20000,
//     })

//     socketRef.current = socket

//     socket.on('connect', () => {
//       console.log("✅ Socket connected successfully, ID:", socket.id)
//       setConnectionStatus("connected")
//       setReconnectAttempts(0)
//       socket.emit('joinBooking', { bookingId: booking._id })
//     })

//     socket.on('joinedBooking', (data) => {
//       console.log('✅ Successfully joined booking room:', data)
//       toast({
//         title: "Connected",
//         description: "Live tracking is now active",
//       })
//     })

//     socket.on('connected', (data) => {
//       console.log('✅ Server confirmed connection:', data)
//     })

//     socket.on('disconnect', (reason) => {
//       console.log("❌ Socket disconnected, reason:", reason)
//       setConnectionStatus("disconnected")
//       if (reason === 'io server disconnect') {
//         socket.connect()
//       }
//     })

//     socket.on('connect_error', (error) => {
//       console.error("❌ Socket connection error:", error)
//       setConnectionStatus("disconnected")
//       setReconnectAttempts(prev => prev + 1)
//     })

//     socket.on('reconnect_attempt', (attemptNumber) => {
//       console.log(`🔄 Reconnection attempt ${attemptNumber}`)
//       setConnectionStatus("connecting")
//     })

//     socket.on('reconnect', (attemptNumber) => {
//       console.log(`✅ Reconnected after ${attemptNumber} attempts`)
//       setConnectionStatus("connected")
//       setReconnectAttempts(0)
//       socket.emit('joinBooking', { bookingId: booking._id })
//       toast({
//         title: "Reconnected",
//         description: "Live tracking resumed",
//       })
//     })

//     // 🚗 Driver location updates with dynamic polyline
//     socket.on('driverLocation', (data) => {
//       console.log("📍 Driver location update received:", data)
      
//       const dataBookingId = typeof data.bookingId === 'string' 
//         ? data.bookingId 
//         : data.bookingId?.toString()
      
//       if (dataBookingId === booking._id && data.lat != null && data.lng != null) {
//         console.log('✅ Updating driver location from socket')
//         console.log('   New location:', { lat: data.lat, lng: data.lng })
//         console.log('   Route type:', data.routeType)
//         console.log('   Polyline points:', data.routePolyline?.length || 0)
        
//         setDriverLocation({
//           lat: data.lat,
//           lng: data.lng,
//           lastUpdated: new Date()
//         })
        
//         if (data.eta) {
//           console.log('   Updating ETA:', data.eta)
//           setEta(data.eta)
//         }
        
//         if (data.routeType) {
//           setCurrentRouteType(data.routeType)
//         }
        
//         if (data.routePolyline && mapInstanceRef.current) {
//           console.log('   Drawing route from socket data')
//           updateDynamicRoute(data.routePolyline, data.routeType)
//         }
//       }
//     })

//     socket.on('bookingUpdated', (updatedBooking) => {
//       console.log("📋 Booking updated:", updatedBooking)
      
//       const updatedId = typeof updatedBooking._id === 'string'
//         ? updatedBooking._id
//         : updatedBooking._id?.toString()
      
//       if (updatedId === booking._id) {
//         console.log('✅ Updating booking data')
//         console.log('   Old status:', booking.status, '→ New status:', updatedBooking.status)
        
//         setBooking(updatedBooking)
        
//         if (updatedBooking.driverLocation?.lat != null && updatedBooking.driverLocation?.lng != null) {
//           setDriverLocation(updatedBooking.driverLocation)
//         }
//         if (updatedBooking.eta) {
//           setEta(updatedBooking.eta)
//         }
//       }
//     })

//     socket.on('error', (error) => {
//       console.error('❌ Socket error:', error)
//       toast({
//         title: "Connection Error",
//         description: error.message || "An error occurred",
//         variant: "destructive",
//       })
//     })

//     return () => {
//       console.log("🔌 Cleaning up socket connection")
//       if (socket.connected) {
//         socket.emit('leaveBooking', { bookingId: booking._id })
//         socket.disconnect()
//       }
//     }
//   }, [booking?._id])

//   // 🗺️ Update dynamic route polyline
//   const updateDynamicRoute = (polyline: [number, number][], routeType: string) => {
//     console.log('🎨 updateDynamicRoute called')
//     console.log('   Polyline length:', polyline?.length)
//     console.log('   Route type:', routeType)
    
//     if (!mapInstanceRef.current) {
//       console.warn('⚠️ Map not available for drawing route')
//       return
//     }

//     const map = mapInstanceRef.current

//     // Remove old dynamic route
//     if (dynamicRouteLayerRef.current) {
//       console.log('   Removing old dynamic route')
//       map.removeLayer(dynamicRouteLayerRef.current)
//       dynamicRouteLayerRef.current = null
//     }

//     // Add new dynamic route with appropriate color
//     if (polyline && polyline.length > 0) {
//       const color = routeType === 'driver-to-pickup' ? '#3b82f6' : '#10b981'
      
//       console.log(`   Drawing new ${routeType} route in ${color}`)
//       console.log('   First point:', polyline[0])
//       console.log('   Last point:', polyline[polyline.length - 1])
      
//       dynamicRouteLayerRef.current = L.polyline(polyline, {
//         color: color,
//         weight: 6,
//         opacity: 0.8,
//         dashArray: '10, 10',
//       }).addTo(map)

//       console.log(`✅ Dynamic route drawn successfully`)
      
//       // Fit map to show the route
//       try {
//         const bounds = L.latLngBounds(polyline)
//         map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 })
//         console.log('   Map bounds adjusted')
//       } catch (e) {
//         console.error('   Failed to adjust map bounds:', e)
//       }
//     } else {
//       console.warn('⚠️ No polyline data to draw')
//     }
//   }

//   // Initialize map
//   useEffect(() => {
//     if (!mapRef.current || mapInstanceRef.current || !booking) return

//     try {
//       const center: [number, number] = booking.pickupCoords?.lat && booking.pickupCoords?.lng
//         ? [booking.pickupCoords.lat, booking.pickupCoords.lng]
//         : [31.5497, 74.3436]

//       console.log('🗺️ Initializing map at center:', center)
      
//       const map = L.map(mapRef.current).setView(center, 13)

//       L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
//         attribution: '© OpenStreetMap contributors',
//         maxZoom: 19,
//       }).addTo(map)

//       mapInstanceRef.current = map

//       // Add pickup marker - ONLY if ride hasn't started yet
//       if (isRidePreStart(booking.status) && booking.pickupCoords?.lat != null && booking.pickupCoords?.lng != null) {
//         console.log('📍 Adding pickup marker')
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
//           iconAnchor: [24, 48]
//         })
//         pickupMarkerRef.current = L.marker(
//           [booking.pickupCoords.lat, booking.pickupCoords.lng],
//           { icon: pickupIcon }
//         ).addTo(map)
//           .bindPopup(`<b>Pickup:</b> ${booking.pickupLocation || 'Pickup Location'}`)
//       }

//       // Add dropoff marker - ALWAYS show
//       if (booking.dropoffCoords?.lat != null && booking.dropoffCoords?.lng != null) {
//         console.log('🏁 Adding dropoff marker')
//         const dropoffIcon = L.divIcon({
//           html: `
//             <div style="background: linear-gradient(135deg, #f97015 0%, #e8640f 100%); 
//                         width: 40px; height: 40px; border-radius: 50%; 
//                         border: 4px solid white; box-shadow: 0 4px 12px rgba(249, 112, 21, 0.5);
//                         display: flex; align-items: center; justify-content: center;">
//               <span style="font-size: 24px;">🏁</span>
//             </div>
//           `,
//           className: 'dropoff-marker',
//           iconSize: [48, 48],
//           iconAnchor: [24, 48]
//         })
//         dropoffMarkerRef.current = L.marker(
//           [booking.dropoffCoords.lat, booking.dropoffCoords.lng],
//           { icon: dropoffIcon }
//         ).addTo(map)
//           .bindPopup(`<b>Dropoff:</b> ${booking.dropoffLocation || 'Dropoff Location'}`)
//       }

//       // Draw STATIC route (pickup to destination) ONLY if ride hasn't started
//       if (isRidePreStart(booking.status) && booking.routePolyline && Array.isArray(booking.routePolyline) && booking.routePolyline.length > 0) {
//         console.log('📍 Drawing static route (pickup → dropoff)')
//         staticRouteLayerRef.current = L.polyline(booking.routePolyline as [number, number][], {
//           color: "#9ca3af",
//           weight: 4,
//           opacity: 0.5,
//         }).addTo(map)

//         const bounds = L.latLngBounds(booking.routePolyline as [number, number][])
//         map.fitBounds(bounds, { padding: [80, 80] })
//       } else if (booking.pickupCoords?.lat != null && booking.pickupCoords?.lng != null && 
//                  booking.dropoffCoords?.lat != null && booking.dropoffCoords?.lng != null) {
//         const bounds = L.latLngBounds([
//           [booking.pickupCoords.lat, booking.pickupCoords.lng],
//           [booking.dropoffCoords.lat, booking.dropoffCoords.lng],
//         ])
//         map.fitBounds(bounds, { padding: [80, 80] })
//       }

//       console.log("✅ Map initialized successfully")
//     } catch (error) {
//       console.error("❌ Error initializing map:", error)
//     }

//     return () => {
//       if (mapInstanceRef.current) {
//         mapInstanceRef.current.remove()
//         mapInstanceRef.current = null
//       }
//     }
//   }, [booking])

//   // Update markers when booking status changes
//   useEffect(() => {
//     if (!mapInstanceRef.current || !booking) return

//     const map = mapInstanceRef.current

//     console.log('🔄 Status change detected, updating markers')
//     console.log('   Status:', booking.status)
//     console.log('   Is pre-start:', isRidePreStart(booking.status))
//     console.log('   Is in-progress:', isRideInProgress(booking.status))

//     // Remove pickup marker if ride has started
//     if (isRideInProgress(booking.status) && pickupMarkerRef.current) {
//       console.log('🗺️ Removing pickup marker - ride in progress')
//       map.removeLayer(pickupMarkerRef.current)
//       pickupMarkerRef.current = null
//     }

//     // Remove static route if ride has started
//     if (isRideInProgress(booking.status) && staticRouteLayerRef.current) {
//       console.log('🗺️ Removing static route - ride in progress')
//       map.removeLayer(staticRouteLayerRef.current)
//       staticRouteLayerRef.current = null
//     }

//     // Add pickup marker if ride hasn't started and marker doesn't exist
//     if (isRidePreStart(booking.status) && !pickupMarkerRef.current && booking.pickupCoords?.lat != null && booking.pickupCoords?.lng != null) {
//       console.log('🗺️ Adding pickup marker - ride not started')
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
//         iconAnchor: [24, 48]
//       })
//       pickupMarkerRef.current = L.marker(
//         [booking.pickupCoords.lat, booking.pickupCoords.lng],
//         { icon: pickupIcon }
//       ).addTo(map)
//         .bindPopup(`<b>Pickup:</b> ${booking.pickupLocation || 'Pickup Location'}`)
//     }

//   }, [booking?.status])

//   // Update driver marker when location changes
//   useEffect(() => {
//     if (!mapInstanceRef.current || !driverLocation?.lat || !driverLocation?.lng) {
//       console.log('⏸️ Skipping driver marker update:', {
//         hasMap: !!mapInstanceRef.current,
//         hasDriverLocation: !!driverLocation
//       })
//       return
//     }

//     const map = mapInstanceRef.current

//     if (driverMarkerRef.current) {
//       console.log('🚗 Updating driver marker position to:', driverLocation)
//       driverMarkerRef.current.setLatLng([driverLocation.lat, driverLocation.lng])
//     } else {
//       console.log('🚗 Creating new driver marker at:', driverLocation)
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
//         iconAnchor: [28, 56]
//       })

//       driverMarkerRef.current = L.marker(
//         [driverLocation.lat, driverLocation.lng],
//         { icon: driverIcon }
//       ).addTo(map)
//         .bindPopup(`<b>Your Driver</b><br>${getDriverName()}`)
      
//       console.log('✅ Driver marker created')
//     }
//   }, [driverLocation?.lat, driverLocation?.lng])

//   const getDriverName = () => {
//     if (!booking) return 'Driver'
//     const driverInfo = booking.driverInfoSnapshot || 
//                        (typeof booking.assignedDriver === 'object' ? booking.assignedDriver : null)
//     return driverInfo?.name || driverInfo?.fullName || 'Driver'
//   }

//   const getDriverPhone = () => {
//     if (!booking) return null
//     const driverInfo = booking.driverInfoSnapshot || 
//                        (typeof booking.assignedDriver === 'object' ? booking.assignedDriver : null)
//     return driverInfo?.phone || driverInfo?.phoneNumber || null
//   }

//   const getStatusColor = (status: string) => {
//     switch (status?.toLowerCase()) {
//       case "driver-assigned":
//       case "assigned":
//         return "bg-blue-100 text-blue-800 border-blue-300"
//       case "confirmed":
//         return "bg-green-100 text-green-800 border-green-300"
//       case "in-progress":
//       case "ongoing":
//       case "enroute":
//         return "bg-yellow-100 text-yellow-800 border-yellow-300"
//       case "completed":
//         return "bg-emerald-100 text-emerald-800 border-emerald-300"
//       case "cancelled":
//         return "bg-red-100 text-red-800 border-red-300"
//       default:
//         return "bg-gray-100 text-gray-800 border-gray-300"
//     }
//   }

//   const getStatusIcon = (status: string) => {
//     switch (status?.toLowerCase()) {
//       case "driver-assigned":
//       case "assigned":
//         return <Car className="h-5 w-5" />
//       case "confirmed":
//         return <CheckCircle className="h-5 w-5" />
//       case "in-progress":
//       case "ongoing":
//       case "enroute":
//         return <Navigation className="h-5 w-5 animate-pulse" />
//       case "completed":
//         return <CheckCircle className="h-5 w-5" />
//       case "cancelled":
//         return <X className="h-5 w-5" />
//       default:
//         return <AlertCircle className="h-5 w-5" />
//     }
//   }

//   const formatStatus = (status: string) => {
//     return status
//       ?.split('-')
//       .map(word => word.charAt(0).toUpperCase() + word.slice(1))
//       .join(' ') || 'Unknown'
//   }

//   const shareTracking = async () => {
//     if (!booking) return

//     const trackingUrl = window.location.href
//     const shareText = `Track my ride: ${booking.pickupLocation} → ${booking.dropoffLocation}\n\nDriver: ${getDriverName()}\nStatus: ${formatStatus(booking.status)}\n\n${trackingUrl}`

//     if (navigator.share) {
//       try {
//         await navigator.share({
//           title: 'Track My Ride',
//           text: shareText,
//         })
//       } catch (err) {
//         console.log("Share cancelled or failed:", err)
//       }
//     } else {
//       navigator.clipboard.writeText(shareText)
//       toast({
//         title: "Link Copied",
//         description: "Tracking link copied to clipboard!",
//       })
//     }
//   }

//   const callDriver = () => {
//     const phone = getDriverPhone()
//     if (phone) {
//       window.location.href = `tel:${phone}`
//     }
//   }

//   const messageDriver = () => {
//     const phone = getDriverPhone()
//     if (phone) {
//       window.location.href = `sms:${phone}`
//     }
//   }

//   if (isLoading) {
//     return (
//       <div className={`${appPageBackground} flex items-center justify-center`}>
//         <div className="text-center">
//           <SkyMoveLogoLoader
//             variant="full"
//             showWordmark
//             message="Loading your ride details…"
//           />
//         </div>
//       </div>
//     )
//   }

//   if (error || !booking) {
//     return (
//       <div className={`${appPageBackground} flex items-center justify-center p-4`}>
//         <div className="w-full max-w-md rounded-2xl border border-gray-200/80 bg-white p-8 shadow-xl border-t-4 border-t-red-500">
//           <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
//           <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">Unable to Load Booking</h2>
//           <p className="text-gray-600 text-center mb-6">{error || "Booking not found"}</p>
//           <Button
//             onClick={() => window.location.reload()}
//             className="w-full bg-[#f97015] hover:bg-[#e8640f] text-white font-semibold py-3 rounded-xl"
//           >
//             Try Again
//           </Button>
//         </div>
//       </div>
//     )
//   }

//   const driverInfo = booking.driverInfoSnapshot || 
//                      (typeof booking.assignedDriver === 'object' ? booking.assignedDriver : null)

//   return (
//     <div className={`${appPageBackground} flex min-h-screen flex-col`}>
//       {/* Header */}
//       <header className={`${appHeaderBar} z-10`}>
//         <div className={appHeaderBarInner}>
//           <div className="flex items-center justify-between">
//             <div className="flex items-center gap-3">
//               <div className="w-12 h-12 bg-gradient-to-br from-[#f97015] to-[#e8640f] rounded-xl flex items-center justify-center shadow-lg">
//                 <Car className="h-6 w-6 text-white" />
//               </div>
//               <div>
//                 <h1 className="text-xl font-bold text-gray-900">Track Your Ride</h1>
//                 <p className="text-sm text-gray-500">Booking #{booking._id?.slice(-8) || 'N/A'}</p>
//               </div>
//             </div>
//             <Button
//               variant="outline"
//               size="icon"
//               onClick={shareTracking}
//               className="rounded-full"
//             >
//               <Share2 className="h-5 w-5" />
//             </Button>
//           </div>
//         </div>
//       </header>

//       {/* Main Content */}
//       <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
//         {/* Map Section */}
//         <div className="flex-1 relative">
//           <div ref={mapRef} className="w-full h-[400px] lg:h-full" />

//           {/* Connection Status Indicator */}
//           <div className="absolute top-4 left-4 z-[1000]">
//             <div className={`flex items-center gap-2 px-3 py-2 rounded-full shadow-lg transition-all duration-300 ${
//               connectionStatus === "connected" 
//                 ? "bg-green-500 text-white" 
//                 : connectionStatus === "connecting"
//                 ? "bg-yellow-500 text-white animate-pulse"
//                 : "bg-red-500 text-white"
//             }`}>
//               {connectionStatus === "connected" ? (
//                 <Wifi className="w-4 h-4" />
//               ) : (
//                 <WifiOff className="w-4 h-4" />
//               )}
//               <span className="text-xs font-semibold">
//                 {connectionStatus === "connected" ? "Live" : connectionStatus === "connecting" ? "Connecting..." : "Offline"}
//               </span>
//               {reconnectAttempts > 0 && connectionStatus !== "connected" && (
//                 <span className="text-xs">({reconnectAttempts})</span>
//               )}
//             </div>
//           </div>

//           {/* Route Type Indicator */}
//           {currentRouteType && driverLocation && (
//             <div className="absolute top-16 left-4 z-[1000] bg-white/95 backdrop-blur rounded-lg shadow-lg px-3 py-2">
//               <div className="flex items-center gap-2 text-sm">
//                 <div className={`w-3 h-3 rounded-full ${
//                   currentRouteType === 'driver-to-pickup' ? 'bg-blue-500' : 'bg-green-500'
//                 }`} />
//                 <span className="font-medium text-gray-700">
//                   {currentRouteType === 'driver-to-pickup' ? 'En route to pickup' : 'Heading to destination'}
//                 </span>
//               </div>
//             </div>
//           )}

//           {/* ETA Card */}
//           {eta && driverLocation && (
//             <div className="absolute top-4 right-4 z-[1000] bg-white/95 backdrop-blur rounded-xl shadow-2xl p-4 max-w-xs border-l-4 border-[#f97015]">
//               <div className="flex items-center gap-3 mb-3">
//                 <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-amber-100 rounded-full flex items-center justify-center">
//                   <Clock className="h-6 w-6 text-[#f97015]" />
//                 </div>
//                 <div>
//                   <div className="text-2xl font-bold text-[#f97015]">{eta.durationText || 'N/A'}</div>
//                   <div className="text-xs text-gray-500">
//                     {currentRouteType === 'driver-to-pickup' ? 'Until pickup' : 'Until arrival'}
//                   </div>
//                 </div>
//               </div>
//               <div className="flex items-center gap-2 text-sm text-gray-600">
//                 <RouteIcon className="h-4 w-4" />
//                 <span>{eta.distanceText || 'N/A'} away</span>
//               </div>
//               {eta.lastUpdated && (
//                 <div className="text-xs text-gray-400 mt-2">
//                   Updated {new Date(eta.lastUpdated).toLocaleTimeString()}
//                 </div>
//               )}
//             </div>
//           )}
//         </div>

//         {/* Details Sidebar */}
//         <div className="lg:w-[400px] bg-white shadow-xl overflow-y-auto">
//           {/* Status Section */}
//           <div className="p-6 border-b bg-gradient-to-r from-orange-50 to-amber-50">
//             <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border-2 font-semibold ${getStatusColor(booking.status)}`}>
//               {getStatusIcon(booking.status)}
//               <span>{formatStatus(booking.status)}</span>
//             </div>
//           </div>

//           {/* Driver Info Section */}
//           {driverInfo && (
//             <div className="p-6 border-b">
//               <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
//                 <User className="h-5 w-5 text-[#f97015]" />
//                 Your Driver
//               </h3>
//               <div className="flex items-center gap-4 mb-4">
//                 <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center">
//                   {driverInfo.picture ? (
//                     <img src={driverInfo.picture} alt="Driver" className="w-full h-full rounded-full object-cover" />
//                   ) : (
//                     <User className="h-8 w-8 text-blue-600" />
//                   )}
//                 </div>
//                 <div className="flex-1">
//                   <div className="font-bold text-lg text-gray-900">
//                     {driverInfo.name || driverInfo.fullName || 'Driver'}
//                   </div>
//                   <div className="text-sm text-gray-600">
//                     {driverInfo.vehicleMake} {driverInfo.vehicleModel}
//                   </div>
//                   <div className="text-sm font-semibold text-gray-700 mt-1">
//                     {driverInfo.plateNumber || 'N/A'}
//                   </div>
//                 </div>
//               </div>
//               <div className="flex gap-2">
//                 <Button
//                   onClick={callDriver}
//                   className="flex-1 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-xl"
//                   disabled={!getDriverPhone()}
//                 >
//                   <Phone className="h-4 w-4 mr-2" />
//                   Call
//                 </Button>
//                 <Button
//                   onClick={messageDriver}
//                   variant="outline"
//                   className="flex-1 border-2 border-blue-500 text-blue-600 hover:bg-blue-50 font-semibold rounded-xl"
//                   disabled={!getDriverPhone()}
//                 >
//                   <MessageSquare className="h-4 w-4 mr-2" />
//                   Message
//                 </Button>
//               </div>

//               {driverInfo.rating && (
//                 <div className="mt-4 flex items-center gap-2 justify-center p-3 bg-yellow-50 rounded-xl border border-yellow-200">
//                   <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
//                   <span className="font-bold text-gray-900">{driverInfo.rating}</span>
//                   <span className="text-sm text-gray-600">rating</span>
//                 </div>
//               )}
//             </div>
//           )}

//           {/* Trip Details */}
//           <div className="p-6 border-b">
//             <button
//               onClick={() => setShowDetails(!showDetails)}
//               className="w-full flex items-center justify-between mb-4"
//             >
//               <h3 className="font-bold text-gray-900 flex items-center gap-2">
//                 <RouteIcon className="h-5 w-5 text-[#f97015]" />
//                 Trip Details
//               </h3>
//               {showDetails ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
//             </button>

//             <div className="space-y-4">
//               <div className="flex gap-3">
//                 <div className="flex flex-col items-center">
//                   <div className="w-3 h-3 rounded-full bg-green-500" />
//                   <div className="w-0.5 h-12 bg-gray-300" />
//                   <div className="w-3 h-3 rounded-full bg-[#f97015]" />
//                 </div>
//                 <div className="flex-1 space-y-4">
//                   <div>
//                     <div className="text-xs text-gray-500 mb-1">Pickup</div>
//                     <div className="font-semibold text-gray-900">{booking.pickupLocation || 'Pickup Location'}</div>
//                   </div>
//                   <div>
//                     <div className="text-xs text-gray-500 mb-1">Dropoff</div>
//                     <div className="font-semibold text-gray-900">{booking.dropoffLocation || 'Dropoff Location'}</div>
//                   </div>
//                 </div>
//               </div>

//               {showDetails && (
//                 <>
//                   {booking.bookingDateTime && (
//                     <div className="grid grid-cols-2 gap-4 pt-4 border-t">
//                       <div>
//                         <div className="text-xs text-gray-500 mb-1">Date</div>
//                         <div className="font-semibold text-gray-900">
//                           {new Date(booking.bookingDateTime).toLocaleDateString()}
//                         </div>
//                       </div>
//                       <div>
//                         <div className="text-xs text-gray-500 mb-1">Time</div>
//                         <div className="font-semibold text-gray-900">
//                           {new Date(booking.bookingDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
//                         </div>
//                       </div>
//                     </div>
//                   )}

//                   {booking.vehicleType && (
//                     <div>
//                       <div className="text-xs text-gray-500 mb-1">Vehicle Type</div>
//                       <div className="font-semibold text-gray-900">{booking.vehicleType}</div>
//                     </div>
//                   )}

//                   {booking.tripType && (
//                     <div>
//                       <div className="text-xs text-gray-500 mb-1">Trip Type</div>
//                       <div className="font-semibold text-gray-900 capitalize">{booking.tripType}</div>
//                     </div>
//                   )}

//                   {booking.noteForDriver && (
//                     <div>
//                       <div className="text-xs text-gray-500 mb-1">Note for Driver</div>
//                       <div className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">
//                         {booking.noteForDriver}
//                       </div>
//                     </div>
//                   )}
//                 </>
//               )}
//             </div>
//           </div>

//           {/* OTP Section */}
//           {booking.otpCode && (
//             <div className="p-6 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
//               <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
//                 <Shield className="h-5 w-5 text-blue-600" />
//                 Verification Code
//               </h3>
//               <div className="bg-white p-4 rounded-xl border-2 border-blue-300 text-center">
//                 <div className="text-sm text-gray-600 mb-2">Share this code with your driver</div>
//                 <div className="text-4xl font-bold text-blue-600 tracking-wider mb-2">
//                   {booking.otpCode}
//                 </div>
//                 {booking.otpExpiresAt && (
//                   <div className="text-xs text-gray-500">
//                     Expires: {new Date(booking.otpExpiresAt).toLocaleTimeString()}
//                   </div>
//                 )}
//               </div>
//             </div>
//           )}

//           {/* Payment Section */}
//           {booking.payment && (
//             <div className="p-6 border-b">
//               <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
//                 <CreditCard className="h-5 w-5 text-[#f97015]" />
//                 Payment
//               </h3>
//               <div className="space-y-3">
//                 {booking.payment.method && (
//                   <div className="flex justify-between items-center">
//                     <span className="text-gray-600">Method</span>
//                     <span className="font-semibold text-gray-900">{booking.payment.method}</span>
//                   </div>
//                 )}
//                 {booking.payment.amount != null && (
//                   <div className="flex justify-between items-center">
//                     <span className="text-gray-600">Amount</span>
//                     <span className="font-bold text-2xl text-[#f97015]">
//                       {/* PKR {Number(booking.payment.amount).toLocaleString()} */}
//                       {/* ${Number(booking.payment.amount).toFixed(2)} */}
//                       {/* The following line of code is not tested */}
//                       {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(booking.payment.amount)}
//                     </span>
//                   </div>
//                 )}
//                 {booking.payment.status && (
//                   <div className="flex justify-between items-center">
//                     <span className="text-gray-600">Status</span>
//                     <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
//                       booking.payment.status === "Paid" 
//                         ? "bg-green-100 text-green-800" 
//                         : "bg-yellow-100 text-yellow-800"
//                     }`}>
//                       {booking.payment.status}
//                     </span>
//                   </div>
//                 )}
//                 {booking.payment.status !== "Paid" && booking.paymentLink && (
//                   <Button
//                     onClick={() => navigate(`/payment?bookingId=${booking._id}`)}
//                     className="w-full bg-[#f97015] hover:bg-[#e8640f] text-white font-semibold py-3 rounded-xl mt-3"
//                   >
//                     Complete Payment
//                   </Button>
//                 )}
//               </div>
//             </div>
//           )}

//           {/* Support Section */}
//           <div className="p-6 bg-gray-50">
//             <div className="text-center">
//               <p className="text-sm text-gray-600 mb-3">Need help with your ride?</p>
//               <Button
//                 variant="outline"
//                 className="w-full border-2 border-gray-300 hover:bg-gray-100 font-semibold rounded-xl"
//               >
//                 <Phone className="h-4 w-4 mr-2" />
//                 Contact Support
//               </Button>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   )
// }

// export default CustomerTracking



"use client"

import { useState, useRef, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import {
  MapPin,
  Phone,
  MessageSquare,
  Navigation,
  Car,
  Clock,
  AlertCircle,
  CheckCircle,
  Loader2,
  User,
  CreditCard,
  Route as RouteIcon,
  Share2,
  X,
  ChevronDown,
  ChevronUp,
  Shield,
  Star,
  Wifi,
  WifiOff,
  Play,
  Square,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import axios from "axios"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import io, { Socket } from "socket.io-client"
import { useToast } from "@/hooks/use-toast"

// Fix Leaflet default marker icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
})

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000"

interface Coordinates {
  lat: number
  lng: number
  lastUpdated?: Date
}

interface ETAInfo {
  distanceText: string
  durationText: string
  distanceValue: number
  durationValue: number
  lastUpdated: Date
}

interface DriverInfo {
  name: string
  phone: string
  vehicleMake: string
  vehicleModel: string
  plateNumber: string
  fullName?: string
  phoneNumber?: string
  picture?: string
  rating?: number
}

interface BookingData {
  _id: string
  passengerName: string
  passengerPhone: string
  tripType: string
  bookingDateTime: string
  pickupLocation: string
  dropoffLocation: string
  pickupCoords?: Coordinates
  dropoffCoords?: Coordinates
  via: any[]
  vehicleType: string
  status: string
  otpCode?: string
  otpExpiresAt?: string
  payment?: {
    method?: string
    amount?: number
    status?: string
  }
  driverInfoSnapshot?: DriverInfo
  assignedDriver?: string | DriverInfo
  driverLocation?: Coordinates
  eta?: ETAInfo
  routePolyline?: string | [number, number][]
  navigationLinkForDriver?: string
  trackingLinkForCustomer?: string
  paymentLink?: string
  noteForDriver?: string
  serviceType?: string
}

interface CustomerTrackingProps {
  bookingId: string
}

const CustomerTracking = ({ bookingId }: CustomerTrackingProps) => {
  const navigate = useNavigate()
  const { toast } = useToast()
  
  const [booking, setBooking] = useState<BookingData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [driverLocation, setDriverLocation] = useState<Coordinates | null>(null)
  const [eta, setEta] = useState<ETAInfo | null>(null)
  const [showDetails, setShowDetails] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<"connecting" | "connected" | "disconnected">("connecting")
  const [reconnectAttempts, setReconnectAttempts] = useState(0)
  const [currentRouteType, setCurrentRouteType] = useState<'driver-to-pickup' | 'driver-to-destination' | 'static' | null>(null)
  const [isSimulating, setIsSimulating] = useState(false)
  
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const driverMarkerRef = useRef<L.Marker | null>(null)
  const pickupMarkerRef = useRef<L.Marker | null>(null)
  const dropoffMarkerRef = useRef<L.Marker | null>(null)
  const dynamicRouteLayerRef = useRef<L.Polyline | null>(null)
  const staticRouteLayerRef = useRef<L.Polyline | null>(null)
  const socketRef = useRef<Socket | null>(null)
  const hasInitializedRef = useRef(false)
  const simulationIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const simulationRouteRef = useRef<[number, number][]>([])
  const simulationIndexRef = useRef(0)

  // Helper function to check if ride is in progress
  const isRideInProgress = (status: string) => {
    return status === 'in-progress' || status === 'ongoing' || status === 'enroute'
  }

  // Helper function to check if ride is pre-start (driver assigned but not started)
  const isRidePreStart = (status: string) => {
    return status === 'driver-assigned' || status === 'confirmed' || status === 'assigned'
  }

  // Simulation function
  const startSimulation = async () => {
    if (!booking) {
      toast({
        title: "Error",
        description: "No booking data available",
        variant: "destructive",
      })
      return
    }

    setIsSimulating(true)
    toast({
      title: "Simulation Started",
      description: "Driver movement is now being simulated",
    })

    // Determine route for simulation
    let startPoint: Coordinates | null = null
    let endPoint: Coordinates | null = null

    if (isRidePreStart(booking.status)) {
      // Simulate from current driver location (or random point) to pickup
      startPoint = driverLocation || {
        lat: booking.pickupCoords!.lat + (Math.random() - 0.5) * 0.05,
        lng: booking.pickupCoords!.lng + (Math.random() - 0.5) * 0.05,
      }
      endPoint = booking.pickupCoords!
    } else if (isRideInProgress(booking.status)) {
      // Simulate from pickup to dropoff
      startPoint = booking.pickupCoords!
      endPoint = booking.dropoffCoords!
    }

    if (!startPoint || !endPoint) {
      toast({
        title: "Error",
        description: "Invalid route for simulation",
        variant: "destructive",
      })
      setIsSimulating(false)
      return
    }

    try {
      // Get route from backend
      const response = await axios.post(`${BACKEND_URL}/api/airport/calculate-route`, {
        from: { lat: startPoint.lat, lng: startPoint.lng },
        to: { lat: endPoint.lat, lng: endPoint.lng }
      })

      if (response.data && response.data.coordinates) {
        simulationRouteRef.current = response.data.coordinates
        simulationIndexRef.current = 0

        // Start moving along the route
        simulationIntervalRef.current = setInterval(() => {
          if (simulationIndexRef.current >= simulationRouteRef.current.length - 1) {
            stopSimulation()
            toast({
              title: "Simulation Complete",
              description: "Driver has reached destination",
            })
            return
          }

          const currentPoint = simulationRouteRef.current[simulationIndexRef.current]
          
          // Update driver location
          setDriverLocation({
            lat: currentPoint[0],
            lng: currentPoint[1],
            lastUpdated: new Date()
          })

          // Calculate remaining distance and time
          const remainingPoints = simulationRouteRef.current.slice(simulationIndexRef.current)
          let remainingDistance = 0
          
          for (let i = 0; i < remainingPoints.length - 1; i++) {
            const [lat1, lng1] = remainingPoints[i]
            const [lat2, lng2] = remainingPoints[i + 1]
            remainingDistance += calculateDistance(lat1, lng1, lat2, lng2)
          }

          const remainingTime = Math.ceil((remainingDistance / 40) * 60) // Assuming 40 km/h average speed

          setEta({
            distanceText: `${remainingDistance.toFixed(1)} km`,
            durationText: `${remainingTime} min`,
            distanceValue: remainingDistance * 1000,
            durationValue: remainingTime * 60,
            lastUpdated: new Date()
          })

          simulationIndexRef.current++
        }, 1000) // Update every 1 second
      }
    } catch (error) {
      console.error('Failed to start simulation:', error)
      toast({
        title: "Simulation Error",
        description: "Failed to generate route",
        variant: "destructive",
      })
      setIsSimulating(false)
    }
  }

  const stopSimulation = () => {
    if (simulationIntervalRef.current) {
      clearInterval(simulationIntervalRef.current)
      simulationIntervalRef.current = null
    }
    setIsSimulating(false)
    simulationRouteRef.current = []
    simulationIndexRef.current = 0
    
    toast({
      title: "Simulation Stopped",
      description: "Driver movement simulation ended",
    })
  }

  // Calculate distance between two coordinates (in km)
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371 // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLon = ((lon2 - lon1) * Math.PI) / 180
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  // Cleanup simulation on unmount
  useEffect(() => {
    return () => {
      if (simulationIntervalRef.current) {
        clearInterval(simulationIntervalRef.current)
      }
    }
  }, [])

  // Fetch booking details
  useEffect(() => {
    const fetchBooking = async () => {
      try {
        setIsLoading(true)
        console.log(`📡 Fetching booking ${bookingId} from ${BACKEND_URL}`)
        
        const token = localStorage.getItem('token') || localStorage.getItem('authToken')
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        
        const response = await axios.get(
          `${BACKEND_URL}/api/liveTracking/booking/${bookingId}`,
          { headers }
        )

        let bookingData = response.data.booking || response.data
        
        console.log('📦 Raw API response:', response.data)
        console.log('📋 Extracted booking data:', bookingData)

        // Parse routePolyline if it's a JSON string
        if (bookingData.routePolyline && typeof bookingData.routePolyline === 'string') {
          try {
            bookingData.routePolyline = JSON.parse(bookingData.routePolyline)
          } catch (e) {
            console.warn("Failed to parse routePolyline:", e)
          }
        }

        console.log('✅ Booking data loaded successfully')
        console.log('📋 Status:', bookingData.status)
        console.log('📍 Pickup coords:', bookingData.pickupCoords)
        console.log('📍 Dropoff coords:', bookingData.dropoffCoords)
        console.log('🚗 Driver location from API:', bookingData.driverLocation)
        
        setBooking(bookingData)
        
        // Set driver location
        const initialDriverLocation = bookingData.driverLocation
        console.log('🚗 Using driver location:', initialDriverLocation)
        if (initialDriverLocation?.lat && initialDriverLocation?.lng) {
          setDriverLocation(initialDriverLocation)
        }
        
        setEta(bookingData.eta || null)
        setError(null)
      } catch (err: any) {
        console.error("❌ Failed to fetch booking:", err)
        const errorMessage = err.response?.data?.error || err.response?.data?.message || "Failed to load booking details"
        setError(errorMessage)
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    if (bookingId && !hasInitializedRef.current) {
      hasInitializedRef.current = true
      fetchBooking()
    }
  }, [bookingId, toast])

  // Calculate and draw route whenever driver location or booking status changes
  useEffect(() => {
    const calculateAndDrawRoute = async () => {
      if (!booking || !driverLocation || !mapInstanceRef.current) {
        console.log('⏸️ Skipping route calculation:', {
          hasBooking: !!booking,
          hasDriverLocation: !!driverLocation,
          hasMap: !!mapInstanceRef.current
        })
        return
      }

      console.log('🗺️ Starting route calculation')
      console.log('   Booking status:', booking.status)
      console.log('   Driver location:', driverLocation)
      
      // Determine destination based on booking status
      let destination = null
      let routeType: 'driver-to-pickup' | 'driver-to-destination' = 'driver-to-pickup'
      
      // Before ride starts: show route to pickup
      if (isRidePreStart(booking.status)) {
        destination = booking.pickupCoords
        routeType = 'driver-to-pickup'
        console.log('   Route type: Driver → Pickup')
      } 
      // After ride starts: show route to dropoff
      else if (isRideInProgress(booking.status)) {
        destination = booking.dropoffCoords
        routeType = 'driver-to-destination'
        console.log('   Route type: Driver → Dropoff')
      }

      if (!destination?.lat || !destination?.lng) {
        console.warn('⚠️ No valid destination for route calculation')
        return
      }

      console.log('   Destination:', destination)

      try {
        console.log(`📍 Calling route API...`)
        
        // Call backend route calculation API
        const response = await axios.post(`${BACKEND_URL}/api/airport/calculate-route`, {
          from: { lat: driverLocation.lat, lng: driverLocation.lng },
          to: { lat: destination.lat, lng: destination.lng }
        })

        console.log('✅ Route API response:', response.data)

        if (response.data && response.data.coordinates) {
          console.log('   Coordinates count:', response.data.coordinates.length)
          
          // Only update ETA if not simulating (simulation handles its own ETA)
          if (!isSimulating) {
            setEta({
              distanceText: response.data.distanceText,
              durationText: response.data.durationText,
              distanceValue: response.data.distance,
              durationValue: response.data.duration,
              lastUpdated: new Date()
            })
          }

          // Update route type
          setCurrentRouteType(routeType)

          // Draw the route
          console.log('   Drawing route on map...')
          updateDynamicRoute(response.data.coordinates, routeType)
        } else {
          console.warn('⚠️ No coordinates in route response')
        }
      } catch (error) {
        console.error('❌ Failed to calculate route:', error)
        if (axios.isAxiosError(error)) {
          console.error('   Error details:', error.response?.data)
        }
      }
    }

    // Small delay to ensure map is fully loaded
    const timeoutId = setTimeout(() => {
      calculateAndDrawRoute()
    }, 500)

    return () => clearTimeout(timeoutId)
  }, [booking?.status, driverLocation?.lat, driverLocation?.lng, booking?.pickupCoords, booking?.dropoffCoords, isSimulating])

  // Initialize Socket.IO connection
  useEffect(() => {
    if (!booking?._id) {
      console.log('⏳ Waiting for booking data before initializing socket...')
      return
    }

    if (socketRef.current?.connected) {
      console.log('✅ Socket already connected, skipping initialization')
      return
    }

    console.log(`🔌 Initializing Socket.IO connection to ${BACKEND_URL}`)
    
    const token = localStorage.getItem('token') || localStorage.getItem('authToken')
    
    const socket = io(BACKEND_URL, {
      auth: token ? { token: `Bearer ${token}` } : {},
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 10,
      timeout: 20000,
    })

    socketRef.current = socket

    socket.on('connect', () => {
      console.log("✅ Socket connected successfully, ID:", socket.id)
      setConnectionStatus("connected")
      setReconnectAttempts(0)
      socket.emit('joinBooking', { bookingId: booking._id })
    })

    socket.on('joinedBooking', (data) => {
      console.log('✅ Successfully joined booking room:', data)
      toast({
        title: "Connected",
        description: "Live tracking is now active",
      })
    })

    socket.on('connected', (data) => {
      console.log('✅ Server confirmed connection:', data)
    })

    socket.on('disconnect', (reason) => {
      console.log("❌ Socket disconnected, reason:", reason)
      setConnectionStatus("disconnected")
      if (reason === 'io server disconnect') {
        socket.connect()
      }
    })

    socket.on('connect_error', (error) => {
      console.error("❌ Socket connection error:", error)
      setConnectionStatus("disconnected")
      setReconnectAttempts(prev => prev + 1)
    })

    socket.on('reconnect_attempt', (attemptNumber) => {
      console.log(`🔄 Reconnection attempt ${attemptNumber}`)
      setConnectionStatus("connecting")
    })

    socket.on('reconnect', (attemptNumber) => {
      console.log(`✅ Reconnected after ${attemptNumber} attempts`)
      setConnectionStatus("connected")
      setReconnectAttempts(0)
      socket.emit('joinBooking', { bookingId: booking._id })
      toast({
        title: "Reconnected",
        description: "Live tracking resumed",
      })
    })

    // 🚗 Driver location updates with dynamic polyline
    socket.on('driverLocation', (data) => {
      console.log("📍 Driver location update received:", data)
      
      // Ignore socket updates during simulation
      if (isSimulating) {
        console.log('🎮 Ignoring socket update - simulation active')
        return
      }
      
      const dataBookingId = typeof data.bookingId === 'string' 
        ? data.bookingId 
        : data.bookingId?.toString()
      
      if (dataBookingId === booking._id && data.lat != null && data.lng != null) {
        console.log('✅ Updating driver location from socket')
        console.log('   New location:', { lat: data.lat, lng: data.lng })
        console.log('   Route type:', data.routeType)
        console.log('   Polyline points:', data.routePolyline?.length || 0)
        
        setDriverLocation({
          lat: data.lat,
          lng: data.lng,
          lastUpdated: new Date()
        })
        
        if (data.eta) {
          console.log('   Updating ETA:', data.eta)
          setEta(data.eta)
        }
        
        if (data.routeType) {
          setCurrentRouteType(data.routeType)
        }
        
        if (data.routePolyline && mapInstanceRef.current) {
          console.log('   Drawing route from socket data')
          updateDynamicRoute(data.routePolyline, data.routeType)
        }
      }
    })

    socket.on('bookingUpdated', (updatedBooking) => {
      console.log("📋 Booking updated:", updatedBooking)
      
      const updatedId = typeof updatedBooking._id === 'string'
        ? updatedBooking._id
        : updatedBooking._id?.toString()
      
      if (updatedId === booking._id) {
        console.log('✅ Updating booking data')
        console.log('   Old status:', booking.status, '→ New status:', updatedBooking.status)
        
        setBooking(updatedBooking)
        
        if (!isSimulating && updatedBooking.driverLocation?.lat != null && updatedBooking.driverLocation?.lng != null) {
          setDriverLocation(updatedBooking.driverLocation)
        }
        if (!isSimulating && updatedBooking.eta) {
          setEta(updatedBooking.eta)
        }
      }
    })

    socket.on('error', (error) => {
      console.error('❌ Socket error:', error)
      toast({
        title: "Connection Error",
        description: error.message || "An error occurred",
        variant: "destructive",
      })
    })

    return () => {
      console.log("🔌 Cleaning up socket connection")
      if (socket.connected) {
        socket.emit('leaveBooking', { bookingId: booking._id })
        socket.disconnect()
      }
    }
  }, [booking?._id, isSimulating])

  // 🗺️ Update dynamic route polyline
  const updateDynamicRoute = (polyline: [number, number][], routeType: string) => {
    console.log('🎨 updateDynamicRoute called')
    console.log('   Polyline length:', polyline?.length)
    console.log('   Route type:', routeType)
    
    if (!mapInstanceRef.current) {
      console.warn('⚠️ Map not available for drawing route')
      return
    }

    const map = mapInstanceRef.current

    // Remove old dynamic route
    if (dynamicRouteLayerRef.current) {
      console.log('   Removing old dynamic route')
      map.removeLayer(dynamicRouteLayerRef.current)
      dynamicRouteLayerRef.current = null
    }

    // Add new dynamic route with appropriate color
    if (polyline && polyline.length > 0) {
      const color = routeType === 'driver-to-pickup' ? '#3b82f6' : '#10b981'
      
      console.log(`   Drawing new ${routeType} route in ${color}`)
      console.log('   First point:', polyline[0])
      console.log('   Last point:', polyline[polyline.length - 1])
      
      dynamicRouteLayerRef.current = L.polyline(polyline, {
        color: color,
        weight: 6,
        opacity: 0.8,
        dashArray: '10, 10',
      }).addTo(map)

      console.log(`✅ Dynamic route drawn successfully`)
      
      // Fit map to show the route
      try {
        const bounds = L.latLngBounds(polyline)
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 })
        console.log('   Map bounds adjusted')
      } catch (e) {
        console.error('   Failed to adjust map bounds:', e)
      }
    } else {
      console.warn('⚠️ No polyline data to draw')
    }
  }

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current || !booking) return

    try {
      const center: [number, number] = booking.pickupCoords?.lat && booking.pickupCoords?.lng
        ? [booking.pickupCoords.lat, booking.pickupCoords.lng]
        : [31.5497, 74.3436]

      console.log('🗺️ Initializing map at center:', center)
      
      const map = L.map(mapRef.current).setView(center, 13)

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map)

      mapInstanceRef.current = map

      // Add pickup marker - ONLY if ride hasn't started yet
      if (isRidePreStart(booking.status) && booking.pickupCoords?.lat != null && booking.pickupCoords?.lng != null) {
        console.log('📍 Adding pickup marker')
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
          iconAnchor: [24, 48]
        })
        pickupMarkerRef.current = L.marker(
          [booking.pickupCoords.lat, booking.pickupCoords.lng],
          { icon: pickupIcon }
        ).addTo(map)
          .bindPopup(`<b>Pickup:</b> ${booking.pickupLocation || 'Pickup Location'}`)
      }

      // Add dropoff marker - ALWAYS show
      if (booking.dropoffCoords?.lat != null && booking.dropoffCoords?.lng != null) {
        console.log('🏁 Adding dropoff marker')
        const dropoffIcon = L.divIcon({
          html: `
            <div style="background: linear-gradient(135deg, #f97015 0%, #e8640f 100%); 
                        width: 40px; height: 40px; border-radius: 50%; 
                        border: 4px solid white; box-shadow: 0 4px 12px rgba(249, 112, 21, 0.5);
                        display: flex; align-items: center; justify-content: center;">
              <span style="font-size: 24px;">🏁</span>
            </div>
          `,
          className: 'dropoff-marker',
          iconSize: [48, 48],
          iconAnchor: [24, 48]
        })
        dropoffMarkerRef.current = L.marker(
          [booking.dropoffCoords.lat, booking.dropoffCoords.lng],
          { icon: dropoffIcon }
        ).addTo(map)
          .bindPopup(`<b>Dropoff:</b> ${booking.dropoffLocation || 'Dropoff Location'}`)
      }

      // Draw STATIC route (pickup to destination) ONLY if ride hasn't started
      if (isRidePreStart(booking.status) && booking.routePolyline && Array.isArray(booking.routePolyline) && booking.routePolyline.length > 0) {
        console.log('📍 Drawing static route (pickup → dropoff)')
        staticRouteLayerRef.current = L.polyline(booking.routePolyline as [number, number][], {
          color: "#9ca3af",
          weight: 4,
          opacity: 0.5,
        }).addTo(map)

        const bounds = L.latLngBounds(booking.routePolyline as [number, number][])
        map.fitBounds(bounds, { padding: [80, 80] })
      } else if (booking.pickupCoords?.lat != null && booking.pickupCoords?.lng != null && 
                 booking.dropoffCoords?.lat != null && booking.dropoffCoords?.lng != null) {
        const bounds = L.latLngBounds([
          [booking.pickupCoords.lat, booking.pickupCoords.lng],
          [booking.dropoffCoords.lat, booking.dropoffCoords.lng],
        ])
        map.fitBounds(bounds, { padding: [80, 80] })
      }

      console.log("✅ Map initialized successfully")
    } catch (error) {
      console.error("❌ Error initializing map:", error)
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [booking])

  // Update markers when booking status changes
  useEffect(() => {
    if (!mapInstanceRef.current || !booking) return

    const map = mapInstanceRef.current

    console.log('🔄 Status change detected, updating markers')
    console.log('   Status:', booking.status)
    console.log('   Is pre-start:', isRidePreStart(booking.status))
    console.log('   Is in-progress:', isRideInProgress(booking.status))

    // Remove pickup marker if ride has started
    if (isRideInProgress(booking.status) && pickupMarkerRef.current) {
      console.log('🗺️ Removing pickup marker - ride in progress')
      map.removeLayer(pickupMarkerRef.current)
      pickupMarkerRef.current = null
    }

    // Remove static route if ride has started
    if (isRideInProgress(booking.status) && staticRouteLayerRef.current) {
      console.log('🗺️ Removing static route - ride in progress')
      map.removeLayer(staticRouteLayerRef.current)
      staticRouteLayerRef.current = null
    }

    // Add pickup marker if ride hasn't started and marker doesn't exist
    if (isRidePreStart(booking.status) && !pickupMarkerRef.current && booking.pickupCoords?.lat != null && booking.pickupCoords?.lng != null) {
      console.log('🗺️ Adding pickup marker - ride not started')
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
        iconAnchor: [24, 48]
      })
      pickupMarkerRef.current = L.marker(
        [booking.pickupCoords.lat, booking.pickupCoords.lng],
        { icon: pickupIcon }
      ).addTo(map)
        .bindPopup(`<b>Pickup:</b> ${booking.pickupLocation || 'Pickup Location'}`)
    }

  }, [booking?.status])

  // Update driver marker when location changes
  useEffect(() => {
    if (!mapInstanceRef.current || !driverLocation?.lat || !driverLocation?.lng) {
      console.log('⏸️ Skipping driver marker update:', {
        hasMap: !!mapInstanceRef.current,
        hasDriverLocation: !!driverLocation
      })
      return
    }

    const map = mapInstanceRef.current

    if (driverMarkerRef.current) {
      console.log('🚗 Updating driver marker position to:', driverLocation)
      driverMarkerRef.current.setLatLng([driverLocation.lat, driverLocation.lng])
    } else {
      console.log('🚗 Creating new driver marker at:', driverLocation)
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
        iconAnchor: [28, 56]
      })

      driverMarkerRef.current = L.marker(
        [driverLocation.lat, driverLocation.lng],
        { icon: driverIcon }
      ).addTo(map)
        .bindPopup(`<b>Your Driver</b><br>${getDriverName()}${isSimulating ? ' <span style="color: #f97015;">(SIMULATED)</span>' : ''}`)
      
      console.log('✅ Driver marker created')
    }

    // Update popup if simulating
    if (driverMarkerRef.current && isSimulating) {
      driverMarkerRef.current.setPopupContent(`<b>Your Driver</b><br>${getDriverName()} <span style="color: #f97015;">(SIMULATED)</span>`)
    }
  }, [driverLocation?.lat, driverLocation?.lng, isSimulating])

  const getDriverName = () => {
    if (!booking) return 'Driver'
    const driverInfo = booking.driverInfoSnapshot || 
                       (typeof booking.assignedDriver === 'object' ? booking.assignedDriver : null)
    return driverInfo?.name || driverInfo?.fullName || 'Driver'
  }

  const getDriverPhone = () => {
    if (!booking) return null
    const driverInfo = booking.driverInfoSnapshot || 
                       (typeof booking.assignedDriver === 'object' ? booking.assignedDriver : null)
    return driverInfo?.phone || driverInfo?.phoneNumber || null
  }

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "driver-assigned":
      case "assigned":
        return "bg-blue-100 text-blue-800 border-blue-300"
      case "confirmed":
        return "bg-green-100 text-green-800 border-green-300"
      case "in-progress":
      case "ongoing":
      case "enroute":
        return "bg-yellow-100 text-yellow-800 border-yellow-300"
      case "completed":
        return "bg-emerald-100 text-emerald-800 border-emerald-300"
      case "cancelled":
        return "bg-red-100 text-red-800 border-red-300"
      default:
        return "bg-gray-100 text-gray-800 border-gray-300"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case "driver-assigned":
      case "assigned":
        return <Car className="h-5 w-5" />
      case "confirmed":
        return <CheckCircle className="h-5 w-5" />
      case "in-progress":
      case "ongoing":
      case "enroute":
        return <Navigation className="h-5 w-5 animate-pulse" />
      case "completed":
        return <CheckCircle className="h-5 w-5" />
      case "cancelled":
        return <X className="h-5 w-5" />
      default:
        return <AlertCircle className="h-5 w-5" />
    }
  }

  const formatStatus = (status: string) => {
    return status
      ?.split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ') || 'Unknown'
  }

  const shareTracking = async () => {
    if (!booking) return

    const trackingUrl = window.location.href
    const shareText = `Track my ride: ${booking.pickupLocation} → ${booking.dropoffLocation}\n\nDriver: ${getDriverName()}\nStatus: ${formatStatus(booking.status)}\n\n${trackingUrl}`

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Track My Ride',
          text: shareText,
        })
      } catch (err) {
        console.log("Share cancelled or failed:", err)
      }
    } else {
      navigator.clipboard.writeText(shareText)
      toast({
        title: "Link Copied",
        description: "Tracking link copied to clipboard!",
      })
    }
  }

  const callDriver = () => {
    const phone = getDriverPhone()
    if (phone) {
      window.location.href = `tel:${phone}`
    }
  }

  const messageDriver = () => {
    const phone = getDriverPhone()
    if (phone) {
      window.location.href = `sms:${phone}`
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-[#f97015] mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Loading your ride details...</p>
        </div>
      </div>
    )
  }

  if (error || !booking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full border-t-4 border-red-500">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">Unable to Load Booking</h2>
          <p className="text-gray-600 text-center mb-6">{error || "Booking not found"}</p>
          <Button
            onClick={() => window.location.reload()}
            className="w-full bg-[#f97015] hover:bg-[#e8640f] text-white font-semibold py-3 rounded-xl"
          >
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  const driverInfo = booking.driverInfoSnapshot || 
                     (typeof booking.assignedDriver === 'object' ? booking.assignedDriver : null)

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white shadow-md z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-[#f97015] to-[#e8640f] rounded-xl flex items-center justify-center shadow-lg">
                <Car className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Track Your Ride</h1>
                <p className="text-sm text-gray-500">Booking #{booking._id?.slice(-8) || 'N/A'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* Simulation Control Button */}
              <Button
                variant={isSimulating ? "destructive" : "default"}
                size="icon"
                onClick={isSimulating ? stopSimulation : startSimulation}
                className="rounded-full"
                title={isSimulating ? "Stop Simulation" : "Start Simulation"}
              >
                {isSimulating ? (
                  <Square className="h-5 w-5" />
                ) : (
                  <Play className="h-5 w-5" />
                )}
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={shareTracking}
                className="rounded-full"
              >
                <Share2 className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Map Section */}
        <div className="flex-1 relative">
          <div ref={mapRef} className="w-full h-[400px] lg:h-full" />

          {/* Simulation Indicator */}
          {isSimulating && (
            <div className="absolute top-4 left-4 z-[1001] bg-purple-500 text-white px-3 py-2 rounded-lg shadow-lg">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Play className="w-4 h-4 animate-pulse" />
                <span>SIMULATION ACTIVE</span>
              </div>
            </div>
          )}

          {/* Connection Status Indicator */}
          <div className={`absolute ${isSimulating ? 'top-16' : 'top-4'} left-4 z-[1000]`}>
            <div className={`flex items-center gap-2 px-3 py-2 rounded-full shadow-lg transition-all duration-300 ${
              connectionStatus === "connected" 
                ? "bg-green-500 text-white" 
                : connectionStatus === "connecting"
                ? "bg-yellow-500 text-white animate-pulse"
                : "bg-red-500 text-white"
            }`}>
              {connectionStatus === "connected" ? (
                <Wifi className="w-4 h-4" />
              ) : (
                <WifiOff className="w-4 h-4" />
              )}
              <span className="text-xs font-semibold">
                {connectionStatus === "connected" ? "Live" : connectionStatus === "connecting" ? "Connecting..." : "Offline"}
              </span>
              {reconnectAttempts > 0 && connectionStatus !== "connected" && (
                <span className="text-xs">({reconnectAttempts})</span>
              )}
            </div>
          </div>

          {/* Route Type Indicator */}
          {currentRouteType && driverLocation && (
            <div className={`absolute ${isSimulating ? 'top-28' : 'top-16'} left-4 z-[1000] bg-white/95 backdrop-blur rounded-lg shadow-lg px-3 py-2`}>
              <div className="flex items-center gap-2 text-sm">
                <div className={`w-3 h-3 rounded-full ${
                  currentRouteType === 'driver-to-pickup' ? 'bg-blue-500' : 'bg-green-500'
                }`} />
                <span className="font-medium text-gray-700">
                  {currentRouteType === 'driver-to-pickup' ? 'En route to pickup' : 'Heading to destination'}
                </span>
              </div>
            </div>
          )}

          {/* ETA Card */}
          {eta && driverLocation && (
            <div className="absolute top-4 right-4 z-[1000] bg-white/95 backdrop-blur rounded-xl shadow-2xl p-4 max-w-xs border-l-4 border-[#f97015]">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-amber-100 rounded-full flex items-center justify-center">
                  <Clock className="h-6 w-6 text-[#f97015]" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-[#f97015]">{eta.durationText || 'N/A'}</div>
                  <div className="text-xs text-gray-500">
                    {currentRouteType === 'driver-to-pickup' ? 'Until pickup' : 'Until arrival'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <RouteIcon className="h-4 w-4" />
                <span>{eta.distanceText || 'N/A'} away</span>
              </div>
              {eta.lastUpdated && (
                <div className="text-xs text-gray-400 mt-2">
                  Updated {new Date(eta.lastUpdated).toLocaleTimeString()}
                </div>
              )}
              {isSimulating && (
                <div className="mt-2 text-xs text-purple-600 font-semibold">
                  🎮 SIMULATED
                </div>
              )}
            </div>
          )}
        </div>

        {/* Details Sidebar - keeping the same as before */}
        <div className="lg:w-[400px] bg-white shadow-xl overflow-y-auto">
          {/* Status Section */}
          <div className="p-6 border-b bg-gradient-to-r from-orange-50 to-amber-50">
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border-2 font-semibold ${getStatusColor(booking.status)}`}>
              {getStatusIcon(booking.status)}
              <span>{formatStatus(booking.status)}</span>
            </div>
          </div>

          {/* Driver Info Section */}
          {driverInfo && (
            <div className="p-6 border-b">
              <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <User className="h-5 w-5 text-[#f97015]" />
                Your Driver
              </h3>
              <div className="flex items-center gap-4 mb-4">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center">
                  {driverInfo.picture ? (
                    <img src={driverInfo.picture} alt="Driver" className="w-full h-full rounded-full object-cover" />
                  ) : (
                    <User className="h-8 w-8 text-blue-600" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="font-bold text-lg text-gray-900">
                    {driverInfo.name || driverInfo.fullName || 'Driver'}
                  </div>
                  <div className="text-sm text-gray-600">
                    {driverInfo.vehicleMake} {driverInfo.vehicleModel}
                  </div>
                  <div className="text-sm font-semibold text-gray-700 mt-1">
                    {driverInfo.plateNumber || 'N/A'}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={callDriver}
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-xl"
                  disabled={!getDriverPhone()}
                >
                  <Phone className="h-4 w-4 mr-2" />
                  Call
                </Button>
                <Button
                  onClick={messageDriver}
                  variant="outline"
                  className="flex-1 border-2 border-blue-500 text-blue-600 hover:bg-blue-50 font-semibold rounded-xl"
                  disabled={!getDriverPhone()}
                >
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Message
                </Button>
              </div>

              {driverInfo.rating && (
                <div className="mt-4 flex items-center gap-2 justify-center p-3 bg-yellow-50 rounded-xl border border-yellow-200">
                  <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                  <span className="font-bold text-gray-900">{driverInfo.rating}</span>
                  <span className="text-sm text-gray-600">rating</span>
                </div>
              )}
            </div>
          )}

          {/* Trip Details */}
          <div className="p-6 border-b">
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="w-full flex items-center justify-between mb-4"
            >
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                <RouteIcon className="h-5 w-5 text-[#f97015]" />
                Trip Details
              </h3>
              {showDetails ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
            </button>

            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <div className="w-0.5 h-12 bg-gray-300" />
                  <div className="w-3 h-3 rounded-full bg-[#f97015]" />
                </div>
                <div className="flex-1 space-y-4">
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Pickup</div>
                    <div className="font-semibold text-gray-900">{booking.pickupLocation || 'Pickup Location'}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Dropoff</div>
                    <div className="font-semibold text-gray-900">{booking.dropoffLocation || 'Dropoff Location'}</div>
                  </div>
                </div>
              </div>

              {showDetails && (
                <>
                  {booking.bookingDateTime && (
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Date</div>
                        <div className="font-semibold text-gray-900">
                          {new Date(booking.bookingDateTime).toLocaleDateString()}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Time</div>
                        <div className="font-semibold text-gray-900">
                          {new Date(booking.bookingDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  )}

                  {booking.vehicleType && (
                    <div>
                      <div className="text-xs text-gray-500 mb-1">Vehicle Type</div>
                      <div className="font-semibold text-gray-900">{booking.vehicleType}</div>
                    </div>
                  )}

                  {booking.tripType && (
                    <div>
                      <div className="text-xs text-gray-500 mb-1">Trip Type</div>
                      <div className="font-semibold text-gray-900 capitalize">{booking.tripType}</div>
                    </div>
                  )}

                  {booking.noteForDriver && (
                    <div>
                      <div className="text-xs text-gray-500 mb-1">Note for Driver</div>
                      <div className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">
                        {booking.noteForDriver}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* OTP Section */}
          {booking.otpCode && (
            <div className="p-6 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
              <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                <Shield className="h-5 w-5 text-blue-600" />
                Verification Code
              </h3>
              <div className="bg-white p-4 rounded-xl border-2 border-blue-300 text-center">
                <div className="text-sm text-gray-600 mb-2">Share this code with your driver</div>
                <div className="text-4xl font-bold text-blue-600 tracking-wider mb-2">
                  {booking.otpCode}
                </div>
                {booking.otpExpiresAt && (
                  <div className="text-xs text-gray-500">
                    Expires: {new Date(booking.otpExpiresAt).toLocaleTimeString()}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Payment Section */}
          {booking.payment && (
            <div className="p-6 border-b">
              <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-[#f97015]" />
                Payment
              </h3>
              <div className="space-y-3">
                {booking.payment.method && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Method</span>
                    <span className="font-semibold text-gray-900">{booking.payment.method}</span>
                  </div>
                )}
                {booking.payment.amount != null && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Amount</span>
                    <span className="font-bold text-2xl text-[#f97015]">
                      PKR {Number(booking.payment.amount).toLocaleString()}
                    </span>
                  </div>
                )}
                {booking.payment.status && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Status</span>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      booking.payment.status === "Paid" 
                        ? "bg-green-100 text-green-800" 
                        : "bg-yellow-100 text-yellow-800"
                    }`}>
                      {booking.payment.status}
                    </span>
                  </div>
                )}
                {booking.payment.status !== "Paid" && booking.paymentLink && (
                  <Button
                    onClick={() => navigate(`/payment?bookingId=${booking._id}`)}
                    className="w-full bg-[#f97015] hover:bg-[#e8640f] text-white font-semibold py-3 rounded-xl mt-3"
                  >
                    Complete Payment
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Support Section */}
          <div className="p-6 bg-gray-50">
            <div className="text-center">
              <p className="text-sm text-gray-600 mb-3">Need help with your ride?</p>
              <Button
                variant="outline"
                className="w-full border-2 border-gray-300 hover:bg-gray-100 font-semibold rounded-xl"
              >
                <Phone className="h-4 w-4 mr-2" />
                Contact Support
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CustomerTracking