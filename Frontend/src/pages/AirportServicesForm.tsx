// "use client"

// import { useState, useRef, useEffect, useMemo } from "react"
// import { createPortal } from "react-dom"
// import { useLocation, useNavigate } from "react-router-dom"
// import {
//   MapPin,
//   Calendar,
//   User,
//   Car,
//   MessageSquare,
//   CreditCard,
//   ArrowLeft,
//   Search,
//   Crosshair,
//   Star,
//   Shield,
//   Route,
//   AlertCircle,
//   CheckCircle,
//   Loader2,
//   Plane,
//   Navigation,
//   Map as MapIcon,
// } from "lucide-react"
// import { Button } from "@/components/ui/button"
// import axios, { AxiosError } from "axios"
// import { toast } from "@/components/ui/use-toast"
// import L from "leaflet"
// import "leaflet/dist/leaflet.css"

// // OpenRouteService API Configuration
// const OPENROUTE_API_KEY = "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImE1ZDVjMTNiOGFmMjQ1OTlhMjNlYmFhOGNlOWUyNzM0IiwiaCI6Im11cm11cjY0In0="
// const OPENROUTE_BASE_URL = "https://api.openrouteservice.org"
// const BACKEND_URL = "http://localhost:5000"

// // Fix Leaflet default marker icon issue
// delete (L.Icon.Default.prototype as any)._getIconUrl
// L.Icon.Default.mergeOptions({
//   iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
//   iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
//   shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
// })

// interface Coordinates {
//   lat: number
//   lng: number
// }

// /** Supports `{ lat, lng }` and common API variants `{ latitude, longitude }`. */
// function normalizePoint(c: Coordinates | Record<string, unknown> | null | undefined): { lat: number; lng: number } | null {
//   if (!c || typeof c !== "object") return null
//   const raw = c as Record<string, unknown>
//   const lat = Number(raw.lat ?? raw.latitude)
//   const lng = Number(raw.lng ?? raw.longitude ?? raw.lon)
//   if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
//   return { lat, lng }
// }

// function routeEndpointsKey(
//   from: Coordinates | Record<string, unknown> | null | undefined,
//   to: Coordinates | Record<string, unknown> | null | undefined
// ): string {
//   const a = normalizePoint(from)
//   const b = normalizePoint(to)
//   if (!a || !b) return ""
//   return `${a.lat},${a.lng}|${b.lat},${b.lng}`
// }

// interface FormData {
//   bookingDate: string
//   bookingTime: string
//   fromLocation: string
//   toLocation: string
//   fromCoordinates: Coordinates | null
//   toCoordinates: Coordinates | null
//   viaLocations: any[]
//   passengerName: string
//   passengerMobile: string
//   vehicleType: string
//   noteForDriver: string
//   paymentMethod: string
// }

// interface FormErrors {
//   [key: string]: string | undefined
// }

// interface Location {
//   name: string
//   subtitle: string
//   lat: number
//   lng: number
//   type?: string
// }

// interface VehicleType {
//   value: string
//   label: string
//   subtitle: string
//   pricePerKm: number
//   icon: string
//   time: string
// }

// // Add this function at the top of each component
// const getTimezoneOffset = () => {
//   const offset = -new Date().getTimezoneOffset(); // in minutes
//   const hours = Math.floor(Math.abs(offset) / 60);
//   const minutes = Math.abs(offset) % 60;
//   const sign = offset >= 0 ? '+' : '-';
//   return `${sign}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
// }

// /** Defined at module scope so parent re-renders (e.g. typing in inputs) do not remount the map. */
// function LiveMap({
//   fromLocation,
//   toLocation,
//   routeInfo,
//   estimatedPrice,
// }: {
//   fromLocation: Coordinates | null
//   toLocation: Coordinates | null
//   routeInfo: { distance: string; duration: string } | null
//   estimatedPrice: string | null
// }) {
//   const mapRef = useRef<HTMLDivElement>(null)
//   const mapInstanceRef = useRef<L.Map | null>(null)
//   const [isLoadingRoute, setIsLoadingRoute] = useState(false)
//   const routeLayerRef = useRef<L.Polyline | null>(null)
//   const markersRef = useRef<L.Marker[]>([])
//   const routeFetchGenerationRef = useRef(0)

//   const endpointsKey = useMemo(() => routeEndpointsKey(fromLocation, toLocation), [fromLocation, toLocation])

//   const PAK_CENTER: [number, number] = [30.3753, 69.3451]

//   useEffect(() => {
//     if (!mapRef.current || mapInstanceRef.current) return

//     try {
//       const center: [number, number] = fromLocation ? [fromLocation.lat, fromLocation.lng] : PAK_CENTER

//       const map = L.map(mapRef.current).setView(center, 6)

//       L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
//         attribution: "© OpenStreetMap contributors",
//         maxZoom: 19,
//       }).addTo(map)

//       mapInstanceRef.current = map
//     } catch (error) {
//       console.error("Error initializing live map:", error)
//     }

//     return () => {
//       if (mapInstanceRef.current) {
//         mapInstanceRef.current.remove()
//         mapInstanceRef.current = null
//       }
//     }
//   }, [])

//   useEffect(() => {
//     const map = mapInstanceRef.current

//     const cleanupPreviousRoute = () => {
//       markersRef.current.forEach((m) => m.remove())
//       markersRef.current = []
//       if (routeLayerRef.current) {
//         routeLayerRef.current.remove()
//         routeLayerRef.current = null
//       }
//     }

//     const fromN = normalizePoint(fromLocation)
//     const toN = normalizePoint(toLocation)

//     if (!map || !fromN || !toN || !endpointsKey) {
//       cleanupPreviousRoute()
//       setIsLoadingRoute(false)
//       return
//     }

//     const generation = ++routeFetchGenerationRef.current
//     setIsLoadingRoute(true)

//     const fetchAndDrawRoute = async () => {
//       try {
//         cleanupPreviousRoute()

//         const response = await axios.post(`${BACKEND_URL}/api/airport/calculate-route`, {
//           // from: fromN,
//           // to: toN,
//           from: toN,
//           to: fromN,
//         })

//         if (generation !== routeFetchGenerationRef.current) return

//         if (!response.data?.coordinates || !Array.isArray(response.data.coordinates)) {
//           console.error("No route coordinates returned")
//           return
//         }

//         const mapLive = mapInstanceRef.current
//         if (!mapLive || generation !== routeFetchGenerationRef.current) return

//         const coordinates: [number, number][] = response.data.coordinates

//         routeLayerRef.current = L.polyline(coordinates, { color: "#f97015", weight: 5 }).addTo(mapLive)

//         const bounds = L.latLngBounds(coordinates as L.LatLngExpression[])
//         mapLive.fitBounds(bounds, { padding: [50, 50] })

//         const startMarker = L.marker(coordinates[0]).addTo(mapLive)
//         const endMarker = L.marker(coordinates[coordinates.length - 1]).addTo(mapLive)
//         markersRef.current.push(startMarker, endMarker)
//       } catch (err) {
//         console.error("Failed to fetch route:", err)
//       } finally {
//         if (generation === routeFetchGenerationRef.current) {
//           setIsLoadingRoute(false)
//         }
//       }
//     }

//     void fetchAndDrawRoute()

//     return () => {
//       routeFetchGenerationRef.current += 1
//       cleanupPreviousRoute()
//     }
//   }, [endpointsKey])

//   return (
//     <div className="relative w-full h-full">
//       <div ref={mapRef} className="w-full h-full" style={{ minHeight: "100%" }} />
//       {isLoadingRoute && (
//         <div className="absolute top-6 left-6 bg-white/95 backdrop-blur rounded-xl shadow-2xl p-4 z-[1000] flex items-center gap-3 border-l-4 border-[#f97015]">
//           <Loader2 className="h-6 w-6 animate-spin text-[#f97015]" />
//           <span className="text-sm font-semibold">Calculating optimal route...</span>
//         </div>
//       )}
//       {routeInfo && !isLoadingRoute && (
//         <div className="absolute top-6 left-6 bg-white/95 backdrop-blur rounded-xl shadow-2xl p-5 max-w-xs z-[1000] border-l-4 border-[#f97015]">
//           <div className="flex items-center gap-3 mb-4">
//             <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-amber-100 rounded-full flex items-center justify-center">
//               <Route className="h-6 w-6 text-[#f97015]" />
//             </div>
//             <span className="font-bold text-lg text-gray-900">Route Details</span>
//           </div>
//           <div className="space-y-3 text-sm">
//             <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
//               <span className="text-gray-600 font-medium">Distance:</span>
//               <span className="font-bold text-gray-900">{routeInfo.distance}</span>
//             </div>
//             <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
//               <span className="text-gray-600 font-medium">Duration:</span>
//               <span className="font-bold text-gray-900">{routeInfo.duration}</span>
//             </div>
//             {estimatedPrice && (
//               <div className="flex justify-between items-center p-3 bg-gradient-to-r from-orange-50 to-amber-50 rounded-lg border-2 border-[#f97015]">
//                 <span className="text-gray-700 font-semibold">Fare:</span>
//                 <span className="font-bold text-[#f97015] text-xl">{estimatedPrice}</span>
//               </div>
//             )}
//           </div>
//         </div>
//       )}
//       {!isLoadingRoute && !routeInfo && fromLocation && toLocation && (
//         <div className="absolute top-6 left-6 bg-white/95 backdrop-blur rounded-xl shadow-2xl p-5 max-w-xs z-[1000] border-l-4 border-red-400">
//           <div className="flex items-center gap-3 mb-4">
//             <div className="w-12 h-12 bg-gradient-to-br from-red-100 to-rose-100 rounded-full flex items-center justify-center">
//               <Route className="h-6 w-6 text-red-400" />
//             </div>
//             <span className="font-bold text-lg text-red-700">No route found</span>
//           </div>
//           <div className="text-sm text-red-700">
//             Unable to display route for the selected locations. Please try different points.
//           </div>
//         </div>
//       )}
//     </div>
//   )
// }

// const OpenStreetMapsBooking = () => {
//   const location = useLocation()
//   const navigate = useNavigate()
//   const editMode = location.state?.editMode || false
//   const existingBooking = location.state?.booking || null
//   const bookingId = location.state?.bookingId || null

//   const [formData, setFormData] = useState<FormData>({
//     bookingDate: "",
//     bookingTime: "",
//     fromLocation: "",
//     toLocation: "",
//     fromCoordinates: null,
//     toCoordinates: null,
//     viaLocations: [],
//     passengerName: "",
//     passengerMobile: "",
//     vehicleType: "",
//     noteForDriver: "",
//     paymentMethod: "Cash",
//   })

//   const [showLocationPicker, setShowLocationPicker] = useState(false)
//   const [locationPickerType, setLocationPickerType] = useState<"from" | "to">("from")
//   const [estimatedPrice, setEstimatedPrice] = useState<string | null>(null)
//   const [estimatedTime, setEstimatedTime] = useState<string | null>(null)
//   const [estimatedDistance, setEstimatedDistance] = useState<string | null>(null)
//   const [isLoadingEstimate, setIsLoadingEstimate] = useState(false)
//   const [isSubmitting, setIsSubmitting] = useState(false)
//   const [errors, setErrors] = useState<FormErrors>({})
//   const [successMessage, setSuccessMessage] = useState("")
//   const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([])
//   const [isLoadingVehicles, setIsLoadingVehicles] = useState(true)
//   const [userLocation, setUserLocation] = useState<Coordinates | null>(null)
//   const [locationPermissionGranted, setLocationPermissionGranted] = useState<boolean | null>(null)
//   const [routeInfo, setRouteInfo] = useState<{ distance: string; duration: string } | null>(null)

//   const PAKISTAN_AIRPORTS: Location[] = [
//     { name: "Allama Iqbal International Airport", subtitle: "LHE • Lahore", lat: 31.5216, lng: 74.4036 },
//     { name: "Islamabad International Airport", subtitle: "ISB • Islamabad", lat: 33.5665, lng: 72.8341 },
//     { name: "Jinnah International Airport", subtitle: "KHI • Karachi", lat: 24.9056, lng: 67.1608 },
//     { name: "Peshawar Bacha Khan International Airport", subtitle: "PEW • Peshawar", lat: 33.9939, lng: 71.5145 },
//     { name: "Quetta International Airport", subtitle: "UET • Quetta", lat: 30.2514, lng: 66.9378 },
//     { name: "Multan International Airport", subtitle: "MUX • Multan", lat: 30.2032, lng: 71.4191 },
//     { name: "Faisalabad International Airport", subtitle: "LYP • Faisalabad", lat: 31.3650, lng: 72.9948 },
//     { name: "Sialkot International Airport", subtitle: "SKT • Sialkot", lat: 32.5356, lng: 74.3639 },
//   ]

//   const paymentMethods = [
//     { value: "Cash", label: "Cash", icon: "💵" },
//     { value: "Card", label: "Card", icon: "💳" },
//     { value: "Online", label: "Online", icon: "📱" },
//   ]

//   const getAuthToken = () => {
//     if (typeof window === 'undefined') return null;
//     return localStorage.getItem('token') || localStorage.getItem('authToken') || null;
//   }

//   // Load existing booking data if in edit mode
//   useEffect(() => {
//     if (editMode && existingBooking) {
//       console.log("📝 Loading existing booking for edit:", existingBooking)
      
//       // ✅ Helper function to convert UTC to local datetime-local format
//       const toLocalDateTimeString = (utcDateString) => {
//         if (!utcDateString) return "";
//         const date = new Date(utcDateString);
//         // Get local time components
//         const year = date.getFullYear();
//         const month = String(date.getMonth() + 1).padStart(2, '0');
//         const day = String(date.getDate()).padStart(2, '0');
//         const hours = String(date.getHours()).padStart(2, '0');
//         const minutes = String(date.getMinutes()).padStart(2, '0');
        
//         return `${year}-${month}-${day}T${hours}:${minutes}`;
//       };

//       // Parse booking datetime
//       const bookingDateTime = new Date(existingBooking.bookingDateTime || existingBooking.pickupTime)
//       const dateStr = toLocalDateTimeString(bookingDateTime);
//       const timeStr = bookingDateTime.toTimeString().slice(0, 5);

//       setFormData({
//         bookingDate: dateStr.split('T')[0], // Extract date part
//         bookingTime: timeStr,
//         fromLocation: existingBooking.pickupLocation || "",
//         toLocation: existingBooking.dropoffLocation || "",
//         fromCoordinates: existingBooking.pickupCoords || null,
//         toCoordinates: existingBooking.dropoffCoords || null,
//         viaLocations: existingBooking.via || [],
//         passengerName: existingBooking.passengerName || "",
//         passengerMobile: existingBooking.passengerPhone || "",
//         vehicleType: existingBooking.vehicleType || "",
//         noteForDriver: existingBooking.noteForDriver || "",
//         paymentMethod: existingBooking.payment?.method || "Cash",
//       })

