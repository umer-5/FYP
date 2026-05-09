"use client"

import { useState, useRef, useEffect } from "react"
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
  CheckCircle,
  Navigation,
  Clock,
  AlertCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import axios, { AxiosError } from "axios"
import { toast } from "@/components/ui/use-toast"
import { BookingTemplateControls } from "@/components/BookingTemplateControls"
import { SkyMoveLogoLoader, SkyMoveLogoMark } from "@/components/SkyMoveLogoLoader"
import { defaultServiceAvailability, fetchServiceAvailability } from "@/lib/serviceAvailability"
import { isVehicleTypeEnabledForBooking } from "@/lib/vehicleTypeAvailability"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

// OpenRouteService API Configuration
const OPENROUTE_API_KEY = "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImE1ZDVjMTNiOGFmMjQ1OTlhMjNlYmFhOGNlOWUyNzM0IiwiaCI6Im11cm11cjY0In0="
const OPENROUTE_BASE_URL = "https://api.openrouteservice.org"
const BACKEND_URL = "http://localhost:5000"

// Fix Leaflet default marker icon issue (Leaflet typings omit legacy _getIconUrl)
const _leafletIconProto = L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown }
delete _leafletIconProto._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
})

interface Coordinates {
  lat: number
  lng: number
}

interface FormData {
  pickupDateTime: string
  returnDateTime: string
  pickupLocation: string
  returnLocation: string
  pickupCoordinates: Coordinates | null
  returnCoordinates: Coordinates | null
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
  hourlyRate: number
  icon: string
}