//       toast({
//         title: "Edit Mode",
//         description: "You are editing an existing booking. Changes will require re-confirmation.",
//       })
//     }
//   }, [editMode, existingBooking])

//   useEffect(() => {
//     const fetchVehicleTypes = async () => {
//       try {
//         setIsLoadingVehicles(true)
//         const response = await axios.get(`${BACKEND_URL}/api/fare`, {
//           validateStatus: (status) => status < 500
//         })
        
//         if (response.data) {
//           const basePerKm = response.data.basePerKm || 50
//           const multipliers = response.data.vehicleMultipliers
          
//           const vehicles: VehicleType[] = Object.entries(multipliers).map(([key, mult]: [string, any]) => {
//             const multiplier = typeof mult === 'number' ? mult : 1
//             const pricePerKm = Math.round(basePerKm * multiplier)
            
//             const iconMap: { [key: string]: string } = {
//               'Standard': '🚗',
//               'Executive': '🚙',
//               'Minibus': '🚐',
//               'Luxury': '🚘',
//             }
            
//             return {
//               value: key,
//               label: key.charAt(0).toUpperCase() + key.slice(1),
//               subtitle: key === 'Standard' ? 'Budget-friendly' : key === 'Executive' ? 'More comfort' : key === 'Minibus' ? '6+ passengers' : 'Premium experience',
//               pricePerKm,
//               icon: iconMap[key] || '🚗',
//               time: '2-5 min',
//             }
//           })
          
//           setVehicleTypes(vehicles)
          
//           if (vehicles.length > 0 && !formData.vehicleType) {
//             handleInputChange("vehicleType", vehicles[0].value)
//           }
//         } else {
//           throw new Error("Using fallback vehicles")
//         }
//       } catch (err) {
//         console.warn("⚠️ Using fallback vehicle types (PKR-based)")
//         const fallbackVehicles: VehicleType[] = [
//           { value: "Standard", label: "Standard", subtitle: "Budget-friendly", pricePerKm: 50, icon: "🚗", time: "2-5 min" },
//           { value: "Executive", label: "Executive", subtitle: "More comfort", pricePerKm: 75, icon: "🚙", time: "3-7 min" },
//           { value: "Minibus", label: "Minibus", subtitle: "6+ passengers", pricePerKm: 94, icon: "🚐", time: "4-8 min" },
//           { value: "Luxury", label: "Luxury", subtitle: "Premium", pricePerKm: 113, icon: "🚘", time: "5-10 min" },
//         ]
//         setVehicleTypes(fallbackVehicles)
//         if (!formData.vehicleType) {
//           handleInputChange("vehicleType", fallbackVehicles[0].value)
//         }
//       } finally {
//         setIsLoadingVehicles(false)
//       }
//     }

//     fetchVehicleTypes()
//   }, [])

//   useEffect(() => {
//     const checkLocationPermission = async () => {
//       if (!navigator.geolocation) {
//         setLocationPermissionGranted(false)
//         return
//       }

//       try {
//         const permission = await navigator.permissions.query({ name: 'geolocation' })
        
//         if (permission.state === 'granted') {
//           setLocationPermissionGranted(true)
//           getUserLocation()
//         } else if (permission.state === 'prompt') {
//           setLocationPermissionGranted(null)
//         } else {
//           setLocationPermissionGranted(false)
//         }

//         permission.addEventListener('change', () => {
//           if (permission.state === 'granted') {
//             setLocationPermissionGranted(true)
//             getUserLocation()
//           } else {
//             setLocationPermissionGranted(false)
//           }
//         })
//       } catch (err) {
//         console.error("Error checking location permission:", err)
//         setLocationPermissionGranted(null)
//       }
//     }

//     checkLocationPermission()
//   }, [])

//   const getUserLocation = () => {
//     if (!navigator.geolocation) return

//     navigator.geolocation.getCurrentPosition(
//       (position) => {
//         const { latitude, longitude } = position.coords
//         setUserLocation({ lat: latitude, lng: longitude })
//         setLocationPermissionGranted(true)
//       },
//       (error) => {
//         console.error("Geolocation error:", error)
//         setLocationPermissionGranted(false)
//       },
//       { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
//     )
//   }

//   const requestLocationPermission = async () => {
//     if (!navigator.geolocation) {
//       alert("Geolocation is not supported by your browser.")
//       return
//     }

//     navigator.geolocation.getCurrentPosition(
//       (position) => {
//         const { latitude, longitude } = position.coords
//         setUserLocation({ lat: latitude, lng: longitude })
//         setLocationPermissionGranted(true)
//       },
//       (error) => {
//         console.error("Geolocation error:", error)
//         alert("Unable to get your location. Please enable location access in your browser settings.")
//         setLocationPermissionGranted(false)
//       },
//       { enableHighAccuracy: true }
//     )
//   }

//   const handleInputChange = (field: keyof FormData, value: any) => {
//     setFormData((prev) => ({ ...prev, [field]: value }))
//     if (errors[field]) {
//       setErrors((prev) => ({ ...prev, [field]: undefined }))
//     }
//   }

//   const openLocationPicker = (type: "from" | "to") => {
//     setLocationPickerType(type)
//     setShowLocationPicker(true)
//   }

//   const handleLocationSelect = (location: string, coordinates: Coordinates) => {
//     if (locationPickerType === "from") {
//       handleInputChange("fromLocation", location)
//       handleInputChange("fromCoordinates", coordinates)
//     } else {
//       handleInputChange("toLocation", location)
//       handleInputChange("toCoordinates", coordinates)
//     }
//     setShowLocationPicker(false)
//   }

//   useEffect(() => {
//     const calculateEstimate = async () => {
//       if (!formData.fromLocation || !formData.toLocation || !formData.vehicleType || 
//           !formData.fromCoordinates || !formData.toCoordinates) {
//         setEstimatedPrice(null)
//         setEstimatedTime(null)
//         setEstimatedDistance(null)
//         setRouteInfo(null);
//         return
//       }

//       setIsLoadingEstimate(true)
//       try {
//         const token = getAuthToken();
//         const headers: any = {};
//         if (token) {
//           headers.Authorization = `Bearer ${token}`;
//         }
//         console.log(formData.fromCoordinates, formData.toCoordinates);

//         const response = await axios.post(
//           `${BACKEND_URL}/api/airport/calculate-fare`,
//           {
//             tripType: "one-way",
//             pickupLocation: formData.fromLocation,
//             dropoffLocation: formData.toLocation,
//             vehicleType: formData.vehicleType,
//             pickupCoords: formData.fromCoordinates,
//             dropoffCoords: formData.toCoordinates,
//             via: []
//           },
//           { headers }
//         )

//         if (response.data) {
//           const { estimatedFare, totalKm, eta } = response.data
          
//           // setEstimatedPrice(`PKR ${estimatedFare.toLocaleString()}`);
//           setEstimatedPrice(`$ ${estimatedFare.toLocaleString()}`);
//           setEstimatedDistance(`${totalKm.toFixed(1)} km`);
//           setEstimatedTime(eta?.durationText || "N/A");
//           setRouteInfo({
//             distance: `${totalKm.toFixed(1)} km`,
//             duration: eta?.durationText || "N/A"
//           });
//         }
//       } catch (err) {
//         console.error("❌ Error calculating estimate:", err)
//         setEstimatedPrice("Unable to calculate")
//         setEstimatedTime("N/A")
//         setEstimatedDistance("N/A")
//       } finally {
//         setIsLoadingEstimate(false)
//       }
//     }

//     calculateEstimate()
//   }, [formData.fromLocation, formData.toLocation, formData.fromCoordinates, formData.toCoordinates, formData.vehicleType])

//   const validateForm = (): boolean => {
//     const newErrors: FormErrors = {}

//     if (!formData.fromLocation) newErrors.fromLocation = "Airport pickup is required"
//     if (!formData.toLocation) newErrors.toLocation = "Destination is required"
//     if (!formData.passengerName || formData.passengerName.trim().length < 2) {
//       newErrors.passengerName = "Please enter a valid name"
//     }
//     if (!formData.passengerMobile || !/^(\+92|0)?3[0-9]{9}$/.test(formData.passengerMobile.replace(/\s/g, ""))) {
//       newErrors.passengerMobile = "Please enter a valid Pakistani mobile number"
//     }
//     if (!formData.bookingDate) newErrors.bookingDate = "Booking date is required"
//     if (!formData.bookingTime) newErrors.bookingTime = "Booking time is required"

//     if (formData.bookingDate && formData.bookingTime) {
//       const bookingDateTime = new Date(`${formData.bookingDate}T${formData.bookingTime}`)
//       if (bookingDateTime < new Date()) {
//         newErrors.bookingDateTime = "Booking date and time must be in the future"
//       }
//     }

//     setErrors(newErrors)
//     return Object.keys(newErrors).length === 0
//   }

//   const handleSubmit = async () => {
//     if (!validateForm()) return

//     setIsSubmitting(true)
//     setSuccessMessage("")

//     const bookingDateTime = new Date(`${formData.bookingDate}T${formData.bookingTime}`)

//     const token = getAuthToken();
//     const headers: any = {};
//     if (token) {
//       headers.Authorization = `Bearer ${token}`;
//     }

//     const payload = {
//       passengerName: formData.passengerName.trim(),
//       passengerPhone: formData.passengerMobile.replace(/\s/g, ""),
//       tripType: "one-way",
//       bookingDateTime: bookingDateTime.toISOString(),
//       pickupLocation: formData.fromLocation,
//       dropoffLocation: formData.toLocation,
//       vehicleType: formData.vehicleType,
//       paymentMethod: formData.paymentMethod,
//       noteForDriver: formData.noteForDriver.trim(),
//       pickupCoords: formData.fromCoordinates,
//       dropoffCoords: formData.toCoordinates,
//       via: [],
//       ccEmails: [],
//       timezone: getTimezoneOffset()
//     }

//     try {
//       let res;
//       if (editMode && bookingId) {
//         // Update existing booking
//         res = await axios.put(`${BACKEND_URL}/api/airport/${bookingId}`, payload, { headers })
        
//         toast({
//           title: "Booking Updated",
//           description: "Your booking has been updated. Please confirm it again to proceed.",
//         })
//       } else {
//         // Create new booking
//         res = await axios.post(`${BACKEND_URL}/api/airport`, payload, { headers })
//       }

//       if (res?.data) {
//         setSuccessMessage(editMode 
//           ? "Booking updated successfully! Please confirm your changes."
//           : "Booking created successfully! You will receive a confirmation SMS shortly."
//         )
        
//         // Reset form after short delay
//         setTimeout(() => {
//           navigate('/rides')
//         }, 2000)
//       }
//     } catch (err) {
//       console.error("Booking failed:", err)
//       const axiosError = err as AxiosError<{ error?: string }>
//       setErrors({
//         submit: axiosError.response?.data?.error || "Failed to process booking. Please try again.",
//       })
//     } finally {
//       setIsSubmitting(false)
//     }
//   }

//   const LocationPicker = () => {
//     const [searchQuery, setSearchQuery] = useState("")
//     const [suggestions, setSuggestions] = useState<Location[]>([])
//     const [isSearching, setIsSearching] = useState(false)
//     const [showMapSelection, setShowMapSelection] = useState(false)
//     const [selectedMapLocation, setSelectedMapLocation] = useState<Coordinates | null>(null)
    
//     const mapRef = useRef<HTMLDivElement>(null)
//     const mapShellRef = useRef<HTMLDivElement>(null)
//     const mapInstanceRef = useRef<L.Map | null>(null)
//     const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)
//     const markerRef = useRef<L.Marker | null>(null)
//     const markersGroupRef = useRef<L.LayerGroup | null>(null)

//     const showMapSelectionRef = useRef(false)

//     // ✅ ADD THIS EFFECT — keeps ref in sync
//     useEffect(() => {
//       showMapSelectionRef.current = showMapSelection
//     }, [showMapSelection])

//     const displayLocations = locationPickerType === "from" 
//       ? PAKISTAN_AIRPORTS 
//       : (suggestions.length > 0 ? suggestions : [])

//     useEffect(() => {
//       if (!mapRef.current || mapInstanceRef.current || !showLocationPicker) return

//       try {
//         const mapCenter: [number, number] = userLocation 
//           ? [userLocation.lat, userLocation.lng]
//           : [31.5497, 74.3436]

//         const map = L.map(mapRef.current, {
//           zoomControl: true,
//           minZoom: 5,
//           maxZoom: 19,
//         }).setView(mapCenter, userLocation ? 12 : 6)

//         L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
//           attribution: '© OpenStreetMap contributors',
//           maxZoom: 19,
//         }).addTo(map)

//         markersGroupRef.current = L.layerGroup().addTo(map)

//         if (userLocation) {
//           const userIcon = L.divIcon({
//             html: '<div style="background-color: #4285f4; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
//             className: 'user-location-marker',
//             iconSize: [22, 22],
//             iconAnchor: [11, 11]
//           })
//           L.marker([userLocation.lat, userLocation.lng], { icon: userIcon }).addTo(map)
//         }

//         if (locationPickerType === "to") {
//           // map.on('click', async (e: L.LeafletMouseEvent) => {
//           //   if (!showMapSelection) return
            
//           //   const { lat, lng } = e.latlng
//           //   setSelectedMapLocation({ lat, lng })
            
//           //   if (markerRef.current) {
//           //     markerRef.current.setLatLng([lat, lng])
//           //   } else {
//           //     const clickIcon = L.divIcon({
//           //       html: '<div style="background-color: #f97015; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 3px 8px rgba(249, 112, 21, 0.5);"></div>',
//           //       className: 'selected-location-marker',
//           //       iconSize: [30, 30],
//           //       iconAnchor: [15, 15]
//           //     })
//           //     markerRef.current = L.marker([lat, lng], { icon: clickIcon }).addTo(map)
//           //   }
//           // })

//           map.on('click', (e: L.LeafletMouseEvent) => {
//             if (!showMapSelectionRef.current) return
  
//             const { lat, lng } = e.latlng
//             setSelectedMapLocation({ lat, lng })
  
//             if (markerRef.current) {
//               markerRef.current.setLatLng([lat, lng])
//             } else {
//               const clickIcon = L.divIcon({
//                 html: '<div style="background-color: #f97015; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 3px 8px rgba(249, 112, 21, 0.5);"></div>',
//                 className: 'selected-location-marker',
//                 iconSize: [30, 30],
//                 iconAnchor: [15, 15]
//               })
//               markerRef.current = L.marker([lat, lng], { icon: clickIcon }).addTo(map)
//             }
//           })
//         }

//         mapInstanceRef.current = map
//       } catch (error) {
//         console.error("Error initializing map:", error)
//       }

//       return () => {
//         if (markerRef.current) {
//           markerRef.current.remove()
//           markerRef.current = null
//         }
//         if (markersGroupRef.current) {
//           markersGroupRef.current.clearLayers()
//         }
//         if (mapInstanceRef.current) {
//           mapInstanceRef.current.remove()
//           mapInstanceRef.current = null
//         }
//       }
//     // }, [showLocationPicker, showMapSelection, userLocation])
//   }, [showLocationPicker])

//     // Only resize Leaflet when the *map shell* dimensions change. A global `resize` listener
//     // fires when scrollbars/zoom reflow and calls invalidateSize mid-zoom — wrong size for one
//     // frame so tiles + zoom controls (z~1000) paint over the sidebar.
//     useEffect(() => {
//       if (!showLocationPicker) return
//       const el = mapShellRef.current
//       if (!el || typeof ResizeObserver === "undefined") return
//       let debounce: ReturnType<typeof setTimeout> | null = null
//       const scheduleInvalidate = () => {
//         if (debounce) clearTimeout(debounce)
//         debounce = setTimeout(() => {
//           debounce = null
//           mapInstanceRef.current?.invalidateSize({ animate: false })
//         }, 120)
//       }
//       const ro = new ResizeObserver(scheduleInvalidate)
//       ro.observe(el)
//       requestAnimationFrame(scheduleInvalidate)
//       return () => {
//         ro.disconnect()
//         if (debounce) clearTimeout(debounce)
//       }
//     }, [showLocationPicker])

//     useEffect(() => {
//       if (!mapInstanceRef.current || !showLocationPicker) return

//       const map = mapInstanceRef.current

//       if (displayLocations.length > 0 && !showMapSelection) {
//         if (markersGroupRef.current) {
//           markersGroupRef.current.clearLayers()
//         }

//         if (userLocation) {
//           const userIcon = L.divIcon({
//             html: '<div style="background-color: #4285f4; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
//             className: 'user-location-marker',
//             iconSize: [22, 22],
//             iconAnchor: [11, 11]
//           })
//           L.marker([userLocation.lat, userLocation.lng], { icon: userIcon }).addTo(markersGroupRef.current!)
//         }

//         displayLocations.forEach((location) => {
//           const icon = L.divIcon({
//             html: `
//               <div style="display: flex; flex-direction: column; align-items: center;">
//                 <div style="background: linear-gradient(135deg, #f97015 0%, #e8640f 100%); 
//                             width: 36px; height: 36px; border-radius: 50%; 
//                             border: 3px solid white; box-shadow: 0 4px 12px rgba(249, 112, 21, 0.5);
//                             display: flex; align-items: center; justify-content: center;">
//                   <span style="font-size: 20px;">${locationPickerType === "from" ? "✈️" : "📍"}</span>
//                 </div>
//               </div>
//             `,
//             className: 'location-marker',
//             iconSize: [42, 42],
//             iconAnchor: [21, 42]
//           })
//           L.marker([location.lat, location.lng], { icon }).addTo(markersGroupRef.current!)
//         })

//         const bounds: [number, number][] = displayLocations.map((loc) => [loc.lat, loc.lng])
//         if (userLocation) {
//           bounds.push([userLocation.lat, userLocation.lng])
//         }
//         map.fitBounds(bounds, { padding: [80, 80], maxZoom: 13 })
//       }

//     }, [suggestions, showLocationPicker, showMapSelection, displayLocations, userLocation])

//     const searchLocations = async (query: string) => {
//       if (!query || query.length < 2) {
//         setSuggestions([])
//         return
//       }

//       setIsSearching(true)
//       try {
//         const searchUrl = `${OPENROUTE_BASE_URL}/geocode/search`
        
//         const response = await axios.get(searchUrl, {
//           params: {
//             api_key: OPENROUTE_API_KEY,
//             text: query,
//             'boundary.country': 'PK',
//             size: 6
//           }
//         })

//         const results: Location[] = response.data.features.map((feature: any) => ({
//           name: feature.properties.name || feature.properties.label || "Unknown location",
//           subtitle: [feature.properties.locality, feature.properties.region, feature.properties.country]
//             .filter(Boolean)
//             .join(", ") || "Pakistan",
//           lat: feature.geometry.coordinates[1],
//           lng: feature.geometry.coordinates[0],
//           type: feature.properties.source,
//         }))

//         setSuggestions(results)
//       } catch (err) {
//         console.error("Search error:", err)
//         setSuggestions([])
//       } finally {
//         setIsSearching(false)
//       }
//     }

//     useEffect(() => {
//       if (searchTimeoutRef.current) {
//         clearTimeout(searchTimeoutRef.current)
//       }

//       if (locationPickerType === "to" && searchQuery) {
//         searchTimeoutRef.current = setTimeout(() => {
//           searchLocations(searchQuery)
//         }, 400)
//       }

//       return () => {
//         if (searchTimeoutRef.current) {
//           clearTimeout(searchTimeoutRef.current)
//         }
//       }
//     }, [searchQuery, locationPickerType])

//     const handleCurrentLocation = async () => {
//       if (locationPickerType === "from") {
//         alert("Please select an airport as pickup location")
//         return
//       }

//       if (locationPermissionGranted === false) {
//         requestLocationPermission()
//         return
//       }

//       if (!userLocation) {
//         getUserLocation()
//         return
//       }

//       try {
//         const reverseUrl = `${OPENROUTE_BASE_URL}/geocode/reverse`
//         const response = await axios.get(reverseUrl, {
//           params: {
//             api_key: OPENROUTE_API_KEY,
//             'point.lat': userLocation.lat,
//             'point.lon': userLocation.lng,
//             size: 1
//           }
//         })
        
//         if (response.data.features && response.data.features.length > 0) {
//           const address = response.data.features[0].properties.label
//           handleLocationSelect(address, userLocation)
//         } else {
//           handleLocationSelect("Current Location", userLocation)
//         }
//       } catch (err) {
//         console.error("Reverse geocoding error:", err)
//         handleLocationSelect("Current Location", userLocation)
//       }
//     }

//     const confirmMapSelection = async () => {
//       if (!selectedMapLocation) return
      
//       try {
//         const reverseUrl = `${OPENROUTE_BASE_URL}/geocode/reverse`
//         const response = await axios.get(reverseUrl, {
//           params: {
//             api_key: OPENROUTE_API_KEY,
//             'point.lat': selectedMapLocation.lat,
//             'point.lon': selectedMapLocation.lng,
//             size: 1
//           }
//         })
        
//         if (response.data.features && response.data.features.length > 0) {
//           const address = response.data.features[0].properties.label
//           handleLocationSelect(address, selectedMapLocation)
//         } else {
//           handleLocationSelect(`Location: ${selectedMapLocation.lat.toFixed(4)}, ${selectedMapLocation.lng.toFixed(4)}`, selectedMapLocation)
//         }
//       } catch (err) {
//         console.error("Reverse geocoding error:", err)
//         handleLocationSelect(`Location: ${selectedMapLocation.lat.toFixed(4)}, ${selectedMapLocation.lng.toFixed(4)}`, selectedMapLocation)
//       }
//     }

//     const handleListLocationClick = (loc: Location) => {
//       if (mapInstanceRef.current) {
//         mapInstanceRef.current.setView([loc.lat, loc.lng], 14, { animate: true })
//       }
//     }

//     if (!showLocationPicker) return null

//     return createPortal(
//       <div className="fixed inset-0 z-[200] flex h-[100dvh] max-h-[100dvh] w-full min-w-0 max-w-full flex-col overflow-hidden overflow-x-hidden bg-white">
//         <div className="flex shrink-0 items-center justify-between p-4 border-b bg-gradient-to-r from-orange-50 to-white shadow-md">
//           <div className="flex items-center gap-3">
//             <Button
//               variant="ghost"
//               size="icon"
//               onClick={() => {
//                 setShowLocationPicker(false)
//                 setSearchQuery("")
//                 setSuggestions([])
//                 setShowMapSelection(false)
//                 setSelectedMapLocation(null)
//               }}
//               className="h-10 w-10"
//             >
//               <ArrowLeft className="h-5 w-5" />
//             </Button>
//             <h2 className="text-lg font-semibold flex items-center gap-2">
//               {locationPickerType === "from" ? (
//                 <>
//                   <Plane className="h-5 w-5 text-[#f97015]" />
//                   Select Airport
//                 </>
//               ) : (
//                 <>
//                   <MapPin className="h-5 w-5 text-[#f97015]" />
//                   {showMapSelection ? "Choose on Map" : "Drop-off Location"}
//                 </>
//               )}
//             </h2>
//           </div>
//         </div>

//         {/* Absolute split: sidebar + map never share flex/grid sizing (Leaflet was still clipping/overlapping). */}
//         <div className="relative min-h-0 w-full min-w-0 flex-1">
//           <aside className="absolute inset-0 z-[1200] flex min-h-0 min-w-0 flex-col overflow-y-hidden border-r border-gray-200/80 bg-white shadow-[4px_0_24px_-8px_rgba(0,0,0,0.08)] md:inset-auto md:bottom-0 md:left-0 md:top-0 md:w-[40%]">
//             {locationPickerType === "to" && !showMapSelection && (
//               <div className="shrink-0 space-y-3 border-b bg-gray-50 px-3 py-4 sm:px-4">
//                 <div className="relative min-w-0">
//                   <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
//                   <input
//                     type="text"
//                     placeholder="Search destination in Pakistan..."
//                     value={searchQuery}
//                     onChange={(e) => setSearchQuery(e.target.value)}
//                     className="box-border min-w-0 w-full rounded-xl border-2 border-gray-200 py-3 pl-11 pr-4 text-base outline-none focus:border-[#f97015] focus:ring-2 focus:ring-[#f97015] focus:ring-inset"
//                     autoFocus
//                   />
//                   {isSearching && (
//                     <Loader2 className="absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-gray-400" />
//                   )}
//                 </div>
                
//                 <button
//                   type="button"
//                   className="box-border flex min-w-0 w-full items-center gap-3 rounded-xl border-2 border-gray-200 bg-white p-3 text-left shadow-sm transition-all hover:bg-gray-100"
//                   onClick={() => setShowMapSelection(true)}
//                 >
//                   <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
//                     <MapIcon className="h-5 w-5 text-white" />
//                   </div>
//                   <div className="text-left flex-1">
//                     <div className="font-semibold text-blue-900">Choose on Map</div>
//                     <div className="text-sm text-blue-700">Select your exact location</div>
//                   </div>
//                 </button>
//               </div>
//             )}

//             {locationPickerType === "to" && !showMapSelection && (
//               <div className="shrink-0 border-b px-3 py-4 sm:px-4">
//                 <button
//                   type="button"
//                   className="box-border flex min-w-0 w-full items-center gap-3 rounded-xl border-2 border-gray-200 bg-white p-3 text-left shadow-sm transition-all hover:bg-gray-50"
//                   onClick={handleCurrentLocation}
//                   disabled={locationPermissionGranted === false && !userLocation}
//                 >
//                   <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
//                     <Navigation className="h-5 w-5 text-white" />
//                   </div>
//                   <div className="text-left flex-1">
//                     <div className="font-semibold text-green-900">Use Current Location</div>
//                     <div className="text-sm text-green-700">
//                       {locationPermissionGranted === false 
//                         ? "Click to enable location access" 
//                         : "GPS-based location"}
//                     </div>
//                   </div>
//                 </button>
//               </div>
//             )}

//             {locationPickerType === "to" && showMapSelection && !selectedMapLocation && (
//               <div className="flex min-h-0 flex-1 flex-col justify-center p-4 text-center">
//                 <Crosshair className="mx-auto mb-3 h-10 w-10 text-[#f97015]" />
//                 <p className="text-sm font-medium text-gray-800">Tap the map to set your drop-off</p>
//                 <p className="mt-1 text-xs text-gray-500">The pin appears where you click</p>
//               </div>
//             )}

//             {showMapSelection && selectedMapLocation && (
//               <div className="z-10 flex min-h-0 flex-1 flex-col border-b border-gray-200 bg-gradient-to-b from-orange-50 to-amber-50/80">
//                 <div className="shrink-0 space-y-3 p-4">
//                   <div className="text-sm text-gray-600">
//                     <strong>Selected:</strong> {selectedMapLocation.lat.toFixed(6)}, {selectedMapLocation.lng.toFixed(6)}
//                   </div>
//                   <Button
//                     onClick={confirmMapSelection}
//                     className="w-full bg-[#f97015] hover:bg-[#e8640f] text-white font-semibold py-3 rounded-xl shadow-lg"
//                   >
//                     <CheckCircle className="h-5 w-5 mr-2" />
//                     Confirm Location
//                   </Button>
//                   <Button
//                     onClick={() => {
//                       setShowMapSelection(false)
//                       setSelectedMapLocation(null)
//                       if (markerRef.current) {
//                         markerRef.current.remove()
//                         markerRef.current = null
//                       }
//                     }}
//                     variant="outline"
//                     className="w-full"
//                   >
//                     Cancel
//                   </Button>
//                 </div>
//                 <div className="min-h-0 flex-1 bg-gradient-to-b from-amber-50/40 to-white md:block" aria-hidden />
//               </div>
//             )}

//             {!showMapSelection && (
//               <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">
//                 <div className="box-border min-w-0 px-3 py-4 pb-8 sm:px-4">
//                   <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-600">
//                     {locationPickerType === "from" ? (
//                       <>
//                         <Plane className="h-4 w-4 text-[#f97015]" />
//                         Pakistan Airports
//                       </>
//                     ) : (
//                       searchQuery ? `Search results (${displayLocations.length})` : "Search for destination"
//                     )}
//                   </h3>
//                   <div className="min-w-0 space-y-2">
//                     {displayLocations.map((location, index) => (
//                       <button
//                         type="button"
//                         key={index}
//                         className="box-border flex min-w-0 w-full items-center gap-3 rounded-xl border-2 border-transparent p-4 text-left transition-all hover:border-[#f97015] hover:bg-gray-50 hover:shadow-md"
//                         onClick={() => {
//                           handleLocationSelect(location.name, { lat: location.lat, lng: location.lng })
//                           handleListLocationClick(location)
//                         }}
//                       >
//                         <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
//                           {locationPickerType === "from" ? (
//                             <Plane className="h-6 w-6 text-[#f97015]" />
//                           ) : (
//                             <MapPin className="h-6 w-6 text-[#f97015]" />
//                           )}
//                         </div>
//                         <div className="flex-1 min-w-0">
//                           <div className="font-semibold text-gray-900 truncate">{location.name}</div>
//                           <div className="text-sm text-gray-500 truncate">{location.subtitle}</div>
//                         </div>
//                       </button>
//                     ))}
//                     {locationPickerType === "to" && searchQuery && displayLocations.length === 0 && !isSearching && (
//                       <div className="text-center py-8 text-gray-500">
//                         <MapPin className="h-12 w-12 mx-auto mb-2 text-gray-300" />
//                         <p>No results found</p>
//                         <p className="text-sm">Try searching with different keywords</p>
//                       </div>
//                     )}
//                   </div>
//                 </div>
//               </div>
//             )}
//           </aside>