const getTimezoneOffset = () => {
  const offset = -new Date().getTimezoneOffset(); // in minutes
  const hours = Math.floor(Math.abs(offset) / 60);
  const minutes = Math.abs(offset) % 60;
  const sign = offset >= 0 ? '+' : '-';
  return `${sign}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

const RentACarForm = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const editMode = location.state?.editMode || false
  const existingBooking = location.state?.booking || null
  const bookingId = location.state?.bookingId || null

  const [formData, setFormData] = useState<FormData>({
    pickupDateTime: "",
    returnDateTime: "",
    pickupLocation: "",
    returnLocation: "",
    pickupCoordinates: null,
    returnCoordinates: null,
    vehicleType: "",
    noteForDriver: "",
    paymentMethod: "Card",
  })

  const [showLocationPicker, setShowLocationPicker] = useState(false)
  const [locationPickerType, setLocationPickerType] = useState<"pickup" | "return">("pickup")
  const [estimatedPrice, setEstimatedPrice] = useState<string | null>(null)
  const [rentalDuration, setRentalDuration] = useState<string | null>(null)
  const [isLoadingEstimate, setIsLoadingEstimate] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [successMessage, setSuccessMessage] = useState("")
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([])
  const [isLoadingVehicles, setIsLoadingVehicles] = useState(true)
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null)
  const [locationPermissionGranted, setLocationPermissionGranted] = useState<boolean | null>(null)
  const [isServiceEnabled, setIsServiceEnabled] = useState(defaultServiceAvailability.rentACar)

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
      setIsServiceEnabled(availability.rentACar)
    }
    loadAvailability()
  }, [])

  // Load existing booking data if in edit mode
  useEffect(() => {
    if (editMode && existingBooking) {
      console.log("📝 Loading existing Rent-a-Car booking for edit:", existingBooking)
      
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

      // Parse pickup datetime
      const pickupDateTimeStr = toLocalDateTimeString(existingBooking.pickupDateTime);

      // Parse return datetime
      const returnDateTimeStr = toLocalDateTimeString(existingBooking.returnDateTime);

      setFormData({
        pickupDateTime: pickupDateTimeStr,
        returnDateTime: returnDateTimeStr,
        pickupLocation: existingBooking.pickupLocation || "",
        returnLocation: existingBooking.returnLocation || "",
        pickupCoordinates: existingBooking.pickupCoords || null,
        returnCoordinates: existingBooking.returnCoords || null,
        vehicleType: existingBooking.vehicleType || "",
        noteForDriver: existingBooking.note || existingBooking.noteForDriver || "",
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
        const response = await axios.get(`${BACKEND_URL}/api/rentACar/fare-config`, {
          validateStatus: (status) => status < 500
        })
        
        console.log("✅ Rent-a-Car vehicle types response:", response.data);
        
        if (response.data) {
          const baseRate = response.data.baseRatePerHour || 500
          const multipliers = response.data.vehicleMultipliers || {}
          const vtConfig = response.data.vehicleTypes
          const vehicles: VehicleType[] = Object.entries(multipliers)
            .filter(([key]) => isVehicleTypeEnabledForBooking(key, vtConfig))
            .map(([key, mult]: [string, unknown]) => {
            const multiplier = typeof mult === 'number' ? mult : 1
            const hourlyRate = Math.round(baseRate * multiplier)
            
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
              hourlyRate,
              icon: iconMap[key] || '🚗',
            }
          })
          
          setVehicleTypes(vehicles)
          setFormData((prev) => {
            if (vehicles.length === 0) return prev
            const ok = vehicles.some((v) => v.value === prev.vehicleType)
            if (ok) return prev
            return { ...prev, vehicleType: vehicles[0].value }
          })
        }
      } catch (err) {
        console.warn("⚠️ Using fallback vehicle types")
        const fallbackVehicles: VehicleType[] = [
          { value: "Standard", label: "Standard", subtitle: "Budget-friendly", hourlyRate: 500, icon: "🚗" },
          { value: "Executive", label: "Executive", subtitle: "More comfort", hourlyRate: 750, icon: "🚙" },
          { value: "Minibus", label: "Minibus", subtitle: "6+ passengers", hourlyRate: 1000, icon: "🚐" },
          { value: "Luxury", label: "Luxury", subtitle: "Premium", hourlyRate: 1500, icon: "🚘" },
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
    // Intentionally mount-only: avoid re-running when formData/handleInputChange identity changes
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only vehicle catalog fetch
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

  const handleInputChange = <K extends keyof FormData>(field: K, value: FormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  const openLocationPicker = (type: "pickup" | "return") => {
    setLocationPickerType(type)
    setShowLocationPicker(true)
  }

  const handleLocationSelect = (location: string, coordinates: Coordinates) => {
    if (locationPickerType === "pickup") {
      handleInputChange("pickupLocation", location)
      handleInputChange("pickupCoordinates", coordinates)
    } else {
      handleInputChange("returnLocation", location)
      handleInputChange("returnCoordinates", coordinates)
    }
    setShowLocationPicker(false)
  }

  useEffect(() => {
    const calculateEstimate = async () => {
      if (!formData.pickupDateTime || !formData.returnDateTime || !formData.vehicleType) {
        setEstimatedPrice(null)
        setRentalDuration(null)
        return
      }

      setIsLoadingEstimate(true)
      try {
        const token = getAuthToken();
        const headers: Record<string, string> = {}
        if (token) {
          headers.Authorization = `Bearer ${token}`
        }

        const response = await axios.post(
          `${BACKEND_URL}/api/rentACar/estimate-fare`,
          {
            vehicleType: formData.vehicleType,
            pickupDateTime: formData.pickupDateTime,
            returnDateTime: formData.returnDateTime,
          },
          { headers }
        )

        if (response.data) {
          const { estimatedFare, durationHours } = response.data
          
          // setEstimatedPrice(`PKR ${estimatedFare.toLocaleString()}`)
          setEstimatedPrice(`$ ${estimatedFare.toFixed(2)}`)
          setRentalDuration(`${durationHours} hours`)
        }
      } catch (err) {
        console.error("❌ Error calculating estimate:", err)
        setEstimatedPrice("Unable to calculate")
        setRentalDuration("N/A")
      } finally {
        setIsLoadingEstimate(false)
      }
    }

    calculateEstimate()
  }, [formData.pickupDateTime, formData.returnDateTime, formData.vehicleType])

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {}

    if (!formData.pickupLocation) newErrors.pickupLocation = "Pickup location is required"
    if (!formData.pickupCoordinates) newErrors.pickupCoordinates = "Pickup coordinates are required"
    if (!formData.pickupDateTime) newErrors.pickupDateTime = "Pickup date and time is required"
    if (!formData.returnDateTime) newErrors.returnDateTime = "Return date and time is required"
    if (!formData.vehicleType) newErrors.vehicleType = "Please select a vehicle type"

    if (formData.pickupDateTime && formData.returnDateTime) {
      const pickupDT = new Date(formData.pickupDateTime)
      const returnDT = new Date(formData.returnDateTime)
      const minPickup = new Date(Date.now() + 60 * 60 * 1000)

      if (pickupDT < minPickup) {
        newErrors.pickupDateTime = "Pickup must be at least 1 hour from now"
      }
      if (returnDT <= pickupDT) {
        newErrors.returnDateTime = "Return time must be after pickup time"
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!isServiceEnabled) {
      setErrors({ submit: "Rent-a-Car service is temporarily unavailable." })
      return
    }
    if (!validateForm()) return

    setIsSubmitting(true)
    setSuccessMessage("")

    const token = getAuthToken();
    const headers: Record<string, string> = {}
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    const payload = {
      vehicleType: formData.vehicleType,
      pickupLocation: formData.pickupLocation,
      returnLocation: formData.returnLocation || formData.pickupLocation, // Default to pickup location
      pickupCoords: formData.pickupCoordinates,
      returnCoords: formData.returnCoordinates || formData.pickupCoordinates, // Default to pickup coordinates
      pickupDateTime: formData.pickupDateTime,
      returnDateTime: formData.returnDateTime,
      paymentMethod: formData.paymentMethod,
      note: formData.noteForDriver.trim(),
      timezone: getTimezoneOffset()
    }

    try {
      let res;
      if (editMode && bookingId) {
        // Update existing booking
        res = await axios.put(`${BACKEND_URL}/api/rentACar/update/${bookingId}`, payload, { headers })
        
        toast({
          title: "Booking Updated",
          description: "Your booking has been updated. Please confirm it again to proceed.",
        })
      } else {
        // Create new booking
        res = await axios.post(`${BACKEND_URL}/api/rentACar/book`, payload, { headers })
      }

      if (res?.data) {
        setSuccessMessage(editMode 
          ? "Booking updated successfully! Please confirm your changes."
          : "Booking created successfully! You will receive a confirmation SMS shortly."
        )
        
        // Navigate back to rides after short delay
        setTimeout(() => {
          navigate('/rides')
        }, 2000)
      }
    } catch (err) {
      console.error("Booking failed:", err)
      const axiosError = err as AxiosError<{ error?: string }>
      setErrors({
        submit: axiosError.response?.data?.error || "Failed to create booking. Please try again.",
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
    const pickupMarkerRef = useRef<L.Marker | null>(null)
    const returnMarkerRef = useRef<L.Marker | null>(null)
    const markersGroupRef = useRef<L.LayerGroup | null>(null)

    const getSelectionMarkerIcon = (type: "pickup" | "return") =>
      L.divIcon({
        html:
          type === "pickup"
            ? `<div style="position: relative; width: 38px; height: 38px;">
                 <div style="position:absolute; inset:0; border-radius:9999px; background: rgba(34,197,94,0.28);"></div>
                 <div style="position:absolute; left:6px; top:6px; width:26px; height:26px; border-radius:9999px; background: linear-gradient(135deg, #22c55e, #16a34a); border:2px solid white; box-shadow:0 6px 16px rgba(22,163,74,0.45); display:flex; align-items:center; justify-content:center; color:#fff; font-size:13px; font-weight:700;">P</div>
               </div>`
            : `<div style="position: relative; width: 38px; height: 38px;">
                 <div style="position:absolute; inset:0; border-radius:9999px; background: rgba(249,115,22,0.28);"></div>
                 <div style="position:absolute; left:6px; top:6px; width:26px; height:26px; border-radius:9999px; background: linear-gradient(135deg, #f97316, #ea580c); border:2px solid white; box-shadow:0 6px 16px rgba(234,88,12,0.45); display:flex; align-items:center; justify-content:center; color:#fff; font-size:13px; font-weight:700;">D</div>
               </div>`,
        className: `selected-location-marker-${type}`,
        iconSize: [38, 38],
        iconAnchor: [19, 19],
      })

    const getSavedPointIcon = (type: "pickup" | "return") =>
      L.divIcon({
        html:
          type === "pickup"
            ? '<div style="width:18px; height:18px; border-radius:9999px; background:#22c55e; border:2px solid white; box-shadow:0 2px 8px rgba(0,0,0,0.25);"></div>'
            : '<div style="width:18px; height:18px; border-radius:9999px; background:#f97316; border:2px solid white; box-shadow:0 2px 8px rgba(0,0,0,0.25);"></div>',
        className: `saved-location-marker-${type}`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      })

    useEffect(() => {
      if (!mapRef.current || mapInstanceRef.current || !showLocationPicker) return

      try {
        const mapCenter: [number, number] = userLocation 
          ? [userLocation.lat, userLocation.lng]
          : [31.5497, 74.3436] // Lahore center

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

        if (formData.pickupCoordinates) {
          pickupMarkerRef.current = L.marker(
            [formData.pickupCoordinates.lat, formData.pickupCoordinates.lng],
            { icon: getSavedPointIcon("pickup") }
          )
            .addTo(map)
            .bindTooltip("Current Pickup", { direction: "top", offset: [0, -8] })
        }

        if (formData.returnCoordinates) {
          returnMarkerRef.current = L.marker(
            [formData.returnCoordinates.lat, formData.returnCoordinates.lng],
            { icon: getSavedPointIcon("return") }
          )
            .addTo(map)
            .bindTooltip("Current Dropoff", { direction: "top", offset: [0, -8] })
        }

        map.on('click', async (e: L.LeafletMouseEvent) => {
          if (!showMapSelection) return
          
          const { lat, lng } = e.latlng
          setSelectedMapLocation({ lat, lng })
          
          if (markerRef.current) {
            markerRef.current.setLatLng([lat, lng])
            markerRef.current.setIcon(getSelectionMarkerIcon(locationPickerType))
          } else {
            markerRef.current = L.marker([lat, lng], { icon: getSelectionMarkerIcon(locationPickerType) }).addTo(map)
          }

          markerRef.current
            .bindTooltip(
              locationPickerType === "pickup" ? "Pickup point selected" : "Dropoff point selected",
              { direction: "top", offset: [0, -14] }
            )
            .openTooltip()
        })

        mapInstanceRef.current = map
      } catch (error) {
        console.error("Error initializing map:", error)
      }

      return () => {
        if (markerRef.current) {
          markerRef.current.remove()
          markerRef.current = null
        }
        if (pickupMarkerRef.current) {
          pickupMarkerRef.current.remove()
          pickupMarkerRef.current = null
        }
        if (returnMarkerRef.current) {
          returnMarkerRef.current.remove()
          returnMarkerRef.current = null
        }
        if (markersGroupRef.current) {
          markersGroupRef.current.clearLayers()
        }
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove()
          mapInstanceRef.current = null
        }
      }
    }, [showLocationPicker, showMapSelection, userLocation, formData.pickupCoordinates, formData.returnCoordinates, locationPickerType])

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

      if (searchQuery) {
        searchTimeoutRef.current = setTimeout(() => {
          searchLocations(searchQuery)
        }, 400)
      }

      return () => {
        if (searchTimeoutRef.current) {
          clearTimeout(searchTimeoutRef.current)
        }
      }
    }, [searchQuery])

    const handleCurrentLocation = async () => {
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

    if (!showLocationPicker) return null

    return (
      <div className="fixed inset-0 bg-white z-50 flex flex-col">
        <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-orange-50 to-white shadow-md">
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
              <MapPin className="h-5 w-5 text-[#f97015]" />
              {locationPickerType === "pickup" ? "Pickup Location" : "Return Location"}
            </h2>
          </div>
        </div>

        <div className="flex-1 flex overflow-hidden">
          <div className="w-full md:w-2/5 flex flex-col bg-white overflow-hidden">
            <div className="p-4 border-b space-y-3 bg-gray-50">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search location in Pakistan..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent text-base outline-none"
                  autoFocus
                />
                {isSearching && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 transform">
                    <SkyMoveLogoMark variant="micro" />
                  </span>
                )}
              </div>
              
              <button
                className="flex items-center gap-3 w-full p-3 rounded-xl hover:bg-gray-100 transition-all bg-white border-2 border-gray-200 shadow-sm"
                onClick={() => setShowMapSelection(true)}
              >
                <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
                  <Crosshair className="h-5 w-5 text-white" />
                </div>
                <div className="text-left flex-1">
                  <div className="font-semibold text-blue-900">Choose on Map</div>
                  <div className="text-sm text-blue-700">Select your exact location</div>
                </div>
              </button>
            </div>

            <div className="p-4 border-b">
              <button
                className="flex items-center gap-3 w-full p-3 rounded-xl hover:bg-gray-50 transition-all bg-white border-2 border-gray-200 shadow-sm"
                onClick={handleCurrentLocation}
              >
                <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                  <Navigation className="h-5 w-5 text-white" />
                </div>
                <div className="text-left flex-1">
                  <div className="font-semibold text-green-900">Use Current Location</div>
                  <div className="text-sm text-green-700">GPS-based location</div>
                </div>
              </button>
            </div>

            {showMapSelection && selectedMapLocation && (
              <div className="p-4 border-b bg-gradient-to-r from-orange-50 to-amber-50 z-10">
                <div className="space-y-3">
                  <div className="inline-flex items-center rounded-full border border-orange-200 bg-white px-3 py-1 text-xs font-semibold text-orange-700">
                    {locationPickerType === "pickup" ? "Pickup point preview" : "Dropoff point preview"}
                  </div>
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
              <div className="flex-1 overflow-y-auto">
                <div className="p-4">
                  {suggestions.length > 0 && (
                    <>
                      <h3 className="text-sm font-semibold text-gray-600 mb-3">
                        Search results ({suggestions.length})
                      </h3>
                      <div className="space-y-2">
                        {suggestions.map((location, index) => (
                          <button
                            key={index}
                            className="flex items-center gap-3 w-full p-4 rounded-xl hover:bg-gray-50 transition-all text-left border-2 border-transparent hover:border-[#f97015] hover:shadow-md"
                            onClick={() => handleLocationSelect(location.name, { lat: location.lat, lng: location.lng })}
                          >
                            <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
                              <MapPin className="h-6 w-6 text-[#f97015]" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-semibold text-gray-900 truncate">{location.name}</div>
                              <div className="text-sm text-gray-500 truncate">{location.subtitle}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                  {searchQuery && suggestions.length === 0 && !isSearching && (
                    <div className="text-center py-8 text-gray-500">
                      <MapPin className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                      <p>No results found</p>
                      <p className="text-sm">Try searching with different keywords</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="hidden md:block flex-1 relative bg-gray-200">
            <div ref={mapRef} className="w-full h-full" style={{ minHeight: '100%' }} />
            
            {showMapSelection && (
              <div className="absolute top-6 left-6 bg-white/95 backdrop-blur rounded-xl shadow-2xl p-4 max-w-sm z-[1000] border-l-4 border-[#f97015]">
                <div className="flex items-center gap-3 mb-2">
                  <Crosshair className="h-6 w-6 text-[#f97015]" />
                  <span className="font-bold text-lg">Tap on Map</span>
                </div>
                <p className="text-sm text-gray-600">
                  Click to place your {locationPickerType === "pickup" ? "pickup" : "dropoff"} point. You will confirm it from the sidebar.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-2xl mx-auto p-6">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Header */}
          <div className="p-6 border-b bg-gradient-to-r from-orange-50 via-amber-50 to-white">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-[#f97015] to-[#e8640f] rounded-2xl flex items-center justify-center shadow-lg">
                <Car className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {editMode ? "Edit Rent a Car" : "Rent a Car"}
                </h1>
                <p className="text-sm text-gray-600">
                  {editMode ? "Update your booking details" : "Book your vehicle for self-drive"}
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
                  Rent-a-Car service is temporarily unavailable. Please try another service for now.
                </p>
              </div>
            )}
          </div>

          {successMessage && (
            <div className="m-6 p-4 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-xl flex items-start gap-3">
              <CheckCircle className="h-6 w-6 text-green-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-green-800 font-medium">{successMessage}</p>
            </div>
          )}

          {errors.submit && (
            <div className="m-6 p-4 bg-gradient-to-r from-red-50 to-rose-50 border-2 border-red-300 rounded-xl flex items-start gap-3">
              <AlertCircle className="h-6 w-6 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-800 font-medium">{errors.submit}</p>
            </div>
          )}

          <div className="p-6 space-y-6">
            <BookingTemplateControls
              apiBase={BACKEND_URL}
              serviceType="rent-a-car"
              disabled={!isServiceEnabled}
              buildSnapshot={() => ({
                pickupLocation: formData.pickupLocation,
                dropoffLocation: formData.returnLocation,
                vehicleType: formData.vehicleType,
                note: formData.noteForDriver,
                suggestedLabel:
                  formData.pickupLocation && formData.returnLocation
                    ? `${formData.pickupLocation.slice(0, 28)} → ${formData.returnLocation.slice(0, 28)}`
                    : formData.pickupLocation
                      ? formData.pickupLocation.slice(0, 44)
                      : "Rent a car",
              })}
              onApply={(t) => {
                const pickup = (t.pickupLocation || "").trim()
                const ret = (t.dropoffLocation || "").trim()
                setFormData((prev) => ({
                  ...prev,
                  pickupLocation: pickup || prev.pickupLocation,
                  returnLocation: ret || prev.returnLocation,
                  vehicleType: (t.vehicleType || "").trim() || prev.vehicleType,
                  pickupCoordinates:
                    pickup && pickup === prev.pickupLocation
                      ? prev.pickupCoordinates
                      : null,
                  returnCoordinates:
                    ret && ret === prev.returnLocation ? prev.returnCoordinates : null,
                  ...(t.note !== undefined ? { noteForDriver: String(t.note ?? "").trim() } : {}),
                }))
              }}
            />

            {/* Location Inputs */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Pickup Location *</label>
                <div
                  className={`flex items-center gap-3 p-4 border-2 rounded-xl hover:border-[#f97015] transition-all cursor-pointer ${
                    errors.pickupLocation ? "border-red-300 bg-red-50" : formData.pickupLocation ? "border-green-300 bg-green-50" : "border-gray-200 bg-white"
                  }`}
                  onClick={() => openLocationPicker("pickup")}
                >
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    <MapPin className="h-5 w-5 text-gray-500" />
                  </div>
                  <div className="flex-1">
                    {formData.pickupLocation ? (
                      <div className="text-sm">
                        <div className="font-semibold text-gray-900 truncate">{formData.pickupLocation}</div>
                        <div className="text-xs text-gray-500">Tap to change</div>
                      </div>
                    ) : (
                      <div className="text-sm text-gray-500 font-medium">Select pickup location</div>
                    )}
                  </div>
                </div>
                {errors.pickupLocation && (
                  <p className="text-xs text-red-600 mt-1.5 ml-1 font-medium">{errors.pickupLocation}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Return Location</label>
                <div
                  className={`flex items-center gap-3 p-4 border-2 rounded-xl hover:border-[#f97015] transition-all cursor-pointer ${
                    formData.returnLocation ? "border-green-300 bg-green-50" : "border-gray-200 bg-white"
                  }`}
                  onClick={() => openLocationPicker("return")}
                >
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    <MapPin className="h-5 w-5 text-gray-500" />
                  </div>
                  <div className="flex-1">
                    {formData.returnLocation ? (
                      <div className="text-sm">
                        <div className="font-semibold text-gray-900 truncate">{formData.returnLocation}</div>
                        <div className="text-xs text-gray-500">Tap to change</div>
                      </div>
                    ) : (
                      <div className="text-sm text-gray-500 font-medium">Select return location (optional)</div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Date and Time */}
            <div className="space-y-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
              <h3 className="font-semibold flex items-center gap-2 text-gray-900 text-sm">
                <Calendar className="h-4 w-4 text-[#f97015]" />
                Rental Period
              </h3>
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Pickup Date & Time *</label>
                  <input
                    type="datetime-local"
                    value={formData.pickupDateTime}
                    onChange={(e) => handleInputChange("pickupDateTime", e.target.value)}
                    className={`w-full p-3 border-2 rounded-lg focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
                      errors.pickupDateTime ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
                    }`}
                  />
                  {errors.pickupDateTime && (
                    <p className="text-xs text-red-600 mt-1 font-medium">{errors.pickupDateTime}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Return Date & Time *</label>
                  <input
                    type="datetime-local"
                    value={formData.returnDateTime}
                    onChange={(e) => handleInputChange("returnDateTime", e.target.value)}
                    className={`w-full p-3 border-2 rounded-lg focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
                      errors.returnDateTime ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
                    }`}
                  />
                  {errors.returnDateTime && (
                    <p className="text-xs text-red-600 mt-1 font-medium">{errors.returnDateTime}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Vehicle Selection */}
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2 text-gray-900 text-sm">
                <Car className="h-4 w-4 text-[#f97015]" />
                Choose Your Vehicle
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
                          {/* <div className="font-bold text-[#f97015]">PKR {vehicle.hourlyRate}/hr</div> */}
                          <div className="font-bold text-[#f97015]">${vehicle.hourlyRate}/hr</div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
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
                placeholder="Any special requests..."
                value={formData.noteForDriver}
                onChange={(e) => handleInputChange("noteForDriver", e.target.value)}
                rows={3}
                className="w-full p-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent resize-none transition-all bg-white text-sm"
              />
            </div>

            {/* Estimate Display */}
            {estimatedPrice && rentalDuration && (
              <div className="p-4 bg-orange-50 rounded-xl border-2 border-orange-100">
                <div className="flex justify-between items-center">
                  <div>
                    {isLoadingEstimate ? (
                      <div className="flex items-center gap-2">
                        <SkyMoveLogoMark variant="micro" />
                        <span className="text-sm text-gray-600">Calculating...</span>
                      </div>
                    ) : (
                      <>
                        <div className="text-2xl font-bold text-[#f97015]">{estimatedPrice}</div>
                        <div className="text-xs text-gray-600 flex items-center gap-2 mt-1">
                          <Clock className="h-3 w-3" /> {rentalDuration}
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

            {/* Submit Button */}
            <Button
              onClick={handleSubmit}
              className="w-full bg-[#f97015] hover:bg-[#e8640f] text-white font-bold py-3.5 rounded-xl transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={
                !isServiceEnabled ||
                !formData.pickupLocation ||
                !formData.pickupCoordinates ||
                !formData.pickupDateTime ||
                !formData.returnDateTime ||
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

            <div className="text-center">
              <div className="flex items-center justify-center gap-2 text-[10px] text-gray-400 uppercase tracking-wider">
                <Shield className="h-3 w-3" />
                <span>Secure • Reliable • 24/7</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Location Picker Modal */}
      <LocationPicker />
    </div>
  )
}

export default RentACarForm




// "use client"

// import { useState, useRef, useEffect } from "react"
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
//   CheckCircle,
//   Loader2,
//   Navigation,
//   Clock,
//   AlertCircle,
// } from "lucide-react"
// import { Button } from "@/components/ui/button"
// import axios, { AxiosError } from "axios"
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

// interface FormData {
//   pickupDateTime: string
//   returnDateTime: string
//   pickupLocation: string
//   returnLocation: string
//   pickupCoordinates: Coordinates | null
//   returnCoordinates: Coordinates | null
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
//   hourlyRate: number
//   icon: string
// }

// const RentACarForm = () => {
//   const [formData, setFormData] = useState<FormData>({
//     pickupDateTime: "",
//     returnDateTime: "",
//     pickupLocation: "",
//     returnLocation: "",
//     pickupCoordinates: null,
//     returnCoordinates: null,
//     vehicleType: "",
//     noteForDriver: "",
//     paymentMethod: "Cash",
//   })

//   const [showLocationPicker, setShowLocationPicker] = useState(false)
//   const [locationPickerType, setLocationPickerType] = useState<"pickup" | "return">("pickup")
//   const [estimatedPrice, setEstimatedPrice] = useState<string | null>(null)
//   const [rentalDuration, setRentalDuration] = useState<string | null>(null)
//   const [isLoadingEstimate, setIsLoadingEstimate] = useState(false)
//   const [isSubmitting, setIsSubmitting] = useState(false)
//   const [errors, setErrors] = useState<FormErrors>({})
//   const [successMessage, setSuccessMessage] = useState("")
//   const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([])
//   const [isLoadingVehicles, setIsLoadingVehicles] = useState(true)
//   const [userLocation, setUserLocation] = useState<Coordinates | null>(null)
//   const [locationPermissionGranted, setLocationPermissionGranted] = useState<boolean | null>(null)

//   const paymentMethods = [
//     { value: "Cash", label: "Cash", icon: "💵" },
//     { value: "Card", label: "Card", icon: "💳" },
//     { value: "Online", label: "Online", icon: "📱" },
//   ]

//   const getAuthToken = () => {
//     if (typeof window === 'undefined') return null;
//     return localStorage.getItem('token') || localStorage.getItem('authToken') || null;
//   }

//   useEffect(() => {
//     const fetchVehicleTypes = async () => {
//       try {
//         setIsLoadingVehicles(true)
//         const response = await axios.get(`${BACKEND_URL}/api/rentACar/fare-config`, {
//           validateStatus: (status) => status < 500
//         })
        
//         console.log("✅ Rent-a-Car vehicle types response:", response.data);
        
//         if (response.data) {
//           const baseRate = response.data.baseRatePerHour || 500
//           const multipliers = response.data.vehicleMultipliers
          
//           const vehicles: VehicleType[] = Object.entries(multipliers).map(([key, mult]: [string, any]) => {
//             const multiplier = typeof mult === 'number' ? mult : 1
//             const hourlyRate = Math.round(baseRate * multiplier)
            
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
//               hourlyRate,
//               icon: iconMap[key] || '🚗',
//             }
//           })
          
//           setVehicleTypes(vehicles)
          
//           if (vehicles.length > 0 && !formData.vehicleType) {
//             handleInputChange("vehicleType", vehicles[0].value)
//           }
//         }
//       } catch (err) {
//         console.warn("⚠️ Using fallback vehicle types")
//         const fallbackVehicles: VehicleType[] = [
//           { value: "Standard", label: "Standard", subtitle: "Budget-friendly", hourlyRate: 500, icon: "🚗" },
//           { value: "Executive", label: "Executive", subtitle: "More comfort", hourlyRate: 750, icon: "🚙" },
//           { value: "Minibus", label: "Minibus", subtitle: "6+ passengers", hourlyRate: 1000, icon: "🚐" },
//           { value: "Luxury", label: "Luxury", subtitle: "Premium", hourlyRate: 1500, icon: "🚘" },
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

//   const openLocationPicker = (type: "pickup" | "return") => {
//     setLocationPickerType(type)
//     setShowLocationPicker(true)
//   }

//   const handleLocationSelect = (location: string, coordinates: Coordinates) => {
//     if (locationPickerType === "pickup") {
//       handleInputChange("pickupLocation", location)
//       handleInputChange("pickupCoordinates", coordinates)
//     } else {
//       handleInputChange("returnLocation", location)
//       handleInputChange("returnCoordinates", coordinates)
//     }
//     setShowLocationPicker(false)
//   }

//   useEffect(() => {
//     const calculateEstimate = async () => {
//       if (!formData.pickupDateTime || !formData.returnDateTime || !formData.vehicleType) {
//         setEstimatedPrice(null)
//         setRentalDuration(null)
//         return
//       }

//       setIsLoadingEstimate(true)
//       try {
//         const token = getAuthToken();
//         const headers: any = {};
//         if (token) {
//           headers.Authorization = `Bearer ${token}`;
//         }

//         const response = await axios.post(
//           `${BACKEND_URL}/api/rentACar/estimate-fare`,
//           {
//             vehicleType: formData.vehicleType,
//             pickupDateTime: formData.pickupDateTime,
//             returnDateTime: formData.returnDateTime,
//           },
//           { headers }
//         )

//         if (response.data) {
//           const { estimatedFare, durationHours } = response.data
          
//           setEstimatedPrice(`PKR ${estimatedFare.toLocaleString()}`)
//           setRentalDuration(`${durationHours} hours`)
//         }
//       } catch (err) {
//         console.error("❌ Error calculating estimate:", err)
//         setEstimatedPrice("Unable to calculate")
//         setRentalDuration("N/A")
//       } finally {
//         setIsLoadingEstimate(false)
//       }
//     }

//     calculateEstimate()
//   }, [formData.pickupDateTime, formData.returnDateTime, formData.vehicleType])

//   const validateForm = (): boolean => {
//     const newErrors: FormErrors = {}

//     if (!formData.pickupLocation) newErrors.pickupLocation = "Pickup location is required"
//     if (!formData.pickupCoordinates) newErrors.pickupCoordinates = "Pickup coordinates are required"
//     if (!formData.pickupDateTime) newErrors.pickupDateTime = "Pickup date and time is required"
//     if (!formData.returnDateTime) newErrors.returnDateTime = "Return date and time is required"
//     if (!formData.vehicleType) newErrors.vehicleType = "Please select a vehicle type"

//     if (formData.pickupDateTime && formData.returnDateTime) {
//       const pickupDT = new Date(formData.pickupDateTime)
//       const returnDT = new Date(formData.returnDateTime)
      
//       if (pickupDT < new Date()) {
//         newErrors.pickupDateTime = "Pickup time must be in the future"
//       }
//       if (returnDT <= pickupDT) {
//         newErrors.returnDateTime = "Return time must be after pickup time"
//       }
//     }

//     setErrors(newErrors)
//     return Object.keys(newErrors).length === 0
//   }

//   const handleSubmit = async () => {
//     if (!validateForm()) return

//     setIsSubmitting(true)
//     setSuccessMessage("")

//     const token = getAuthToken();
//     const headers: any = {};
//     if (token) {
//       headers.Authorization = `Bearer ${token}`;
//     }

//     const payload = {
//       vehicleType: formData.vehicleType,
//       pickupLocation: formData.pickupLocation,
//       returnLocation: formData.returnLocation || formData.pickupLocation, // Default to pickup location
//       pickupCoords: formData.pickupCoordinates,
//       returnCoords: formData.returnCoordinates || formData.pickupCoordinates, // Default to pickup coordinates
//       pickupDateTime: formData.pickupDateTime,
//       returnDateTime: formData.returnDateTime,
//       paymentMethod: formData.paymentMethod,
//       note: formData.noteForDriver.trim(),
//     }

//     try {
//       const res = await axios.post(`${BACKEND_URL}/api/rentACar/book`, payload, { headers })
//       if (res?.data) {
//         setSuccessMessage("Booking created successfully! You will receive a confirmation SMS shortly.")
//         setFormData({
//           pickupDateTime: "",
//           returnDateTime: "",
//           pickupLocation: "",
//           returnLocation: "",
//           pickupCoordinates: null,
//           returnCoordinates: null,
//           vehicleType: vehicleTypes[0]?.value || "Standard",
//           noteForDriver: "",
//           paymentMethod: "Cash",
//         })
//         setEstimatedPrice(null)
//         setRentalDuration(null)
//       }
//     } catch (err) {
//       console.error("Booking failed:", err)
//       const axiosError = err as AxiosError<{ error?: string }>
//       setErrors({
//         submit: axiosError.response?.data?.error || "Failed to create booking. Please try again.",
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
//     const mapInstanceRef = useRef<L.Map | null>(null)
//     const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)
//     const markerRef = useRef<L.Marker | null>(null)
//     const markersGroupRef = useRef<L.LayerGroup | null>(null)

//     useEffect(() => {
//       if (!mapRef.current || mapInstanceRef.current || !showLocationPicker) return

//       try {
//         const mapCenter: [number, number] = userLocation 
//           ? [userLocation.lat, userLocation.lng]
//           : [31.5497, 74.3436] // Lahore center

//         const map = L.map(mapRef.current).setView(mapCenter, userLocation ? 12 : 6)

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

//         map.on('click', async (e: L.LeafletMouseEvent) => {
//           if (!showMapSelection) return
          
//           const { lat, lng } = e.latlng
//           setSelectedMapLocation({ lat, lng })
          
//           if (markerRef.current) {
//             markerRef.current.setLatLng([lat, lng])
//           } else {
//             const clickIcon = L.divIcon({
//               html: '<div style="background-color: #f97015; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 3px 8px rgba(249, 112, 21, 0.5);"></div>',
//               className: 'selected-location-marker',
//               iconSize: [30, 30],
//               iconAnchor: [15, 15]
//             })
//             markerRef.current = L.marker([lat, lng], { icon: clickIcon }).addTo(map)
//           }
//         })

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
//     }, [showLocationPicker, showMapSelection, userLocation])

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

//       if (searchQuery) {
//         searchTimeoutRef.current = setTimeout(() => {
//           searchLocations(searchQuery)
//         }, 400)
//       }

//       return () => {
//         if (searchTimeoutRef.current) {
//           clearTimeout(searchTimeoutRef.current)
//         }
//       }
//     }, [searchQuery])

//     const handleCurrentLocation = async () => {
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

//     if (!showLocationPicker) return null

//     return (
//       <div className="fixed inset-0 bg-white z-50 flex flex-col">
//         <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-orange-50 to-white shadow-md">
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
//               <MapPin className="h-5 w-5 text-[#f97015]" />
//               {locationPickerType === "pickup" ? "Pickup Location" : "Return Location"}
//             </h2>
//           </div>
//         </div>

//         <div className="flex-1 flex overflow-hidden">
//           <div className="w-full md:w-2/5 flex flex-col bg-white overflow-hidden">
//             <div className="p-4 border-b space-y-3 bg-gray-50">
//               <div className="relative">
//                 <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
//                 <input
//                   type="text"
//                   placeholder="Search location in Pakistan..."
//                   value={searchQuery}
//                   onChange={(e) => setSearchQuery(e.target.value)}
//                   className="w-full pl-11 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent text-base outline-none"
//                   autoFocus
//                 />
//                 {isSearching && (
//                   <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 animate-spin" />
//                 )}
//               </div>
              
//               <button
//                 className="flex items-center gap-3 w-full p-3 rounded-xl hover:bg-gray-100 transition-all bg-white border-2 border-gray-200 shadow-sm"
//                 onClick={() => setShowMapSelection(true)}
//               >
//                 <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
//                   <Crosshair className="h-5 w-5 text-white" />
//                 </div>
//                 <div className="text-left flex-1">
//                   <div className="font-semibold text-blue-900">Choose on Map</div>
//                   <div className="text-sm text-blue-700">Select your exact location</div>
//                 </div>
//               </button>
//             </div>

//             <div className="p-4 border-b">
//               <button
//                 className="flex items-center gap-3 w-full p-3 rounded-xl hover:bg-gray-50 transition-all bg-white border-2 border-gray-200 shadow-sm"
//                 onClick={handleCurrentLocation}
//               >
//                 <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
//                   <Navigation className="h-5 w-5 text-white" />
//                 </div>
//                 <div className="text-left flex-1">
//                   <div className="font-semibold text-green-900">Use Current Location</div>
//                   <div className="text-sm text-green-700">GPS-based location</div>
//                 </div>
//               </button>
//             </div>

//             {showMapSelection && selectedMapLocation && (
//               <div className="p-4 border-b bg-gradient-to-r from-orange-50 to-amber-50 z-10">
//                 <div className="space-y-3">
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
//               </div>
//             )}

//             {!showMapSelection && (
//               <div className="flex-1 overflow-y-auto">
//                 <div className="p-4">
//                   {suggestions.length > 0 && (
//                     <>
//                       <h3 className="text-sm font-semibold text-gray-600 mb-3">
//                         Search results ({suggestions.length})
//                       </h3>
//                       <div className="space-y-2">
//                         {suggestions.map((location, index) => (
//                           <button
//                             key={index}
//                             className="flex items-center gap-3 w-full p-4 rounded-xl hover:bg-gray-50 transition-all text-left border-2 border-transparent hover:border-[#f97015] hover:shadow-md"
//                             onClick={() => handleLocationSelect(location.name, { lat: location.lat, lng: location.lng })}
//                           >
//                             <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
//                               <MapPin className="h-6 w-6 text-[#f97015]" />
//                             </div>
//                             <div className="flex-1 min-w-0">
//                               <div className="font-semibold text-gray-900 truncate">{location.name}</div>
//                               <div className="text-sm text-gray-500 truncate">{location.subtitle}</div>
//                             </div>
//                           </button>
//                         ))}
//                       </div>
//                     </>
//                   )}
//                   {searchQuery && suggestions.length === 0 && !isSearching && (
//                     <div className="text-center py-8 text-gray-500">
//                       <MapPin className="h-12 w-12 mx-auto mb-2 text-gray-300" />
//                       <p>No results found</p>
//                       <p className="text-sm">Try searching with different keywords</p>
//                     </div>
//                   )}
//                 </div>
//               </div>
//             )}
//           </div>

//           <div className="hidden md:block flex-1 relative bg-gray-200">
//             <div ref={mapRef} className="w-full h-full" style={{ minHeight: '100%' }} />
            
//             {showMapSelection && (
//               <div className="absolute top-6 left-6 bg-white/95 backdrop-blur rounded-xl shadow-2xl p-4 max-w-sm z-[1000] border-l-4 border-[#f97015]">
//                 <div className="flex items-center gap-3 mb-2">
//                   <Crosshair className="h-6 w-6 text-[#f97015]" />
//                   <span className="font-bold text-lg">Tap on Map</span>
//                 </div>
//                 <p className="text-sm text-gray-600">Click anywhere on the map to select your location.</p>
//               </div>
//             )}
//           </div>
//         </div>
//       </div>
//     )
//   }

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
//       <div className="max-w-2xl mx-auto p-6">
//         <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
//           {/* Header */}
//           <div className="p-6 border-b bg-gradient-to-r from-orange-50 via-amber-50 to-white">
//             <div className="flex items-center gap-3 mb-4">
//               <div className="w-12 h-12 bg-gradient-to-br from-[#f97015] to-[#e8640f] rounded-2xl flex items-center justify-center shadow-lg">
//                 <Car className="h-6 w-6 text-white" />
//               </div>
//               <div>
//                 <h1 className="text-2xl font-bold text-gray-900">Rent a Car</h1>
//                 <p className="text-sm text-gray-600">Book your vehicle for self-drive</p>
//               </div>
//             </div>
//           </div>

//           {successMessage && (
//             <div className="m-6 p-4 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-xl flex items-start gap-3">
//               <CheckCircle className="h-6 w-6 text-green-600 flex-shrink-0 mt-0.5" />
//               <p className="text-sm text-green-800 font-medium">{successMessage}</p>
//             </div>
//           )}

//           {errors.submit && (
//             <div className="m-6 p-4 bg-gradient-to-r from-red-50 to-rose-50 border-2 border-red-300 rounded-xl flex items-start gap-3">
//               <AlertCircle className="h-6 w-6 text-red-600 flex-shrink-0 mt-0.5" />
//               <p className="text-sm text-red-800 font-medium">{errors.submit}</p>
//             </div>
//           )}

//           <div className="p-6 space-y-6">
//             {/* Location Inputs */}
//             <div className="space-y-4">
//               <div>
//                 <label className="block text-sm font-semibold text-gray-700 mb-2">Pickup Location *</label>
//                 <div
//                   className={`flex items-center gap-3 p-4 border-2 rounded-xl hover:border-[#f97015] transition-all cursor-pointer ${
//                     errors.pickupLocation ? "border-red-300 bg-red-50" : formData.pickupLocation ? "border-green-300 bg-green-50" : "border-gray-200 bg-white"
//                   }`}
//                   onClick={() => openLocationPicker("pickup")}
//                 >
//                   <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
//                     <MapPin className="h-5 w-5 text-gray-500" />
//                   </div>
//                   <div className="flex-1">
//                     {formData.pickupLocation ? (
//                       <div className="text-sm">
//                         <div className="font-semibold text-gray-900 truncate">{formData.pickupLocation}</div>
//                         <div className="text-xs text-gray-500">Tap to change</div>
//                       </div>
//                     ) : (
//                       <div className="text-sm text-gray-500 font-medium">Select pickup location</div>
//                     )}
//                   </div>
//                 </div>
//                 {errors.pickupLocation && (
//                   <p className="text-xs text-red-600 mt-1.5 ml-1 font-medium">{errors.pickupLocation}</p>
//                 )}
//               </div>

//               <div>
//                 <label className="block text-sm font-semibold text-gray-700 mb-2">Return Location</label>
//                 <div
//                   className={`flex items-center gap-3 p-4 border-2 rounded-xl hover:border-[#f97015] transition-all cursor-pointer ${
//                     formData.returnLocation ? "border-green-300 bg-green-50" : "border-gray-200 bg-white"
//                   }`}
//                   onClick={() => openLocationPicker("return")}
//                 >
//                   <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
//                     <MapPin className="h-5 w-5 text-gray-500" />
//                   </div>
//                   <div className="flex-1">
//                     {formData.returnLocation ? (
//                       <div className="text-sm">
//                         <div className="font-semibold text-gray-900 truncate">{formData.returnLocation}</div>
//                         <div className="text-xs text-gray-500">Tap to change</div>
//                       </div>
//                     ) : (
//                       <div className="text-sm text-gray-500 font-medium">Select return location (optional)</div>
//                     )}
//                   </div>
//                 </div>
//               </div>
//             </div>

//             {/* Date and Time */}
//             <div className="space-y-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
//               <h3 className="font-semibold flex items-center gap-2 text-gray-900 text-sm">
//                 <Calendar className="h-4 w-4 text-[#f97015]" />
//                 Rental Period
//               </h3>
//               <div className="grid grid-cols-1 gap-4">
//                 <div>
//                   <label className="block text-xs font-semibold text-gray-600 mb-1.5">Pickup Date & Time *</label>
//                   <input
//                     type="datetime-local"
//                     value={formData.pickupDateTime}
//                     onChange={(e) => handleInputChange("pickupDateTime", e.target.value)}
//                     className={`w-full p-3 border-2 rounded-lg focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
//                       errors.pickupDateTime ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
//                     }`}
//                   />
//                   {errors.pickupDateTime && (
//                     <p className="text-xs text-red-600 mt-1 font-medium">{errors.pickupDateTime}</p>
//                   )}
//                 </div>
//                 <div>
//                   <label className="block text-xs font-semibold text-gray-600 mb-1.5">Return Date & Time *</label>
//                   <input
//                     type="datetime-local"
//                     value={formData.returnDateTime}
//                     onChange={(e) => handleInputChange("returnDateTime", e.target.value)}
//                     className={`w-full p-3 border-2 rounded-lg focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
//                       errors.returnDateTime ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
//                     }`}
//                   />
//                   {errors.returnDateTime && (
//                     <p className="text-xs text-red-600 mt-1 font-medium">{errors.returnDateTime}</p>
//                   )}
//                 </div>
//               </div>
//             </div>

//             {/* Vehicle Selection */}
//             <div className="space-y-3">
//               <h3 className="font-semibold flex items-center gap-2 text-gray-900 text-sm">
//                 <Car className="h-4 w-4 text-[#f97015]" />
//                 Choose Your Vehicle
//               </h3>
//               {isLoadingVehicles ? (
//                 <div className="flex items-center justify-center py-8">
//                   <Loader2 className="h-6 w-6 animate-spin text-[#f97015]" />
//                 </div>
//               ) : (
//                 <div className="space-y-2">
//                   {vehicleTypes.map((vehicle) => (
//                     <button
//                       key={vehicle.value}
//                       className={`w-full p-3 border-2 rounded-xl text-left transition-all ${
//                         formData.vehicleType === vehicle.value
//                           ? "border-[#f97015] bg-orange-50 shadow-sm"
//                           : "border-gray-200 hover:border-gray-300 bg-white"
//                       }`}
//                       onClick={() => handleInputChange("vehicleType", vehicle.value)}
//                     >
//                       <div className="flex items-center justify-between">
//                         <div className="flex items-center gap-3">
//                           <span className="text-3xl">{vehicle.icon}</span>
//                           <div>
//                             <div className="font-bold text-sm">{vehicle.label}</div>
//                             <div className="text-xs text-gray-600">{vehicle.subtitle}</div>
//                           </div>
//                         </div>
//                         <div className="text-right">
//                           <div className="font-bold text-[#f97015]">PKR {vehicle.hourlyRate}/hr</div>
//                         </div>
//                       </div>
//                     </button>
//                   ))}
//                 </div>
//               )}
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
//                 placeholder="Any special requests..."
//                 value={formData.noteForDriver}
//                 onChange={(e) => handleInputChange("noteForDriver", e.target.value)}
//                 rows={3}
//                 className="w-full p-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent resize-none transition-all bg-white text-sm"
//               />
//             </div>

//             {/* Estimate Display */}
//             {estimatedPrice && rentalDuration && (
//               <div className="p-4 bg-orange-50 rounded-xl border-2 border-orange-100">
//                 <div className="flex justify-between items-center">
//                   <div>
//                     {isLoadingEstimate ? (
//                       <div className="flex items-center gap-2">
//                         <Loader2 className="h-4 w-4 animate-spin text-[#f97015]" />
//                         <span className="text-sm text-gray-600">Calculating...</span>
//                       </div>
//                     ) : (
//                       <>
//                         <div className="text-2xl font-bold text-[#f97015]">{estimatedPrice}</div>
//                         <div className="text-xs text-gray-600 flex items-center gap-2 mt-1">
//                           <Clock className="h-3 w-3" /> {rentalDuration}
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

//             {/* Submit Button */}
//             <Button
//               onClick={handleSubmit}
//               className="w-full bg-[#f97015] hover:bg-[#e8640f] text-white font-bold py-3.5 rounded-xl transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
//               disabled={
//                 !formData.pickupLocation ||
//                 !formData.pickupCoordinates ||
//                 !formData.pickupDateTime ||
//                 !formData.returnDateTime ||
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
//                   Confirm Booking
//                 </span>
//               )}
//             </Button>

//             <div className="text-center">
//               <div className="flex items-center justify-center gap-2 text-[10px] text-gray-400 uppercase tracking-wider">
//                 <Shield className="h-3 w-3" />
//                 <span>Secure • Reliable • 24/7</span>
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* Location Picker Modal */}
//       <LocationPicker />
//     </div>
//   )
// }

// export default RentACarForm