//           <div
//             ref={mapShellRef}
//             className="absolute inset-0 z-0 isolate hidden min-h-0 min-w-0 overflow-hidden bg-gray-200 md:inset-auto md:bottom-0 md:left-[40%] md:right-0 md:top-0 md:block"
//           >
//             <div
//               ref={mapRef}
//               className="absolute inset-0 z-0 h-full w-full min-h-0 min-w-0 max-h-full max-w-full touch-none overscroll-none"
//             />
            
//             {showMapSelection && (
//               <div className="absolute top-6 left-6 bg-white/95 backdrop-blur rounded-xl shadow-2xl p-4 max-w-sm z-[1000] border-l-4 border-[#f97015]">
//                 <div className="flex items-center gap-3 mb-2">
//                   <Crosshair className="h-6 w-6 text-[#f97015]" />
//                   <span className="font-bold text-lg">Tap on Map</span>
//                 </div>
//                 <p className="text-sm text-gray-600">Click anywhere on the map to select your drop-off location.</p>
//               </div>
//             )}
//           </div>
//         </div>
//       </div>,
//       document.body
//     )
//   }

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
//       <div className="flex h-screen min-h-0 min-w-0 flex-col md:flex-row">
//         {/* Left Side - Form */}
//         <div className="flex min-h-0 min-w-0 w-full flex-col overflow-hidden bg-white shadow-2xl z-10 md:w-[450px]">
//           {/* Header */}
//           <div className="p-5 border-b bg-gradient-to-r from-orange-50 via-amber-50 to-white shrink-0">
//             <div className="flex items-center gap-3 mb-4">
//               <div className="w-12 h-12 bg-gradient-to-br from-[#f97015] to-[#e8640f] rounded-2xl flex items-center justify-center shadow-lg">
//                 <span className="font-bold text-white text-2xl">Y</span>
//               </div>
//               <div>
//                 <h1 className="text-2xl font-bold text-gray-900">
//                   {editMode ? "Edit Airport Transfer" : "Airport Transfer"}
//                 </h1>
//                 <p className="text-sm text-gray-600">
//                   {editMode ? "Update your booking details" : "Book your ride from any Pakistan airport"}
//                 </p>
//               </div>
//             </div>
            
//             {editMode && (
//               <div className="p-3 bg-blue-50 rounded-xl border-2 border-blue-200 flex items-start gap-2">
//                 <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
//                 <p className="text-xs text-blue-800 font-medium">
//                   Changes will require re-confirmation. Your booking status will be reset to "estimated".
//                 </p>
//               </div>
//             )}
//           </div>

//           {successMessage && (
//             <div className="mx-4 mt-4 p-4 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-xl flex items-start gap-3 animate-in slide-in-from-top shadow-md">
//               <CheckCircle className="h-6 w-6 text-green-600 flex-shrink-0 mt-0.5" />
//               <p className="text-sm text-green-800 font-medium">{successMessage}</p>
//             </div>
//           )}

//           {errors.submit && (
//             <div className="mx-4 mt-4 p-4 bg-gradient-to-r from-red-50 to-rose-50 border-2 border-red-300 rounded-xl flex items-start gap-3 animate-in slide-in-from-top shadow-md">
//               <AlertCircle className="h-6 w-6 text-red-600 flex-shrink-0 mt-0.5" />
//               <p className="text-sm text-red-800 font-medium">{errors.submit}</p>
//             </div>
//           )}

//           <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 space-y-4">
//             {/* Location Inputs */}
//             <div className="space-y-3">
//               <div className="relative">
//                 <div
//                   className={`flex items-center gap-3 p-4 border-2 rounded-xl hover:border-[#f97015] transition-all cursor-pointer ${
//                     errors.fromLocation ? "border-red-300 bg-red-50" : formData.fromLocation ? "border-green-300 bg-green-50 shadow-sm" : "border-gray-200 bg-white"
//                   }`}
//                   onClick={() => openLocationPicker("from")}
//                 >
//                   <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
//                     <Plane className="h-5 w-5 text-gray-500" />
//                   </div>
//                   <div className="flex-1">
//                     {formData.fromLocation ? (
//                       <div className="text-sm">
//                         <div className="font-semibold text-gray-900 truncate">{formData.fromLocation}</div>
//                         <div className="text-xs text-gray-500">Pickup Airport</div>
//                       </div>
//                     ) : (
//                       <div className="text-sm text-gray-500 font-medium">Select Airport</div>
//                     )}
//                   </div>
//                 </div>
//                 {errors.fromLocation && (
//                   <p className="text-xs text-red-600 mt-1.5 ml-1 font-medium">{errors.fromLocation}</p>
//                 )}
//               </div>

//               <div className="flex justify-center">
//                 <div className="w-0.5 h-6 bg-gray-300"></div>
//               </div>

//               <div className="relative">
//                 <div
//                   className={`flex items-center gap-3 p-4 border-2 rounded-xl hover:border-[#f97015] transition-all cursor-pointer ${
//                     errors.toLocation ? "border-red-300 bg-red-50" : formData.toLocation ? "border-green-300 bg-green-50 shadow-sm" : "border-gray-200 bg-white"
//                   }`}
//                   onClick={() => openLocationPicker("to")}
//                 >
//                   <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
//                     <MapPin className="h-5 w-5 text-gray-500" />
//                   </div>
//                   <div className="flex-1">
//                     {formData.toLocation ? (
//                       <div className="text-sm">
//                         <div className="font-semibold text-gray-900 truncate">{formData.toLocation}</div>
//                         <div className="text-xs text-gray-500">Drop-off Location</div>
//                       </div>
//                     ) : (
//                       <div className="text-sm text-gray-500 font-medium">Where to?</div>
//                     )}
//                   </div>
//                 </div>
//                 {errors.toLocation && (
//                   <p className="text-xs text-red-600 mt-1.5 ml-1 font-medium">{errors.toLocation}</p>
//                 )}
//               </div>
//             </div>

//             {/* Date and Time */}
//             <div className="space-y-3 bg-gray-50 p-4 rounded-xl border border-gray-100">
//               <h3 className="font-semibold flex items-center gap-2 text-gray-900 text-sm">
//                 <Calendar className="h-4 w-4 text-[#f97015]" />
//                 Journey Details
//               </h3>
//               <div className="grid grid-cols-2 gap-3">
//                 <div>
//                   <label className="block text-xs font-semibold text-gray-600 mb-1.5">Date</label>
//                   <input
//                     type="date"
//                     value={formData.bookingDate}
//                     onChange={(e) => handleInputChange("bookingDate", e.target.value)}
//                     min={new Date().toISOString().split("T")[0]}
//                     className={`w-full p-2.5 border-2 rounded-lg focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
//                       errors.bookingDate ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
//                     }`}
//                   />
//                   {errors.bookingDate && (
//                     <p className="text-xs text-red-600 mt-1 font-medium">{errors.bookingDate}</p>
//                   )}
//                 </div>
//                 <div>
//                   <label className="block text-xs font-semibold text-gray-600 mb-1.5">Time</label>
//                   <input
//                     type="time"
//                     value={formData.bookingTime}
//                     onChange={(e) => handleInputChange("bookingTime", e.target.value)}
//                     className={`w-full p-2.5 border-2 rounded-lg focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
//                       errors.bookingTime ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
//                     }`}
//                   />
//                   {errors.bookingTime && (
//                     <p className="text-xs text-red-600 mt-1 font-medium">{errors.bookingTime}</p>
//                   )}
//                 </div>
//               </div>
//               {errors.bookingDateTime && (
//                 <p className="text-xs text-red-600 mt-1 font-medium">{errors.bookingDateTime}</p>
//               )}
//             </div>

//             {/* Vehicle Selection */}
//             {formData.fromLocation && formData.toLocation && (
//               <div className="space-y-3">
//                 <h3 className="font-semibold flex items-center gap-2 text-gray-900 text-sm">
//                   <Car className="h-4 w-4 text-[#f97015]" />
//                   Choose Your Ride
//                 </h3>
//                 {isLoadingVehicles ? (
//                   <div className="flex items-center justify-center py-8">
//                     <Loader2 className="h-6 w-6 animate-spin text-[#f97015]" />
//                   </div>
//                 ) : (
//                   <div className="space-y-2">
//                     {vehicleTypes.map((vehicle) => (
//                       <button
//                         key={vehicle.value}
//                         className={`w-full p-3 border-2 rounded-xl text-left transition-all ${
//                           formData.vehicleType === vehicle.value
//                             ? "border-[#f97015] bg-orange-50 shadow-sm"
//                             : "border-gray-200 hover:border-gray-300 bg-white"
//                         }`}
//                         onClick={() => handleInputChange("vehicleType", vehicle.value)}
//                       >
//                         <div className="flex items-center justify-between">
//                           <div className="flex items-center gap-3">
//                             <span className="text-3xl">{vehicle.icon}</span>
//                             <div>
//                               <div className="font-bold text-sm">{vehicle.label}</div>
//                               <div className="text-xs text-gray-600">{vehicle.subtitle}</div>
//                             </div>
//                           </div>
//                           <div className="text-right">
//                             {/* <div className="font-bold text-[#f97015]">PKR {vehicle.pricePerKm}/km</div> */}
//                             <div className="font-bold text-[#f97015]">${vehicle.pricePerKm.toFixed(2)}/km</div>
//                           </div>
//                         </div>
//                       </button>
//                     ))}
//                   </div>
//                 )}
//               </div>
//             )}

//             {/* Passenger Details */}
//             <div className="space-y-3 bg-gray-50 p-4 rounded-xl border border-gray-100">
//               <h3 className="font-semibold flex items-center gap-2 text-gray-900 text-sm">
//                 <User className="h-4 w-4 text-[#f97015]" />
//                 Passenger Information
//               </h3>
//               <div className="space-y-3">
//                 <div>
//                   <label className="block text-xs font-semibold text-gray-600 mb-1.5">Full Name</label>
//                   <input
//                     type="text"
//                     placeholder="John Doe"
//                     value={formData.passengerName}
//                     onChange={(e) => handleInputChange("passengerName", e.target.value)}
//                     className={`w-full p-2.5 border-2 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
//                       errors.passengerName ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
//                     }`}
//                   />
//                   {errors.passengerName && (
//                     <p className="text-xs text-red-600 mt-1 font-medium">{errors.passengerName}</p>
//                   )}
//                 </div>
//                 <div>
//                   <label className="block text-xs font-semibold text-gray-600 mb-1.5">Mobile Number</label>
//                   <input
//                     type="tel"
//                     placeholder="+92 300 1234567"
//                     value={formData.passengerMobile}
//                     onChange={(e) => handleInputChange("passengerMobile", e.target.value)}
//                     className={`w-full p-2.5 border-2 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
//                       errors.passengerMobile ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
//                     }`}
//                   />
//                   {errors.passengerMobile && (
//                     <p className="text-xs text-red-600 mt-1 font-medium">{errors.passengerMobile}</p>
//                   )}
//                 </div>
//               </div>
//             </div>

//             {/* Payment Method */}
//             <div className="space-y-3">
//               <h3 className="font-semibold flex items-center gap-2 text-gray-900 text-sm">
//                 <CreditCard className="h-4 w-4 text-[#f97015]" />
//                 Payment Method
//               </h3>
//               <div className="grid grid-cols-3 gap-2">
//                 {paymentMethods.map((method) => (
//                   <button
//                     key={method.value}
//                     className={`p-3 border-2 rounded-xl text-center transition-all ${
//                       formData.paymentMethod === method.value
//                         ? "border-[#f97015] bg-orange-50"
//                         : "border-gray-200 bg-white hover:bg-gray-50"
//                     }`}
//                     onClick={() => handleInputChange("paymentMethod", method.value)}
//                   >
//                     <div className="text-2xl mb-1">{method.icon}</div>
//                     <div className="text-xs font-semibold">{method.label}</div>
//                   </button>
//                 ))}
//               </div>
//             </div>

//             {/* Notes */}
//             <div className="space-y-3">
//               <h3 className="font-semibold flex items-center gap-2 text-gray-900 text-sm">
//                 <MessageSquare className="h-4 w-4 text-[#f97015]" />
//                 Notes <span className="text-xs text-gray-400 font-normal">(Optional)</span>
//               </h3>
//               <textarea
//                 placeholder="Any special requests for the driver..."
//                 value={formData.noteForDriver}
//                 onChange={(e) => handleInputChange("noteForDriver", e.target.value)}
//                 rows={3}
//                 className="w-full p-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent resize-none transition-all bg-white text-sm"
//               />
//             </div>
//           </div>

//           {/* Bottom Action */}
//           <div className="p-4 border-t bg-white shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] shrink-0">
//             {formData.fromLocation && formData.toLocation && formData.vehicleType && (
//               <div className="mb-4 p-4 bg-orange-50 rounded-xl border-2 border-orange-100">
//                 <div className="flex justify-between items-center">
//                   <div>
//                     {isLoadingEstimate ? (
//                       <div className="flex items-center gap-2">
//                         <Loader2 className="h-4 w-4 animate-spin text-[#f97015]" />
//                         <span className="text-sm text-gray-600">Calculating...</span>
//                       </div>
//                     ) : (
//                       <>
//                         <div className="text-2xl font-bold text-[#f97015]">{estimatedPrice || "N/A"}</div>
//                         <div className="text-xs text-gray-600 flex items-center gap-3 mt-1">
//                           {estimatedDistance && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {estimatedDistance}</span>}
//                           {estimatedTime && <span className="flex items-center gap-1">⏱️ {estimatedTime}</span>}
//                         </div>
//                       </>
//                     )}
//                   </div>
//                   <div className="flex items-center gap-1 bg-white px-3 py-1.5 rounded-lg shadow-sm border border-yellow-300">
//                     <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
//                     <span className="text-xs font-bold">4.9</span>
//                   </div>
//                 </div>
//               </div>
//             )}

//             <Button
//               onClick={handleSubmit}
//               className="w-full bg-[#f97015] hover:bg-[#e8640f] text-white font-bold py-3.5 rounded-xl transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
//               disabled={
//                 !formData.fromLocation ||
//                 !formData.toLocation ||
//                 !formData.passengerName ||
//                 !formData.passengerMobile ||
//                 !formData.bookingDate ||
//                 !formData.bookingTime ||
//                 isSubmitting ||
//                 isLoadingVehicles
//               }
//             >
//               {isSubmitting ? (
//                 <span className="flex items-center justify-center gap-2">
//                   <Loader2 className="h-5 w-5 animate-spin" />
//                   Processing...
//                 </span>
//               ) : (
//                 <span className="flex items-center justify-center gap-2 text-lg">
//                   {editMode ? "Update Booking" : "Confirm Booking"}
//                 </span>
//               )}
//             </Button>

//             <div className="mt-3 text-center">
//               <div className="flex items-center justify-center gap-2 text-[10px] text-gray-400 uppercase tracking-wider">
//                 <Shield className="h-3 w-3" />
//                 <span>Secure • Reliable • 24/7</span>
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Right Side - Live Map (unmount while location picker is open — two Leaflet maps caused duplicate controls / seams) */}
//         <div className="min-h-0 min-w-0 flex-1 relative max-md:min-h-[400px] bg-gray-200 md:min-h-screen">
//           {!showLocationPicker && (
//             <div className="absolute inset-0">
//               <LiveMap
//                 fromLocation={formData.fromCoordinates}
//                 toLocation={formData.toCoordinates}
//                 routeInfo={routeInfo}
//                 estimatedPrice={estimatedPrice}
//               />
//             </div>
//           )}
//         </div>
//       </div>

//       {/* Location Picker Modal */}
//       <LocationPicker />
//     </div>
//   )
// }

// export default OpenStreetMapsBooking






"use client"

import { useState, useRef, useEffect, useMemo } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import {
  MapPin,
  Calendar,
  User,
  Car,
  MessageSquare,
  CreditCard,
  ArrowLeft,
  Search,
  Crosshair,
  Star,
  Shield,
  Route,
  AlertCircle,
  CheckCircle,
  Plane,
  Navigation,
  Map as MapIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import axios, { AxiosError } from "axios"
import { toast } from "@/components/ui/use-toast"
import { BookingTemplateControls } from "@/components/BookingTemplateControls"
import { SkyMoveLogoLoader, SkyMoveLogoMark } from "@/components/SkyMoveLogoLoader"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import { defaultServiceAvailability, fetchServiceAvailability } from "@/lib/serviceAvailability"
import { isVehicleTypeEnabledForBooking } from "@/lib/vehicleTypeAvailability"

// OpenRouteService API Configuration
const OPENROUTE_API_KEY = "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImE1ZDVjMTNiOGFmMjQ1OTlhMjNlYmFhOGNlOWUyNzM0IiwiaCI6Im11cm11cjY0In0="
const OPENROUTE_BASE_URL = "https://api.openrouteservice.org"
const BACKEND_URL = "http://localhost:5000"

// Fix Leaflet default marker icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
})

interface Coordinates {
  lat: number
  lng: number
}

/** Supports `{ lat, lng }` and common API variants `{ latitude, longitude }`. */
function normalizePoint(c: Coordinates | Record<string, unknown> | null | undefined): { lat: number; lng: number } | null {
  if (!c || typeof c !== "object") return null
  const raw = c as Record<string, unknown>
  const lat = Number(raw.lat ?? raw.latitude)
  const lng = Number(raw.lng ?? raw.longitude ?? raw.lon)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  return { lat, lng }
}

/** Forward-geocode saved drop-off text so templates work after refresh (coords are not stored on templates). */
async function geocodePakistanAddress(text: string): Promise<Coordinates | null> {
  const q = text.trim()
  if (!q) return null
  try {
    const response = await axios.get(`${OPENROUTE_BASE_URL}/geocode/search`, {
      params: {
        api_key: OPENROUTE_API_KEY,
        text: q,
        "boundary.country": "PK",
        size: 1,
      },
      timeout: 15000,
    })
    const feature = response.data?.features?.[0]
    const coords = feature?.geometry?.coordinates
    if (!Array.isArray(coords) || coords.length < 2) return null
    const lng = Number(coords[0])
    const lat = Number(coords[1])
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
    return { lat, lng }
  } catch {
    return null
  }
}

let airportMapPinIdSeq = 0

function createAirportPickupDivIcon(): L.DivIcon {
  const gid = `skym-pu-${++airportMapPinIdSeq}`
  const html = `
    <div style="width:46px;height:56px;pointer-events:none;">
      <svg xmlns="http://www.w3.org/2000/svg" width="46" height="56" viewBox="0 0 46 56" style="display:block;filter:drop-shadow(0 4px 12px rgba(234,88,12,0.5));">
        <defs>
          <linearGradient id="${gid}" x1="23" y1="2" x2="23" y2="52" gradientUnits="userSpaceOnUse">
            <stop stop-color="#fdba74"/><stop offset="0.45" stop-color="#f97316"/><stop offset="1" stop-color="#c2410c"/>
          </linearGradient>
        </defs>
        <path d="M23 2C12.2 2 4 10.6 4 21.5 4 32.8 23 54 23 54s19-21.2 19-32.5C42 10.6 33.8 2 23 2z" fill="url(#${gid})" stroke="#fff" stroke-width="2.25" stroke-linejoin="round"/>
        <circle cx="23" cy="21" r="10" fill="#fff" fill-opacity="0.98"/>
        <text x="23" y="25" text-anchor="middle" font-size="15" font-family="system-ui,sans-serif" fill="#ea580c">✈</text>
      </svg>
    </div>`
  return L.divIcon({
    className: "leaflet-skymove-airport-pickup",
    html,
    iconSize: [46, 56],
    iconAnchor: [23, 56],
  })
}

function createAirportDropoffDivIcon(): L.DivIcon {
  const gid = `skym-do-${++airportMapPinIdSeq}`
  const html = `
    <div style="width:46px;height:56px;pointer-events:none;">
      <svg xmlns="http://www.w3.org/2000/svg" width="46" height="56" viewBox="0 0 46 56" style="display:block;filter:drop-shadow(0 4px 12px rgba(185,28,28,0.45));">
        <defs>
          <linearGradient id="${gid}" x1="23" y1="2" x2="23" y2="52" gradientUnits="userSpaceOnUse">
            <stop stop-color="#fca5a5"/><stop offset="0.5" stop-color="#ef4444"/><stop offset="1" stop-color="#991b1b"/>
          </linearGradient>
        </defs>
        <path d="M23 2C12.2 2 4 10.6 4 21.5 4 32.8 23 54 23 54s19-21.2 19-32.5C42 10.6 33.8 2 23 2z" fill="url(#${gid})" stroke="#fff" stroke-width="2.25" stroke-linejoin="round"/>
        <circle cx="23" cy="21" r="10" fill="#fff" fill-opacity="0.98"/>
        <circle cx="23" cy="21" r="4" fill="#dc2626"/>
      </svg>
    </div>`
  return L.divIcon({
    className: "leaflet-skymove-airport-dropoff",
    html,
    iconSize: [46, 56],
    iconAnchor: [23, 56],
  })
}

interface FormData {
  bookingDate: string
  bookingTime: string
  fromLocation: string
  toLocation: string
  fromCoordinates: Coordinates | null
  toCoordinates: Coordinates | null
  viaLocations: any[]
  passengerName: string
  passengerMobile: string
  vehicleType: string
  noteForDriver: string
  paymentMethod: string
}

interface FormErrors {
  [key: string]: string | undefined
}

interface Location {
  name: string
  subtitle: string
  lat: number
  lng: number
  type?: string
}

interface VehicleType {
  value: string
  label: string
  subtitle: string
  pricePerKm: number
  icon: string
  time: string
}

// Add this function at the top of each component
const getTimezoneOffset = () => {
  const offset = -new Date().getTimezoneOffset(); // in minutes
  const hours = Math.floor(Math.abs(offset) / 60);
  const minutes = Math.abs(offset) % 60;
  const sign = offset >= 0 ? '+' : '-';
  return `${sign}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/** Defined at module scope so parent re-renders (e.g. typing in inputs) do not remount the map. */
function LiveMap({
  fromLocation,
  toLocation,
  routeInfo,
  estimatedPrice,
}: {
  fromLocation: Coordinates | null
  toLocation: Coordinates | null
  routeInfo: { distance: string; duration: string } | null
  estimatedPrice: string | null
}) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const [isLoadingRoute, setIsLoadingRoute] = useState(false)
  const routeLayerRef = useRef<L.Polyline | null>(null)
  const markersRef = useRef<L.Layer[]>([])
  const routeFetchGenerationRef = useRef(0)

  const PAK_CENTER: [number, number] = [30.3753, 69.3451]

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return

    try {
      const center: [number, number] = fromLocation ? [fromLocation.lat, fromLocation.lng] : PAK_CENTER

      const map = L.map(mapRef.current).setView(center, 6)

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map)

      mapInstanceRef.current = map
    } catch (error) {
      console.error("Error initializing live map:", error)
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    const map = mapInstanceRef.current

    const cleanupLayers = () => {
      markersRef.current.forEach((m) => {
        try {
          m.remove()
        } catch {
          /* noop */
        }
      })
      markersRef.current = []
      if (routeLayerRef.current) {
        routeLayerRef.current.remove()
        routeLayerRef.current = null
      }
    }

    const fromN = normalizePoint(fromLocation)
    const toN = normalizePoint(toLocation)

    if (!map) return

    /** Pickup-only / drop-off-only: show pins immediately (ride-hailing style) before a full route exists */
    if (!fromN && !toN) {
      cleanupLayers()
      setIsLoadingRoute(false)
      map.setView(PAK_CENTER, 6, { animate: true })
      return
    }

    if (fromN && !toN) {
      cleanupLayers()
      setIsLoadingRoute(false)
      const pickupPin = L.marker([fromN.lat, fromN.lng], {
        icon: createAirportPickupDivIcon(),
        keyboard: false,
        riseOnHover: true,
      }).addTo(map)
      pickupPin.bindTooltip("Pickup", { direction: "top", offset: [0, -48] })
      markersRef.current.push(pickupPin)
      map.setView([fromN.lat, fromN.lng], 14, { animate: true })
      return () => {
        cleanupLayers()
      }
    }

    if (!fromN && toN) {
      cleanupLayers()
      setIsLoadingRoute(false)
      const dropPin = L.marker([toN.lat, toN.lng], {
        icon: createAirportDropoffDivIcon(),
        keyboard: false,
        riseOnHover: true,
      }).addTo(map)
      dropPin.bindTooltip("Drop-off", { direction: "top", offset: [0, -48] })
      markersRef.current.push(dropPin)
      map.setView([toN.lat, toN.lng], 14, { animate: true })
      return () => {
        cleanupLayers()
      }
    }

    const generation = ++routeFetchGenerationRef.current
    setIsLoadingRoute(true)

    const fetchAndDrawRoute = async () => {
      try {
        cleanupLayers()

        const response = await axios.post(`${BACKEND_URL}/api/airport/calculate-route`, {
          from: fromN,
          to: toN,
        })

        if (generation !== routeFetchGenerationRef.current) return

        if (!response.data?.coordinates || !Array.isArray(response.data.coordinates)) {
          console.error("No route coordinates returned")
          return
        }

        const mapLive = mapInstanceRef.current
        if (!mapLive || generation !== routeFetchGenerationRef.current) return

        const coordinates: [number, number][] = response.data.coordinates

        routeLayerRef.current = L.polyline(coordinates, { color: "#f97015", weight: 5 }).addTo(mapLive)

        const bounds = L.latLngBounds(coordinates as L.LatLngExpression[])
        mapLive.fitBounds(bounds, { padding: [50, 50] })

        // Same branded pins as pickup-only / drop-off-only so users always see which end is pickup vs drop-off
        const startMarker = L.marker([fromN.lat, fromN.lng], {
          icon: createAirportPickupDivIcon(),
          keyboard: false,
          riseOnHover: true,
          zIndexOffset: 650,
        }).addTo(mapLive)
        startMarker.bindTooltip("Pickup", { direction: "top", offset: [0, -48] })

        const endMarker = L.marker([toN.lat, toN.lng], {
          icon: createAirportDropoffDivIcon(),
          keyboard: false,
          riseOnHover: true,
          zIndexOffset: 600,
        }).addTo(mapLive)
        endMarker.bindTooltip("Drop-off", { direction: "top", offset: [0, -48] })

        markersRef.current.push(startMarker, endMarker)
      } catch (err) {
        console.error("Failed to fetch route:", err)
      } finally {
        if (generation === routeFetchGenerationRef.current) {
          setIsLoadingRoute(false)
        }
      }
    }

    void fetchAndDrawRoute()

    return () => {
      routeFetchGenerationRef.current += 1
      cleanupLayers()
    }
  }, [fromLocation, toLocation])

  return (
    <div className="relative w-full h-full">
      <div ref={mapRef} className="w-full h-full" style={{ minHeight: "100%" }} />
      {isLoadingRoute && (
        <div className="absolute top-6 left-6 bg-white/95 backdrop-blur rounded-xl shadow-2xl p-4 z-[1000] flex items-center gap-3 border-l-4 border-[#f97015]">
          <SkyMoveLogoMark variant="minimal" />
          <span className="text-sm font-semibold">Calculating optimal route...</span>
        </div>
      )}
      {routeInfo && !isLoadingRoute && (
        <div className="absolute top-6 left-6 bg-white/95 backdrop-blur rounded-xl shadow-2xl p-5 max-w-xs z-[1000] border-l-4 border-[#f97015]">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-amber-100 rounded-full flex items-center justify-center">
              <Route className="h-6 w-6 text-[#f97015]" />
            </div>
            <span className="font-bold text-lg text-gray-900">Route Details</span>
          </div>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
              <span className="text-gray-600 font-medium">Distance:</span>
              <span className="font-bold text-gray-900">{routeInfo.distance}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
              <span className="text-gray-600 font-medium">Duration:</span>
              <span className="font-bold text-gray-900">{routeInfo.duration}</span>
            </div>
            {estimatedPrice && (
              <div className="flex justify-between items-center p-3 bg-gradient-to-r from-orange-50 to-amber-50 rounded-lg border-2 border-[#f97015]">
                <span className="text-gray-700 font-semibold">Fare:</span>
                <span className="font-bold text-[#f97015] text-xl">{estimatedPrice}</span>
              </div>
            )}
          </div>
        </div>
      )}
      {!isLoadingRoute && !routeInfo && fromLocation && toLocation && (
        <div className="absolute top-6 left-6 bg-white/95 backdrop-blur rounded-xl shadow-2xl p-5 max-w-xs z-[1000] border-l-4 border-red-400">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-red-100 to-rose-100 rounded-full flex items-center justify-center">
              <Route className="h-6 w-6 text-red-400" />
            </div>
            <span className="font-bold text-lg text-red-700">No route found</span>
          </div>
          <div className="text-sm text-red-700">
            Unable to display route for the selected locations. Please try different points.
          </div>
        </div>
      )}
    </div>
  )
}

const OpenStreetMapsBooking = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const editMode = location.state?.editMode || false
  const existingBooking = location.state?.booking || null
  const bookingId = location.state?.bookingId || null

  const [formData, setFormData] = useState<FormData>({
    bookingDate: "",
    bookingTime: "",
    fromLocation: "",
    toLocation: "",
    fromCoordinates: null,
    toCoordinates: null,
    viaLocations: [],
    passengerName: "",
    passengerMobile: "",
    vehicleType: "",
    noteForDriver: "",
    paymentMethod: "Card",
  })

  const [showLocationPicker, setShowLocationPicker] = useState(false)
  const [locationPickerType, setLocationPickerType] = useState<"from" | "to">("from")
  const [estimatedPrice, setEstimatedPrice] = useState<string | null>(null)
  const [estimatedTime, setEstimatedTime] = useState<string | null>(null)
  const [estimatedDistance, setEstimatedDistance] = useState<string | null>(null)
  const [isLoadingEstimate, setIsLoadingEstimate] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [successMessage, setSuccessMessage] = useState("")
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([])
  const [isLoadingVehicles, setIsLoadingVehicles] = useState(true)
  const [isServiceEnabled, setIsServiceEnabled] = useState(defaultServiceAvailability.airport)
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null)
  const [locationPermissionGranted, setLocationPermissionGranted] = useState<boolean | null>(null)
  const [routeInfo, setRouteInfo] = useState<{ distance: string; duration: string } | null>(null)

  const PAKISTAN_AIRPORTS: Location[] = [
    { name: "Allama Iqbal International Airport", subtitle: "LHE • Lahore", lat: 31.5216, lng: 74.4036 },
    { name: "Islamabad International Airport", subtitle: "ISB • Islamabad", lat: 33.5665, lng: 72.8341 },
    { name: "Jinnah International Airport", subtitle: "KHI • Karachi", lat: 24.9056, lng: 67.1608 },
    { name: "Peshawar Bacha Khan International Airport", subtitle: "PEW • Peshawar", lat: 33.9939, lng: 71.5145 },
    { name: "Quetta International Airport", subtitle: "UET • Quetta", lat: 30.2514, lng: 66.9378 },
    { name: "Multan International Airport", subtitle: "MUX • Multan", lat: 30.2032, lng: 71.4191 },
    { name: "Faisalabad International Airport", subtitle: "LYP • Faisalabad", lat: 31.3650, lng: 72.9948 },
    { name: "Sialkot International Airport", subtitle: "SKT • Sialkot", lat: 32.5356, lng: 74.3639 },
  ]

  const paymentMethods = [
    // { value: "Cash", label: "Cash", icon: "💵" }, // Disabled: card-only payments
    { value: "Card", label: "Card", icon: "💳" },
    // { value: "Online", label: "Online", icon: "📱" }, // Disabled: card-only payments
  ]

  const getAuthToken = () => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('token') || localStorage.getItem('authToken') || null;
  }

  useEffect(() => {
    const loadAvailability = async () => {
      const availability = await fetchServiceAvailability(BACKEND_URL)
      setIsServiceEnabled(availability.airport)
    }
    loadAvailability()
  }, [])

  // Load existing booking data if in edit mode
  useEffect(() => {
    if (editMode && existingBooking) {
      console.log("📝 Loading existing booking for edit:", existingBooking)
      
      // ✅ Helper function to convert UTC to local datetime-local format
      const toLocalDateTimeString = (utcDateString) => {
        if (!utcDateString) return "";
        const date = new Date(utcDateString);
        // Get local time components
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        
        return `${year}-${month}-${day}T${hours}:${minutes}`;
      };

      // Parse booking datetime
      const bookingDateTime = new Date(existingBooking.bookingDateTime || existingBooking.pickupTime)
      const dateStr = toLocalDateTimeString(bookingDateTime);
      const timeStr = bookingDateTime.toTimeString().slice(0, 5);

      setFormData({
        bookingDate: dateStr.split('T')[0], // Extract date part
        bookingTime: timeStr,
        fromLocation: existingBooking.pickupLocation || "",
        toLocation: existingBooking.dropoffLocation || "",
        fromCoordinates: existingBooking.pickupCoords || null,
        toCoordinates: existingBooking.dropoffCoords || null,
        viaLocations: existingBooking.via || [],
        passengerName: existingBooking.passengerName || "",
        passengerMobile: existingBooking.passengerPhone || "",
        vehicleType: existingBooking.vehicleType || "",
        noteForDriver: existingBooking.noteForDriver || "",
        paymentMethod: "Card",
      })

      toast({
        title: "Edit Mode",
        description: "You are editing an existing booking. Changes will require re-confirmation.",
      })
    }
  }, [editMode, existingBooking])

  useEffect(() => {
    const fetchVehicleTypes = async () => {
      try {
        setIsLoadingVehicles(true)
        const response = await axios.get(`${BACKEND_URL}/api/fare`, {
          validateStatus: (status) => status < 500
        })
        
        if (response.data) {
          const basePerKm = response.data.basePerKm || 50
          const raw = response.data.vehicleMultipliers || {}
          const multipliers = raw instanceof Map ? Object.fromEntries(raw) : { ...raw }
          const vtConfig = response.data.vehicleTypes
          const vehicles: VehicleType[] = Object.entries(multipliers)
            .filter(([key]) => isVehicleTypeEnabledForBooking(key, vtConfig))
            .map(([key, mult]: [string, any]) => {
            const multiplier = typeof mult === 'number' ? mult : 1
            const pricePerKm = Math.round(basePerKm * multiplier)
            
            const iconMap: { [key: string]: string } = {
              'Standard': '🚗',
              'Executive': '🚙',
              'Minibus': '🚐',
              'Luxury': '🚘',
            }
            
            return {
              value: key,
              label: key.charAt(0).toUpperCase() + key.slice(1),
              subtitle: key === 'Standard' ? 'Budget-friendly' : key === 'Executive' ? 'More comfort' : key === 'Minibus' ? '6+ passengers' : 'Premium experience',
              pricePerKm,
              icon: iconMap[key] || '🚗',
              time: '2-5 min',
            }
          })
          
          setVehicleTypes(vehicles)
          setFormData((prev) => {
            if (vehicles.length === 0) return prev
            const ok = vehicles.some((v) => v.value === prev.vehicleType)
            if (ok) return prev
            return { ...prev, vehicleType: vehicles[0].value }
          })
        } else {
          throw new Error("Using fallback vehicles")
        }
      } catch (err) {
        console.warn("⚠️ Using fallback vehicle types (PKR-based)")
        const fallbackVehicles: VehicleType[] = [
          { value: "Standard", label: "Standard", subtitle: "Budget-friendly", pricePerKm: 50, icon: "🚗", time: "2-5 min" },
          { value: "Executive", label: "Executive", subtitle: "More comfort", pricePerKm: 75, icon: "🚙", time: "3-7 min" },
          { value: "Minibus", label: "Minibus", subtitle: "6+ passengers", pricePerKm: 94, icon: "🚐", time: "4-8 min" },
          { value: "Luxury", label: "Luxury", subtitle: "Premium", pricePerKm: 113, icon: "🚘", time: "5-10 min" },
        ]
        setVehicleTypes(fallbackVehicles)
        if (!formData.vehicleType) {
          handleInputChange("vehicleType", fallbackVehicles[0].value)
        }
      } finally {
        setIsLoadingVehicles(false)
      }
    }

    fetchVehicleTypes()
  }, [])

  useEffect(() => {
    const checkLocationPermission = async () => {
      if (!navigator.geolocation) {
        setLocationPermissionGranted(false)
        return
      }

      try {
        const permission = await navigator.permissions.query({ name: 'geolocation' })
        
        if (permission.state === 'granted') {
          setLocationPermissionGranted(true)
          getUserLocation()
        } else if (permission.state === 'prompt') {
          setLocationPermissionGranted(null)
        } else {
          setLocationPermissionGranted(false)
        }

        permission.addEventListener('change', () => {
          if (permission.state === 'granted') {
            setLocationPermissionGranted(true)
            getUserLocation()
          } else {
            setLocationPermissionGranted(false)
          }
        })
      } catch (err) {
        console.error("Error checking location permission:", err)
        setLocationPermissionGranted(null)
      }
    }

    checkLocationPermission()
  }, [])

  const getUserLocation = () => {
    if (!navigator.geolocation) return

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords
        setUserLocation({ lat: latitude, lng: longitude })
        setLocationPermissionGranted(true)
      },
      (error) => {
        console.error("Geolocation error:", error)
        setLocationPermissionGranted(false)
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
    )
  }

  const requestLocationPermission = async () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.")
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords
        setUserLocation({ lat: latitude, lng: longitude })
        setLocationPermissionGranted(true)
      },
      (error) => {
        console.error("Geolocation error:", error)
        alert("Unable to get your location. Please enable location access in your browser settings.")
        setLocationPermissionGranted(false)
      },
      { enableHighAccuracy: true }
    )
  }

  const handleInputChange = (field: keyof FormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  const openLocationPicker = (type: "from" | "to") => {
    setLocationPickerType(type)
    setShowLocationPicker(true)
  }

  const handleLocationSelect = (location: string, coordinates: Coordinates) => {
    if (locationPickerType === "from") {
      handleInputChange("fromLocation", location)
      handleInputChange("fromCoordinates", coordinates)
    } else {
      handleInputChange("toLocation", location)
      handleInputChange("toCoordinates", coordinates)
    }
    setShowLocationPicker(false)
  }

  useEffect(() => {
    const calculateEstimate = async () => {
      const pickupPt = normalizePoint(formData.fromCoordinates)
      const dropoffPt = normalizePoint(formData.toCoordinates)
      if (
        !formData.fromLocation ||
        !formData.toLocation ||
        !formData.vehicleType ||
        !pickupPt ||
        !dropoffPt
      ) {
        setEstimatedPrice(null)
        setEstimatedTime(null)
        setEstimatedDistance(null)
        setRouteInfo(null);
        return
      }

      setIsLoadingEstimate(true)
      try {
        const token = getAuthToken();
        const headers: any = {};
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
        console.log(pickupPt, dropoffPt);

        const knownVehicles = ["Standard", "Executive", "Minibus", "Luxury"] as const
        const vtRaw = String(formData.vehicleType || "").trim()
        const vehicleType =
          knownVehicles.find((k) => k.toLowerCase() === vtRaw.toLowerCase()) || vtRaw

        const response = await axios.post(
          `${BACKEND_URL}/api/airport/calculate-fare`,
          {
            tripType: "one-way",
            pickupLocation: formData.fromLocation,
            dropoffLocation: formData.toLocation,
            vehicleType,
            pickupCoords: pickupPt,
            dropoffCoords: dropoffPt,
            via: []
          },
          { headers }
        )

        if (response.data) {
          const { estimatedFare, totalKm, eta } = response.data
          
          // setEstimatedPrice(`PKR ${estimatedFare.toLocaleString()}`);
          setEstimatedPrice(`$ ${estimatedFare.toLocaleString()}`);
          setEstimatedDistance(`${totalKm.toFixed(1)} km`);
          setEstimatedTime(eta?.durationText || "N/A");
          setRouteInfo({
            distance: `${totalKm.toFixed(1)} km`,
            duration: eta?.durationText || "N/A"
          });
        }
      } catch (err) {
        console.error("❌ Error calculating estimate:", err)
        setEstimatedPrice("Unable to calculate")
        setEstimatedTime("N/A")
        setEstimatedDistance("N/A")
      } finally {
        setIsLoadingEstimate(false)
      }
    }

    calculateEstimate()
  }, [formData.fromLocation, formData.toLocation, formData.fromCoordinates, formData.toCoordinates, formData.vehicleType])

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {}

    if (!formData.fromLocation) newErrors.fromLocation = "Airport pickup is required"
    if (!formData.toLocation) newErrors.toLocation = "Destination is required"
    if (!formData.passengerName || formData.passengerName.trim().length < 2) {
      newErrors.passengerName = "Please enter a valid name"
    }
    if (!formData.passengerMobile || !/^(\+92|0)?3[0-9]{9}$/.test(formData.passengerMobile.replace(/\s/g, ""))) {
      newErrors.passengerMobile = "Please enter a valid Pakistani mobile number"
    }
    if (!formData.bookingDate) newErrors.bookingDate = "Booking date is required"
    if (!formData.bookingTime) newErrors.bookingTime = "Booking time is required"

    if (formData.bookingDate && formData.bookingTime) {
      const bookingDateTime = new Date(`${formData.bookingDate}T${formData.bookingTime}`)
      const minBooking = new Date(Date.now() + 60 * 60 * 1000)
      if (bookingDateTime < minBooking) {
        newErrors.bookingDateTime = "Pickup must be scheduled at least 1 hour from now"
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!isServiceEnabled) {
      setErrors({ submit: "Airport service is temporarily unavailable." })
      return
    }
    if (!validateForm()) return

    setIsSubmitting(true)
    setSuccessMessage("")

    const bookingDateTime = new Date(`${formData.bookingDate}T${formData.bookingTime}`)

    const token = getAuthToken();
    const headers: any = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const payload = {
      passengerName: formData.passengerName.trim(),
      passengerPhone: formData.passengerMobile.replace(/\s/g, ""),
      tripType: "one-way",
      bookingDateTime: bookingDateTime.toISOString(),
      pickupLocation: formData.fromLocation,
      dropoffLocation: formData.toLocation,
      vehicleType: formData.vehicleType,
      paymentMethod: formData.paymentMethod,
      noteForDriver: formData.noteForDriver.trim(),
      pickupCoords: formData.fromCoordinates,
      dropoffCoords: formData.toCoordinates,
      via: [],
      ccEmails: [],
      timezone: getTimezoneOffset()
    }

    try {
      let res;
      if (editMode && bookingId) {
        // Update existing booking
        res = await axios.put(`${BACKEND_URL}/api/airport/${bookingId}`, payload, { headers })
        
        toast({
          title: "Booking Updated",
          description: "Your booking has been updated. Please confirm it again to proceed.",
        })
      } else {
        // Create new booking
        res = await axios.post(`${BACKEND_URL}/api/airport`, payload, { headers })
      }

      if (res?.data) {
        setSuccessMessage(editMode 
          ? "Booking updated successfully! Please confirm your changes."
          : "Booking created successfully! You will receive a confirmation SMS shortly."
        )
        
        // Reset form after short delay
        setTimeout(() => {
          navigate('/rides')
        }, 2000)
      }
    } catch (err) {
      console.error("Booking failed:", err)
      const axiosError = err as AxiosError<{ error?: string }>
      setErrors({
        submit: axiosError.response?.data?.error || "Failed to process booking. Please try again.",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const LocationPicker = () => {
    const [searchQuery, setSearchQuery] = useState("")
    const [suggestions, setSuggestions] = useState<Location[]>([])
    const [isSearching, setIsSearching] = useState(false)
    const [showMapSelection, setShowMapSelection] = useState(false)
    const [selectedMapLocation, setSelectedMapLocation] = useState<Coordinates | null>(null)
    
    const mapRef = useRef<HTMLDivElement>(null)
    const mapInstanceRef = useRef<L.Map | null>(null)
    const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)
    const markerRef = useRef<L.Marker | null>(null)
    const markersGroupRef = useRef<L.LayerGroup | null>(null)

    const displayLocations = locationPickerType === "from" 
      ? PAKISTAN_AIRPORTS 
      : (suggestions.length > 0 ? suggestions : [])

    useEffect(() => {
      if (!mapRef.current || mapInstanceRef.current || !showLocationPicker) return

      try {
        const mapCenter: [number, number] = userLocation 
          ? [userLocation.lat, userLocation.lng]
          : [31.5497, 74.3436]

        const map = L.map(mapRef.current).setView(mapCenter, userLocation ? 12 : 6)

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map)

        markersGroupRef.current = L.layerGroup().addTo(map)

        if (userLocation) {
          const userIcon = L.divIcon({
            html: '<div style="background-color: #4285f4; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
            className: 'user-location-marker',
            iconSize: [22, 22],
            iconAnchor: [11, 11]
          })
          L.marker([userLocation.lat, userLocation.lng], { icon: userIcon }).addTo(map)
        }

        if (locationPickerType === "to") {
          map.on('click', async (e: L.LeafletMouseEvent) => {
            if (!showMapSelection) return
            
            const { lat, lng } = e.latlng
            setSelectedMapLocation({ lat, lng })
            
            if (markerRef.current) {
              markerRef.current.setLatLng([lat, lng])
            } else {
              const clickIcon = L.divIcon({
                html: '<div style="background-color: #f97015; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 3px 8px rgba(249, 112, 21, 0.5);"></div>',
                className: 'selected-location-marker',
                iconSize: [30, 30],
                iconAnchor: [15, 15]
              })
              markerRef.current = L.marker([lat, lng], { icon: clickIcon }).addTo(map)
            }
          })
        }

        mapInstanceRef.current = map
      } catch (error) {
        console.error("Error initializing map:", error)
      }

      return () => {
        if (markerRef.current) {
          markerRef.current.remove()
          markerRef.current = null
        }
        if (markersGroupRef.current) {
          markersGroupRef.current.clearLayers()
        }
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove()
          mapInstanceRef.current = null
        }
      }
    }, [showLocationPicker, showMapSelection, userLocation])

    useEffect(() => {
      if (!mapInstanceRef.current || !showLocationPicker) return

      const map = mapInstanceRef.current

      if (displayLocations.length > 0 && !showMapSelection) {
        if (markersGroupRef.current) {
          markersGroupRef.current.clearLayers()
        }

        if (userLocation) {
          const userIcon = L.divIcon({
            html: '<div style="background-color: #4285f4; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
            className: 'user-location-marker',
            iconSize: [22, 22],
            iconAnchor: [11, 11]
          })
          L.marker([userLocation.lat, userLocation.lng], { icon: userIcon }).addTo(markersGroupRef.current!)
        }

        displayLocations.forEach((location) => {
          const icon = L.divIcon({
            html: `
              <div style="display: flex; flex-direction: column; align-items: center;">
                <div style="background: linear-gradient(135deg, #f97015 0%, #e8640f 100%); 
                            width: 36px; height: 36px; border-radius: 50%; 
                            border: 3px solid white; box-shadow: 0 4px 12px rgba(249, 112, 21, 0.5);
                            display: flex; align-items: center; justify-content: center;">
                  <span style="font-size: 20px;">${locationPickerType === "from" ? "✈️" : "📍"}</span>
                </div>
              </div>
            `,
            className: 'location-marker',
            iconSize: [42, 42],
            iconAnchor: [21, 42]
          })
          L.marker([location.lat, location.lng], { icon }).addTo(markersGroupRef.current!)
        })

        const bounds: [number, number][] = displayLocations.map((loc) => [loc.lat, loc.lng])
        if (userLocation) {
          bounds.push([userLocation.lat, userLocation.lng])
        }
        map.fitBounds(bounds, { padding: [80, 80], maxZoom: 13 })
      }

    }, [suggestions, showLocationPicker, showMapSelection, displayLocations, userLocation])

    const searchLocations = async (query: string) => {
      if (!query || query.length < 2) {
        setSuggestions([])
        return
      }

      setIsSearching(true)
      try {
        const searchUrl = `${OPENROUTE_BASE_URL}/geocode/search`
        
        const response = await axios.get(searchUrl, {
          params: {
            api_key: OPENROUTE_API_KEY,
            text: query,
            'boundary.country': 'PK',
            size: 6
          }
        })

        const results: Location[] = response.data.features.map((feature: any) => ({
          name: feature.properties.name || feature.properties.label || "Unknown location",
          subtitle: [feature.properties.locality, feature.properties.region, feature.properties.country]
            .filter(Boolean)
            .join(", ") || "Pakistan",
          lat: feature.geometry.coordinates[1],
          lng: feature.geometry.coordinates[0],
          type: feature.properties.source,
        }))

        setSuggestions(results)
      } catch (err) {
        console.error("Search error:", err)
        setSuggestions([])
      } finally {
        setIsSearching(false)
      }
    }

    useEffect(() => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }

      if (locationPickerType === "to" && searchQuery) {
        searchTimeoutRef.current = setTimeout(() => {
          searchLocations(searchQuery)
        }, 400)
      }

      return () => {
        if (searchTimeoutRef.current) {
          clearTimeout(searchTimeoutRef.current)
        }
      }
    }, [searchQuery, locationPickerType])

    const handleCurrentLocation = async () => {
      if (locationPickerType === "from") {
        alert("Please select an airport as pickup location")
        return
      }

      if (locationPermissionGranted === false) {
        requestLocationPermission()
        return
      }

      if (!userLocation) {
        getUserLocation()
        return
      }

      try {
        const reverseUrl = `${OPENROUTE_BASE_URL}/geocode/reverse`
        const response = await axios.get(reverseUrl, {
          params: {
            api_key: OPENROUTE_API_KEY,
            'point.lat': userLocation.lat,
            'point.lon': userLocation.lng,
            size: 1
          }
        })
        
        if (response.data.features && response.data.features.length > 0) {
          const address = response.data.features[0].properties.label
          handleLocationSelect(address, userLocation)
        } else {
          handleLocationSelect("Current Location", userLocation)
        }
      } catch (err) {
        console.error("Reverse geocoding error:", err)
        handleLocationSelect("Current Location", userLocation)
      }
    }

    const confirmMapSelection = async () => {
      if (!selectedMapLocation) return
      
      try {
        const reverseUrl = `${OPENROUTE_BASE_URL}/geocode/reverse`
        const response = await axios.get(reverseUrl, {
          params: {
            api_key: OPENROUTE_API_KEY,
            'point.lat': selectedMapLocation.lat,
            'point.lon': selectedMapLocation.lng,
            size: 1
          }
        })
        
        if (response.data.features && response.data.features.length > 0) {
          const address = response.data.features[0].properties.label
          handleLocationSelect(address, selectedMapLocation)
        } else {
          handleLocationSelect(`Location: ${selectedMapLocation.lat.toFixed(4)}, ${selectedMapLocation.lng.toFixed(4)}`, selectedMapLocation)
        }
      } catch (err) {
        console.error("Reverse geocoding error:", err)
        handleLocationSelect(`Location: ${selectedMapLocation.lat.toFixed(4)}, ${selectedMapLocation.lng.toFixed(4)}`, selectedMapLocation)
      }
    }

    const handleListLocationClick = (loc: Location) => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.setView([loc.lat, loc.lng], 14, { animate: true })
      }
    }

    if (!showLocationPicker) return null

    return (
      <div className="fixed inset-0 bg-white z-50 flex flex-col min-h-0">
        <div className="flex shrink-0 items-center justify-between p-4 border-b bg-gradient-to-r from-orange-50 to-white shadow-md">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setShowLocationPicker(false)
                setSearchQuery("")
                setSuggestions([])
                setShowMapSelection(false)
                setSelectedMapLocation(null)
              }}
              className="h-10 w-10"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              {locationPickerType === "from" ? (
                <>
                  <Plane className="h-5 w-5 text-[#f97015]" />
                  Select Airport
                </>
              ) : (
                <>
                  <MapPin className="h-5 w-5 text-[#f97015]" />
                  {showMapSelection ? "Choose on Map" : "Drop-off Location"}
                </>
              )}
            </h2>
          </div>
        </div>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col md:flex-row">
          <aside className="flex min-h-0 w-full min-w-0 max-w-full flex-1 flex-col bg-white shadow-[4px_0_24px_-8px_rgba(0,0,0,0.12)] md:w-2/5 md:flex-none md:shrink-0">
            {locationPickerType === "to" && !showMapSelection && (
              <div className="shrink-0 space-y-3 border-b bg-gray-50 px-3 py-4 sm:px-4">
                <div className="relative min-w-0">
                  <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search destination in Pakistan..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="box-border min-w-0 w-full rounded-xl border-2 border-gray-200 py-3 pl-11 pr-4 text-base outline-none focus:border-[#f97015] focus:ring-2 focus:ring-[#f97015] focus:ring-inset"
                    autoFocus
                  />
                  {isSearching && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2">
                      <SkyMoveLogoMark variant="micro" />
                    </span>
                  )}
                </div>
                
                <button
                  type="button"
                  className="box-border flex min-w-0 w-full items-center gap-3 rounded-xl border-2 border-gray-200 bg-white p-3 text-left shadow-sm transition-all hover:bg-gray-100"
                  onClick={() => setShowMapSelection(true)}
                >
                  <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
                    <MapIcon className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-left flex-1">
                    <div className="font-semibold text-blue-900">Choose on Map</div>
                    <div className="text-sm text-blue-700">Select your exact location</div>
                  </div>
                </button>
              </div>
            )}

            {locationPickerType === "to" && !showMapSelection && (
              <div className="shrink-0 border-b px-3 py-4 sm:px-4">
                <button
                  type="button"
                  className="box-border flex min-w-0 w-full items-center gap-3 rounded-xl border-2 border-gray-200 bg-white p-3 text-left shadow-sm transition-all hover:bg-gray-50"
                  onClick={handleCurrentLocation}
                  disabled={locationPermissionGranted === false && !userLocation}
                >
                  <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                    <Navigation className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-left flex-1">
                    <div className="font-semibold text-green-900">Use Current Location</div>
                    <div className="text-sm text-green-700">
                      {locationPermissionGranted === false 
                        ? "Click to enable location access" 
                        : "GPS-based location"}
                    </div>
                  </div>
                </button>
              </div>
            )}

            {showMapSelection && selectedMapLocation && (
              <div className="z-10 shrink-0 border-b bg-gradient-to-r from-orange-50 to-amber-50 p-4">
                <div className="space-y-3">
                  <div className="text-sm text-gray-600">
                    <strong>Selected:</strong> {selectedMapLocation.lat.toFixed(6)}, {selectedMapLocation.lng.toFixed(6)}
                  </div>
                  <Button
                    onClick={confirmMapSelection}
                    className="w-full bg-[#f97015] hover:bg-[#e8640f] text-white font-semibold py-3 rounded-xl shadow-lg"
                  >
                    <CheckCircle className="h-5 w-5 mr-2" />
                    Confirm Location
                  </Button>
                  <Button
                    onClick={() => {
                      setShowMapSelection(false)
                      setSelectedMapLocation(null)
                      if (markerRef.current) {
                        markerRef.current.remove()
                        markerRef.current = null
                      }
                    }}
                    variant="outline"
                    className="w-full"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {!showMapSelection && (
              <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">
                <div className="box-border min-w-0 px-3 py-4 pb-8 sm:px-4">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-600">
                    {locationPickerType === "from" ? (
                      <>
                        <Plane className="h-4 w-4 text-[#f97015]" />
                        Pakistan Airports
                      </>
                    ) : (
                      searchQuery ? `Search results (${displayLocations.length})` : "Search for destination"
                    )}
                  </h3>
                  <div className="min-w-0 space-y-2">
                    {displayLocations.map((location, index) => (
                      <button
                        type="button"
                        key={index}
                        className="box-border flex min-w-0 w-full items-center gap-3 rounded-xl border-2 border-transparent p-4 text-left transition-all hover:border-[#f97015] hover:bg-gray-50 hover:shadow-md"
                        onClick={() => {
                          handleLocationSelect(location.name, { lat: location.lat, lng: location.lng })
                          handleListLocationClick(location)
                        }}
                      >
                        <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
                          {locationPickerType === "from" ? (
                            <Plane className="h-6 w-6 text-[#f97015]" />
                          ) : (
                            <MapPin className="h-6 w-6 text-[#f97015]" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-gray-900 truncate">{location.name}</div>
                          <div className="text-sm text-gray-500 truncate">{location.subtitle}</div>
                        </div>
                      </button>
                    ))}
                    {locationPickerType === "to" && searchQuery && displayLocations.length === 0 && !isSearching && (
                      <div className="text-center py-8 text-gray-500">
                        <MapPin className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                        <p>No results found</p>
                        <p className="text-sm">Try searching with different keywords</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </aside>

          <div className="relative hidden min-h-0 min-w-0 flex-1 overflow-hidden bg-gray-200 md:block">
            <div ref={mapRef} className="absolute inset-0 z-0 h-full w-full" />
            
            {showMapSelection && (
              <div className="absolute top-6 left-6 bg-white/95 backdrop-blur rounded-xl shadow-2xl p-4 max-w-sm z-[1000] border-l-4 border-[#f97015]">
                <div className="flex items-center gap-3 mb-2">
                  <Crosshair className="h-6 w-6 text-[#f97015]" />
                  <span className="font-bold text-lg">Tap on Map</span>
                </div>
                <p className="text-sm text-gray-600">Click anywhere on the map to select your drop-off location.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="flex h-screen flex-col md:flex-row">
        {/* Left Side - Form */}
        <div className="w-full md:w-[450px] bg-white flex flex-col shadow-2xl z-10 overflow-hidden">
          {/* Header */}
          <div className="p-5 border-b bg-gradient-to-r from-orange-50 via-amber-50 to-white shrink-0">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-[#f97015] to-[#e8640f] rounded-2xl flex items-center justify-center shadow-lg">
                <span className="font-bold text-white text-2xl">Y</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {editMode ? "Edit Airport Transfer" : "Airport Transfer"}
                </h1>
                <p className="text-sm text-gray-600">
                  {editMode ? "Update your booking details" : "Book your ride from any Pakistan airport"}
                </p>
              </div>
            </div>
            
            {editMode && (
              <div className="p-3 bg-blue-50 rounded-xl border-2 border-blue-200 flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-blue-800 font-medium">
                  Changes will require re-confirmation. Your booking status will be reset to "estimated".
                </p>
              </div>
            )}
            {!isServiceEnabled && (
              <div className="mt-3 p-3 bg-red-50 rounded-xl border-2 border-red-200">
                <p className="text-xs text-red-800 font-medium">
                  Airport service is temporarily unavailable. Please try another service for now.
                </p>
              </div>
            )}
          </div>

          {successMessage && (
            <div className="mx-4 mt-4 p-4 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-xl flex items-start gap-3 animate-in slide-in-from-top shadow-md">
              <CheckCircle className="h-6 w-6 text-green-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-green-800 font-medium">{successMessage}</p>
            </div>
          )}

          {errors.submit && (
            <div className="mx-4 mt-4 p-4 bg-gradient-to-r from-red-50 to-rose-50 border-2 border-red-300 rounded-xl flex items-start gap-3 animate-in slide-in-from-top shadow-md">
              <AlertCircle className="h-6 w-6 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-800 font-medium">{errors.submit}</p>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <BookingTemplateControls
              apiBase={BACKEND_URL}
              serviceType="airport"
              disabled={!isServiceEnabled}
              buildSnapshot={() => ({
                pickupLocation: formData.fromLocation,
                dropoffLocation: formData.toLocation,
                vehicleType: formData.vehicleType,
                passengerName: formData.passengerName,
                passengerPhone: formData.passengerMobile,
                note: formData.noteForDriver,
                suggestedLabel:
                  formData.fromLocation && formData.toLocation
                    ? `${formData.fromLocation.slice(0, 32)} → ${formData.toLocation.slice(0, 32)}`
                    : "Airport transfer",
              })}
              onApply={(t) => {
                const pickupName = (t.pickupLocation || "").trim()
                const dropName = (t.dropoffLocation || "").trim()
                const pn = pickupName.toLowerCase()
                const ap =
                  PAKISTAN_AIRPORTS.find(
                    (a) => a.name.trim().toLowerCase() === pn
                  ) ?? null

                let skipDropoffGeocode = false
                setFormData((prev) => {
                  const sameDropText =
                    Boolean(dropName) && dropName === (prev.toLocation || "").trim()
                  const fromCoords = ap
                    ? { lat: ap.lat, lng: ap.lng }
                    : normalizePoint(prev.fromCoordinates)
                  const toCoords = sameDropText
                    ? normalizePoint(prev.toCoordinates)
                    : null
                  skipDropoffGeocode = Boolean(toCoords)
                  return {
                    ...prev,
                    fromLocation: pickupName || prev.fromLocation,
                    fromCoordinates: fromCoords,
                    toLocation: dropName || prev.toLocation,
                    toCoordinates: toCoords,
                    vehicleType: (t.vehicleType || "").trim() || prev.vehicleType,
                    ...(t.passengerName !== undefined
                      ? { passengerName: String(t.passengerName ?? "").trim() }
                      : {}),
                    ...(t.passengerPhone !== undefined
                      ? { passengerMobile: String(t.passengerPhone ?? "").trim() }
                      : {}),
                    ...(t.note !== undefined ? { noteForDriver: String(t.note ?? "").trim() } : {}),
                  }
                })

                if (!dropName || skipDropoffGeocode) return

                void (async () => {
                  const resolved = await geocodePakistanAddress(dropName)
                  if (!resolved) {
                    toast({
                      title: "Drop-off map pin",
                      description:
                        "Could not resolve the saved address on the map. Open drop-off and tap the map or search to set the pin.",
                      variant: "destructive",
                    })
                    return
                  }
                  setFormData((p) => {
                    if ((p.toLocation || "").trim() !== dropName) return p
                    if (normalizePoint(p.toCoordinates)) return p
                    return { ...p, toCoordinates: resolved }
                  })
                })()
              }}
            />

            {/* Location Inputs */}
            <div className="space-y-3">
              <div className="relative">
                <div
                  className={`flex items-center gap-3 p-4 border-2 rounded-xl hover:border-[#f97015] transition-all cursor-pointer ${
                    errors.fromLocation ? "border-red-300 bg-red-50" : formData.fromLocation ? "border-green-300 bg-green-50 shadow-sm" : "border-gray-200 bg-white"
                  }`}
                  onClick={() => openLocationPicker("from")}
                >
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    <Plane className="h-5 w-5 text-gray-500" />
                  </div>
                  <div className="flex-1">
                    {formData.fromLocation ? (
                      <div className="text-sm">
                        <div className="font-semibold text-gray-900 truncate">{formData.fromLocation}</div>
                        <div className="text-xs text-gray-500">Pickup Airport</div>
                      </div>
                    ) : (
                      <div className="text-sm text-gray-500 font-medium">Select Airport</div>
                    )}
                  </div>
                </div>
                {errors.fromLocation && (
                  <p className="text-xs text-red-600 mt-1.5 ml-1 font-medium">{errors.fromLocation}</p>
                )}
              </div>

              <div className="flex justify-center">
                <div className="w-0.5 h-6 bg-gray-300"></div>
              </div>

              <div className="relative">
                <div
                  className={`flex items-center gap-3 p-4 border-2 rounded-xl hover:border-[#f97015] transition-all cursor-pointer ${
                    errors.toLocation ? "border-red-300 bg-red-50" : formData.toLocation ? "border-green-300 bg-green-50 shadow-sm" : "border-gray-200 bg-white"
                  }`}
                  onClick={() => openLocationPicker("to")}
                >
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    <MapPin className="h-5 w-5 text-gray-500" />
                  </div>
                  <div className="flex-1">
                    {formData.toLocation ? (
                      <div className="text-sm">
                        <div className="font-semibold text-gray-900 truncate">{formData.toLocation}</div>
                        <div className="text-xs text-gray-500">Drop-off Location</div>
                      </div>
                    ) : (
                      <div className="text-sm text-gray-500 font-medium">Where to?</div>
                    )}
                  </div>
                </div>
                {errors.toLocation && (
                  <p className="text-xs text-red-600 mt-1.5 ml-1 font-medium">{errors.toLocation}</p>
                )}
              </div>
            </div>

            {/* Date and Time */}
            <div className="space-y-3 bg-gray-50 p-4 rounded-xl border border-gray-100">
              <h3 className="font-semibold flex items-center gap-2 text-gray-900 text-sm">
                <Calendar className="h-4 w-4 text-[#f97015]" />
                Journey Details
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Date</label>
                  <input
                    type="date"
                    value={formData.bookingDate}
                    onChange={(e) => handleInputChange("bookingDate", e.target.value)}
                    min={new Date().toISOString().split("T")[0]}
                    className={`w-full p-2.5 border-2 rounded-lg focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
                      errors.bookingDate ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
                    }`}
                  />
                  {errors.bookingDate && (
                    <p className="text-xs text-red-600 mt-1 font-medium">{errors.bookingDate}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Time</label>
                  <input
                    type="time"
                    value={formData.bookingTime}
                    onChange={(e) => handleInputChange("bookingTime", e.target.value)}
                    className={`w-full p-2.5 border-2 rounded-lg focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
                      errors.bookingTime ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
                    }`}
                  />
                  {errors.bookingTime && (
                    <p className="text-xs text-red-600 mt-1 font-medium">{errors.bookingTime}</p>
                  )}
                </div>
              </div>
              {errors.bookingDateTime && (
                <p className="text-xs text-red-600 mt-1 font-medium">{errors.bookingDateTime}</p>
              )}
            </div>

            {/* Vehicle Selection */}
            {formData.fromLocation && formData.toLocation && (
              <div className="space-y-3">
                <h3 className="font-semibold flex items-center gap-2 text-gray-900 text-sm">
                  <Car className="h-4 w-4 text-[#f97015]" />
                  Choose Your Ride
                </h3>
                {isLoadingVehicles ? (
                  <div className="flex items-center justify-center py-8">
                    <SkyMoveLogoLoader variant="compact" showWordmark={false} message="Loading vehicles…" />
                  </div>
                ) : (
                  <div className="space-y-2">
                    {vehicleTypes.map((vehicle) => (
                      <button
                        key={vehicle.value}
                        className={`w-full p-3 border-2 rounded-xl text-left transition-all ${
                          formData.vehicleType === vehicle.value
                            ? "border-[#f97015] bg-orange-50 shadow-sm"
                            : "border-gray-200 hover:border-gray-300 bg-white"
                        }`}
                        onClick={() => handleInputChange("vehicleType", vehicle.value)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-3xl">{vehicle.icon}</span>
                            <div>
                              <div className="font-bold text-sm">{vehicle.label}</div>
                              <div className="text-xs text-gray-600">{vehicle.subtitle}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            {/* <div className="font-bold text-[#f97015]">PKR {vehicle.pricePerKm}/km</div> */}
                            <div className="font-bold text-[#f97015]">${vehicle.pricePerKm.toFixed(2)}/km</div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Passenger Details */}
            <div className="space-y-3 bg-gray-50 p-4 rounded-xl border border-gray-100">
              <h3 className="font-semibold flex items-center gap-2 text-gray-900 text-sm">
                <User className="h-4 w-4 text-[#f97015]" />
                Passenger Information
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    placeholder="John Doe"
                    value={formData.passengerName}
                    onChange={(e) => handleInputChange("passengerName", e.target.value)}
                    className={`w-full p-2.5 border-2 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
                      errors.passengerName ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
                    }`}
                  />
                  {errors.passengerName && (
                    <p className="text-xs text-red-600 mt-1 font-medium">{errors.passengerName}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Mobile Number</label>
                  <input
                    type="tel"
                    placeholder="+92 300 1234567"
                    value={formData.passengerMobile}
                    onChange={(e) => handleInputChange("passengerMobile", e.target.value)}
                    className={`w-full p-2.5 border-2 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
                      errors.passengerMobile ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
                    }`}
                  />
                  {errors.passengerMobile && (
                    <p className="text-xs text-red-600 mt-1 font-medium">{errors.passengerMobile}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2 text-gray-900 text-sm">
                <CreditCard className="h-4 w-4 text-[#f97015]" />
                Payment Method
              </h3>
              {paymentMethods.length === 1 && (
                <p className="text-xs text-gray-500">Only card payments are currently enabled.</p>
              )}
              <div className={`${paymentMethods.length === 1 ? "grid grid-cols-1" : "grid grid-cols-3"} gap-2`}>
                {paymentMethods.map((method) => (
                  <button
                    key={method.value}
                    className={`border-2 rounded-xl text-center transition-all ${
                      paymentMethods.length === 1 ? "p-4" : "p-3"
                    } ${
                      formData.paymentMethod === method.value
                        ? "border-[#f97015] bg-orange-50"
                        : "border-gray-200 bg-white hover:bg-gray-50"
                    }`}
                    onClick={() => handleInputChange("paymentMethod", method.value)}
                  >
                    <div className="text-2xl mb-1">{method.icon}</div>
                    <div className="text-xs font-semibold">{method.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2 text-gray-900 text-sm">
                <MessageSquare className="h-4 w-4 text-[#f97015]" />
                Notes <span className="text-xs text-gray-400 font-normal">(Optional)</span>
              </h3>
              <textarea
                placeholder="Any special requests for the driver..."
                value={formData.noteForDriver}
                onChange={(e) => handleInputChange("noteForDriver", e.target.value)}
                rows={3}
                className="w-full p-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent resize-none transition-all bg-white text-sm"
              />
            </div>
          </div>

          {/* Bottom Action */}
          <div className="p-4 border-t bg-white shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] shrink-0">
            {formData.fromLocation && formData.toLocation && formData.vehicleType && (
              <div className="mb-4 p-4 bg-orange-50 rounded-xl border-2 border-orange-100">
                <div className="flex justify-between items-center">
                  <div>
                    {isLoadingEstimate ? (
                      <div className="flex items-center gap-2">
                        <SkyMoveLogoMark variant="micro" />
                        <span className="text-sm text-gray-600">Calculating...</span>
                      </div>
                    ) : (
                      <>
                        <div className="text-2xl font-bold text-[#f97015]">{estimatedPrice || "N/A"}</div>
                        <div className="text-xs text-gray-600 flex items-center gap-3 mt-1">
                          {estimatedDistance && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {estimatedDistance}</span>}
                          {estimatedTime && <span className="flex items-center gap-1">⏱️ {estimatedTime}</span>}
                        </div>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1 bg-white px-3 py-1.5 rounded-lg shadow-sm border border-yellow-300">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span className="text-xs font-bold">4.9</span>
                  </div>
                </div>
              </div>
            )}

            <Button
              onClick={handleSubmit}
              className="w-full bg-[#f97015] hover:bg-[#e8640f] text-white font-bold py-3.5 rounded-xl transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={
                !isServiceEnabled ||
                !formData.fromLocation ||
                !formData.toLocation ||
                !formData.passengerName ||
                !formData.passengerMobile ||
                !formData.bookingDate ||
                !formData.bookingTime ||
                isSubmitting ||
                isLoadingVehicles
              }
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <SkyMoveLogoMark variant="micro" />
                  Processing...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2 text-lg">
                  {editMode ? "Update Booking" : "Confirm Booking"}
                </span>
              )}
            </Button>

            <div className="mt-3 text-center">
              <div className="flex items-center justify-center gap-2 text-[10px] text-gray-400 uppercase tracking-wider">
                <Shield className="h-3 w-3" />
                <span>Secure • Reliable • 24/7</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Live Map */}
        {/* <div className="flex-1 relative bg-gray-200 min-h-[400px] md:min-h-screen">
          <div className="absolute inset-0">
            <LiveMap
              fromLocation={formData.fromCoordinates}
              toLocation={formData.toCoordinates}
              routeInfo={routeInfo}
              estimatedPrice={estimatedPrice}
            />
          </div>
        </div> */}
        <div className="min-h-0 min-w-0 flex-1 relative max-md:min-h-[400px] bg-gray-200 md:min-h-screen">
          {!showLocationPicker && (
            <div className="absolute inset-0">
              <LiveMap
                fromLocation={formData.fromCoordinates}
                toLocation={formData.toCoordinates}
                routeInfo={routeInfo}
                estimatedPrice={estimatedPrice}
              />
            </div>
          )}
        </div>
      </div>

      {/* Location Picker Modal */}
      <LocationPicker />
    </div>
  )
}

export default OpenStreetMapsBooking