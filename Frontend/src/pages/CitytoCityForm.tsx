// "use client"

// import { useState, useEffect } from "react"
// import {
//   MapPin,
//   Calendar,
//   User,
//   Car,
//   MessageSquare,
//   CreditCard,
//   Star,
//   Shield,
//   CheckCircle,
//   Loader2,
//   AlertCircle,
//   Users,
// } from "lucide-react"
// import { Button } from "@/components/ui/button"
// import axios, { AxiosError } from "axios"

// const BACKEND_URL = "http://localhost:5000"

// interface FormData {
//   originCity: string
//   destinationCity: string
//   departureDateTime: string
//   returnDateTime: string
//   passengers: number
//   vehicleType: string
//   note: string
//   paymentMethod: string
// }

// interface FormErrors {
//   [key: string]: string | undefined
// }

// interface VehicleType {
//   value: string
//   label: string
//   subtitle: string
//   pricePerKm: number
//   icon: string
// }

// interface City {
//   name: string
//   coordinates: { lat: number; lng: number }
// }

// const CityToCityForm = () => {
//   const [formData, setFormData] = useState<FormData>({
//     originCity: "",
//     destinationCity: "",
//     departureDateTime: "",
//     returnDateTime: "",
//     passengers: 1,
//     vehicleType: "",
//     note: "",
//     paymentMethod: "Cash",
//   })

//   const [estimatedPrice, setEstimatedPrice] = useState<string | null>(null)
//   const [estimatedDistance, setEstimatedDistance] = useState<string | null>(null)
//   const [isLoadingEstimate, setIsLoadingEstimate] = useState(false)
//   const [isSubmitting, setIsSubmitting] = useState(false)
//   const [errors, setErrors] = useState<FormErrors>({})
//   const [successMessage, setSuccessMessage] = useState("")
//   const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([])
//   const [isLoadingVehicles, setIsLoadingVehicles] = useState(true)

//   const paymentMethods = [
//     { value: "Cash", label: "Cash", icon: "💵" },
//     { value: "Card", label: "Card", icon: "💳" },
//     { value: "Online", label: "Online", icon: "📱" },
//   ]

//   // Major cities in Pakistan with approximate coordinates
//   const pakistanCities: City[] = [
//     { name: "Islamabad", coordinates: { lat: 33.6844, lng: 73.0479 } },
//     { name: "Lahore", coordinates: { lat: 31.5204, lng: 74.3587 } },
//     { name: "Karachi", coordinates: { lat: 24.8607, lng: 67.0011 } },
//     { name: "Faisalabad", coordinates: { lat: 31.4504, lng: 73.1350 } },
//     { name: "Rawalpindi", coordinates: { lat: 33.5651, lng: 73.0169 } },
//     { name: "Multan", coordinates: { lat: 30.1575, lng: 71.5249 } },
//     { name: "Peshawar", coordinates: { lat: 34.0151, lng: 71.5249 } },
//     { name: "Quetta", coordinates: { lat: 30.1798, lng: 66.9750 } },
//     { name: "Sialkot", coordinates: { lat: 32.4945, lng: 74.5229 } },
//     { name: "Gujranwala", coordinates: { lat: 32.1877, lng: 74.1945 } },
//   ]

//   const getAuthToken = () => {
//     if (typeof window === 'undefined') return null;
//     return localStorage.getItem('token') || localStorage.getItem('authToken') || null;
//   }

//   useEffect(() => {
//     const fetchVehicleTypes = async () => {
//       try {
//         setIsLoadingVehicles(true)
//         const response = await axios.get(`${BACKEND_URL}/api/fare`, {
//           validateStatus: (status) => status < 500
//         })
        
//         console.log("✅ Vehicle types response:", response.data);
        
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
//           { value: "Standard", label: "Standard", subtitle: "Budget-friendly", pricePerKm: 50, icon: "🚗" },
//           { value: "Executive", label: "Executive", subtitle: "More comfort", pricePerKm: 80, icon: "🚙" },
//           { value: "Minibus", label: "Minibus", subtitle: "6+ passengers", pricePerKm: 100, icon: "🚐" },
//           { value: "Luxury", label: "Luxury", subtitle: "Premium", pricePerKm: 125, icon: "🚘" },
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

//   const handleInputChange = (field: keyof FormData, value: any) => {
//     setFormData((prev) => ({ ...prev, [field]: value }))
//     if (errors[field]) {
//       setErrors((prev) => ({ ...prev, [field]: undefined }))
//     }
//   }

//   useEffect(() => {
//     const calculateEstimate = async () => {
//       if (!formData.originCity || !formData.destinationCity || !formData.vehicleType) {
//         setEstimatedPrice(null)
//         setEstimatedDistance(null)
//         return
//       }

//       setIsLoadingEstimate(true)
//       try {
//         const token = getAuthToken();
//         const headers: any = {};
//         if (token) {
//           headers.Authorization = `Bearer ${token}`;
//         }

//         const originCityData = pakistanCities.find(c => c.name === formData.originCity)
//         const destinationCityData = pakistanCities.find(c => c.name === formData.destinationCity)

//         const response = await axios.post(
//           `${BACKEND_URL}/api/citytocity/estimate`,
//           {
//             originCity: formData.originCity,
//             destinationCity: formData.destinationCity,
//             originCoords: originCityData?.coordinates,
//             destinationCoords: destinationCityData?.coordinates,
//             vehicleType: formData.vehicleType,
//             passengers: formData.passengers,
//           },
//           { headers }
//         )

//         if (response.data) {
//           const { estimatedFare, distanceKm } = response.data
          
//           setEstimatedPrice(`PKR ${estimatedFare.toLocaleString()}`)
//           setEstimatedDistance(`${distanceKm.toFixed(0)} km`)
//         }
//       } catch (err) {
//         console.error("❌ Error calculating estimate:", err)
//         setEstimatedPrice("Unable to calculate")
//         setEstimatedDistance("N/A")
//       } finally {
//         setIsLoadingEstimate(false)
//       }
//     }

//     calculateEstimate()
//   }, [formData.originCity, formData.destinationCity, formData.vehicleType, formData.passengers])

//   const validateForm = (): boolean => {
//     const newErrors: FormErrors = {}

//     if (!formData.originCity) newErrors.originCity = "Origin city is required"
//     if (!formData.destinationCity) newErrors.destinationCity = "Destination city is required"
//     if (formData.originCity === formData.destinationCity) {
//       newErrors.destinationCity = "Origin and destination must be different"
//     }
//     if (!formData.departureDateTime) newErrors.departureDateTime = "Departure date and time is required"
//     if (!formData.passengers || formData.passengers < 1) newErrors.passengers = "At least 1 passenger required"

//     if (formData.departureDateTime) {
//       const departureDT = new Date(formData.departureDateTime)
//       if (departureDT < new Date()) {
//         newErrors.departureDateTime = "Departure time must be in the future"
//       }
//     }

//     if (formData.returnDateTime) {
//       const returnDT = new Date(formData.returnDateTime)
//       const departureDT = new Date(formData.departureDateTime)
//       if (returnDT <= departureDT) {
//         newErrors.returnDateTime = "Return time must be after departure time"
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

//     const originCityData = pakistanCities.find(c => c.name === formData.originCity)
//     const destinationCityData = pakistanCities.find(c => c.name === formData.destinationCity)

//     const payload = {
//       originCity: formData.originCity,
//       destinationCity: formData.destinationCity,
//       originCoords: originCityData?.coordinates,
//       destinationCoords: destinationCityData?.coordinates,
//       departureDateTime: formData.departureDateTime,
//       returnDateTime: formData.returnDateTime || null,
//       passengers: formData.passengers,
//       vehicleType: formData.vehicleType,
//       paymentMethod: formData.paymentMethod,
//       note: formData.note.trim(),
//     }

//     try {
//       const res = await axios.post(`${BACKEND_URL}/api/citytocity`, payload, { headers })
//       if (res?.data) {
//         setSuccessMessage("Booking created successfully! You will receive a confirmation SMS shortly.")
//         setFormData({
//           originCity: "",
//           destinationCity: "",
//           departureDateTime: "",
//           returnDateTime: "",
//           passengers: 1,
//           vehicleType: vehicleTypes[0]?.value || "Standard",
//           note: "",
//           paymentMethod: "Cash",
//         })
//         setEstimatedPrice(null)
//         setEstimatedDistance(null)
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

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
//       <div className="max-w-2xl mx-auto p-6">
//         <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
//           {/* Header */}
//           <div className="p-6 border-b bg-gradient-to-r from-orange-50 via-amber-50 to-white">
//             <div className="flex items-center gap-3 mb-4">
//               <div className="w-12 h-12 bg-gradient-to-br from-[#f97015] to-[#e8640f] rounded-2xl flex items-center justify-center shadow-lg">
//                 <MapPin className="h-6 w-6 text-white" />
//               </div>
//               <div>
//                 <h1 className="text-2xl font-bold text-gray-900">City-to-City Travel</h1>
//                 <p className="text-sm text-gray-600">Book intercity transportation</p>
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
//             {/* City Selection */}
//             <div className="space-y-4">
//               <div>
//                 <label className="block text-sm font-semibold text-gray-700 mb-2">Origin City *</label>
//                 <select
//                   value={formData.originCity}
//                   onChange={(e) => handleInputChange("originCity", e.target.value)}
//                   className={`w-full p-3 border-2 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
//                     errors.originCity ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
//                   }`}
//                 >
//                   <option value="">Select origin city</option>
//                   {pakistanCities.map((city) => (
//                     <option key={city.name} value={city.name}>
//                       {city.name}
//                     </option>
//                   ))}
//                 </select>
//                 {errors.originCity && (
//                   <p className="text-xs text-red-600 mt-1.5 ml-1 font-medium">{errors.originCity}</p>
//                 )}
//               </div>

//               <div>
//                 <label className="block text-sm font-semibold text-gray-700 mb-2">Destination City *</label>
//                 <select
//                   value={formData.destinationCity}
//                   onChange={(e) => handleInputChange("destinationCity", e.target.value)}
//                   className={`w-full p-3 border-2 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
//                     errors.destinationCity ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
//                   }`}
//                 >
//                   <option value="">Select destination city</option>
//                   {pakistanCities.map((city) => (
//                     <option key={city.name} value={city.name}>
//                       {city.name}
//                     </option>
//                   ))}
//                 </select>
//                 {errors.destinationCity && (
//                   <p className="text-xs text-red-600 mt-1.5 ml-1 font-medium">{errors.destinationCity}</p>
//                 )}
//               </div>
//             </div>

//             {/* Date and Time */}
//             <div className="space-y-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
//               <h3 className="font-semibold flex items-center gap-2 text-gray-900 text-sm">
//                 <Calendar className="h-4 w-4 text-[#f97015]" />
//                 Journey Details
//               </h3>
//               <div className="grid grid-cols-1 gap-4">
//                 <div>
//                   <label className="block text-xs font-semibold text-gray-600 mb-1.5">Departure Date & Time *</label>
//                   <input
//                     type="datetime-local"
//                     value={formData.departureDateTime}
//                     onChange={(e) => handleInputChange("departureDateTime", e.target.value)}
//                     className={`w-full p-3 border-2 rounded-lg focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
//                       errors.departureDateTime ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
//                     }`}
//                   />
//                   {errors.departureDateTime && (
//                     <p className="text-xs text-red-600 mt-1 font-medium">{errors.departureDateTime}</p>
//                   )}
//                 </div>
//                 <div>
//                   <label className="block text-xs font-semibold text-gray-600 mb-1.5">Return Date & Time (Optional)</label>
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

//             {/* Passengers */}
//             <div>
//               <label className="block text-sm font-semibold text-gray-700 mb-2">
//                 <Users className="h-4 w-4 inline mr-1 text-[#f97015]" />
//                 Number of Passengers *
//               </label>
//               <input
//                 type="number"
//                 min="1"
//                 max="20"
//                 value={formData.passengers}
//                 onChange={(e) => handleInputChange("passengers", parseInt(e.target.value) || 1)}
//                 className={`w-full p-3 border-2 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
//                   errors.passengers ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
//                 }`}
//               />
//               {errors.passengers && (
//                 <p className="text-xs text-red-600 mt-1.5 ml-1 font-medium">{errors.passengers}</p>
//               )}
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
//                           <div className="font-bold text-[#f97015]">PKR {vehicle.pricePerKm}/km</div>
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
//                 value={formData.note}
//                 onChange={(e) => handleInputChange("note", e.target.value)}
//                 rows={3}
//                 className="w-full p-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent resize-none transition-all bg-white text-sm"
//               />
//             </div>

//             {/* Estimate Display */}
//             {estimatedPrice && estimatedDistance && (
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
//                           <MapPin className="h-3 w-3" /> {estimatedDistance}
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
//                 !formData.originCity ||
//                 !formData.destinationCity ||
//                 !formData.departureDateTime ||
//                 !formData.passengers ||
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
//     </div>
//   )
// }

// export default CityToCityForm





"use client"

import { useState, useEffect } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import {
  MapPin,
  Calendar,
  User,
  Car,
  MessageSquare,
  CreditCard,
  Star,
  Shield,
  CheckCircle,
  AlertCircle,
  Users,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import axios, { AxiosError } from "axios"
import { toast } from "@/components/ui/use-toast"
import { BookingTemplateControls } from "@/components/BookingTemplateControls"
import { SkyMoveLogoLoader, SkyMoveLogoMark } from "@/components/SkyMoveLogoLoader"
import { defaultServiceAvailability, fetchServiceAvailability } from "@/lib/serviceAvailability"
import { isVehicleTypeEnabledForBooking } from "@/lib/vehicleTypeAvailability"

const BACKEND_URL = "http://localhost:5000"

interface FormData {
  originCity: string
  destinationCity: string
  departureDateTime: string
  returnDateTime: string
  passengers: number
  vehicleType: string
  note: string
  paymentMethod: string
  originCoords: { lat: number; lng: number } | null
  destinationCoords: { lat: number; lng: number } | null
}

interface FormErrors {
  [key: string]: string | undefined
}

interface VehicleType {
  value: string
  label: string
  subtitle: string
  pricePerKm: number
  icon: string
}

interface City {
  name: string
  coordinates: { lat: number; lng: number }
}

interface IntercityRouteConfig {
  origin: string
  destination: string
  active: boolean
}

const getTimezoneOffset = () => {
  const offset = -new Date().getTimezoneOffset(); // in minutes
  const hours = Math.floor(Math.abs(offset) / 60);
  const minutes = Math.abs(offset) % 60;
  const sign = offset >= 0 ? '+' : '-';
  return `${sign}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

const CityToCityForm = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const editMode = location.state?.editMode || false
  const existingBooking = location.state?.booking || null
  const bookingId = location.state?.bookingId || null

  const [formData, setFormData] = useState<FormData>({
    originCity: "",
    destinationCity: "",
    departureDateTime: "",
    returnDateTime: "",
    passengers: 1,
    vehicleType: "",
    note: "",
    paymentMethod: "Card",
    originCoords: null,
    destinationCoords: null,
  })

  const [estimatedPrice, setEstimatedPrice] = useState<string | null>(null)
  const [estimatedDistance, setEstimatedDistance] = useState<string | null>(null)
  const [isLoadingEstimate, setIsLoadingEstimate] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [successMessage, setSuccessMessage] = useState("")
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([])
  const [isLoadingVehicles, setIsLoadingVehicles] = useState(true)
  const [isServiceEnabled, setIsServiceEnabled] = useState(defaultServiceAvailability.cityToCity)
  const [routeCatalog, setRouteCatalog] = useState<IntercityRouteConfig[]>([])
  const [showRoutes, setShowRoutes] = useState(false)

  const paymentMethods = [
    // { value: "Cash", label: "Cash", icon: "💵" }, // Disabled: card-only payments
    { value: "Card", label: "Card", icon: "💳" },
    // { value: "Online", label: "Online", icon: "📱" }, // Disabled: card-only payments
  ]

  // Major cities in Pakistan with approximate coordinates
  const pakistanCities: City[] = [
    { name: "Islamabad", coordinates: { lat: 33.6844, lng: 73.0479 } },
    { name: "Lahore", coordinates: { lat: 31.5204, lng: 74.3587 } },
    { name: "Karachi", coordinates: { lat: 24.8607, lng: 67.0011 } },
    { name: "Faisalabad", coordinates: { lat: 31.4504, lng: 73.1350 } },
    { name: "Rawalpindi", coordinates: { lat: 33.5651, lng: 73.0169 } },
    { name: "Multan", coordinates: { lat: 30.1575, lng: 71.5249 } },
    { name: "Peshawar", coordinates: { lat: 34.0151, lng: 71.5249 } },
    { name: "Quetta", coordinates: { lat: 30.1798, lng: 66.9750 } },
    { name: "Sialkot", coordinates: { lat: 32.4945, lng: 74.5229 } },
    { name: "Gujranwala", coordinates: { lat: 32.1877, lng: 74.1945 } },
  ]

  const getAuthToken = () => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('token') || localStorage.getItem('authToken') || null;
  }

  useEffect(() => {
    const loadAvailability = async () => {
      const availability = await fetchServiceAvailability(BACKEND_URL)
      setIsServiceEnabled(availability.cityToCity)
    }
    loadAvailability()
  }, [])

  useEffect(() => {
    const loadRoutes = async () => {
      try {
        const res = await axios.get(`${BACKEND_URL}/api/admin/intercity-routes`)
        const routes = Array.isArray(res.data?.data) ? res.data.data : []
        setRouteCatalog(routes.filter((r: IntercityRouteConfig) => r.active))
      } catch {
        setRouteCatalog([])
      }
    }
    loadRoutes()
  }, [])

  // Load existing booking data if in edit mode
  useEffect(() => {
    if (editMode && existingBooking) {
      console.log("📝 Loading existing City-to-City booking for edit:", existingBooking)
      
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

      // Parse departure datetime with local timezone
      const departureDateTimeStr = toLocalDateTimeString(existingBooking.departureDateTime);

      // Parse return datetime if exists
      const returnDateTimeStr = toLocalDateTimeString(existingBooking.returnDateTime);

      setFormData({
        originCity: existingBooking.originCity || "",
        destinationCity: existingBooking.destinationCity || "",
        departureDateTime: departureDateTimeStr,
        returnDateTime: returnDateTimeStr,
        passengers: existingBooking.passengers || 1,
        vehicleType: existingBooking.vehicleType || "",
        note: existingBooking.note || "",
        paymentMethod: "Card",
        originCoords: existingBooking.originCoords || null,
        destinationCoords: existingBooking.destinationCoords || null,
      })

      toast({
        title: "Edit Mode",
        description: "You are editing an existing booking. Changes will require re-confirmation.",
      })
    }
  }, [editMode, existingBooking])

  // useEffect(() => {
  //   if (editMode && existingBooking) {
  //     console.log("📝 Loading existing City-to-City booking for edit:", existingBooking)
      
  //     // Parse departure datetime
  //     const departureDateTime = new Date(existingBooking.departureDateTime)
  //     const departureIso = departureDateTime.toISOString()
  //     const departureDateTimeStr = departureIso.slice(0, 16) // YYYY-MM-DDTHH:mm

  //     // Parse return datetime if exists
  //     let returnDateTimeStr = ""
  //     if (existingBooking.returnDateTime) {
  //       const returnDateTime = new Date(existingBooking.returnDateTime)
  //       const returnIso = returnDateTime.toISOString()
  //       returnDateTimeStr = returnIso.slice(0, 16) // YYYY-MM-DDTHH:mm
  //     }

  //     setFormData({
  //       originCity: existingBooking.originCity || "",
  //       destinationCity: existingBooking.destinationCity || "",
  //       departureDateTime: departureDateTimeStr,
  //       returnDateTime: returnDateTimeStr,
  //       passengers: existingBooking.passengers || 1,
  //       vehicleType: existingBooking.vehicleType || "",
  //       note: existingBooking.note || "",
  //       paymentMethod: existingBooking.payment?.method || "Cash",
  //       originCoords: existingBooking.originCoords || null,
  //       destinationCoords: existingBooking.destinationCoords || null,
  //     })

  //     toast({
  //       title: "Edit Mode",
  //       description: "You are editing an existing booking. Changes will require re-confirmation.",
  //     })
  //   }
  // }, [editMode, existingBooking])

  useEffect(() => {
    const fetchVehicleTypes = async () => {
      try {
        setIsLoadingVehicles(true)
        const response = await axios.get(`${BACKEND_URL}/api/fare`, {
          validateStatus: (status) => status < 500
        })
        
        console.log("✅ Vehicle types response:", response.data);
        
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
        console.warn("⚠️ Using fallback vehicle types")
        const fallbackVehicles: VehicleType[] = [
          { value: "Standard", label: "Standard", subtitle: "Budget-friendly", pricePerKm: 50, icon: "🚗" },
          { value: "Executive", label: "Executive", subtitle: "More comfort", pricePerKm: 80, icon: "🚙" },
          { value: "Minibus", label: "Minibus", subtitle: "6+ passengers", pricePerKm: 100, icon: "🚐" },
          { value: "Luxury", label: "Luxury", subtitle: "Premium", pricePerKm: 125, icon: "🚘" },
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

  const handleInputChange = (field: keyof FormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }

    // Update coordinates when city changes
    if (field === "originCity") {
      const city = pakistanCities.find(c => c.name === value)
      if (city) {
        setFormData(prev => ({ ...prev, originCoords: city.coordinates }))
      }
    } else if (field === "destinationCity") {
      const city = pakistanCities.find(c => c.name === value)
      if (city) {
        setFormData(prev => ({ ...prev, destinationCoords: city.coordinates }))
      }
    }
  }

  const handleSelectRoute = (route: IntercityRouteConfig) => {
    const originCityData = pakistanCities.find((c) => c.name.toLowerCase() === String(route.origin || "").toLowerCase())
    const destinationCityData = pakistanCities.find((c) => c.name.toLowerCase() === String(route.destination || "").toLowerCase())

    setFormData((prev) => ({
      ...prev,
      originCity: route.origin || prev.originCity,
      destinationCity: route.destination || prev.destinationCity,
      originCoords: originCityData?.coordinates || prev.originCoords,
      destinationCoords: destinationCityData?.coordinates || prev.destinationCoords,
    }))

    setErrors((prev) => ({
      ...prev,
      originCity: undefined,
      destinationCity: undefined,
    }))
  }

  useEffect(() => {
    const calculateEstimate = async () => {
      if (!formData.originCity || !formData.destinationCity || !formData.vehicleType) {
        setEstimatedPrice(null)
        setEstimatedDistance(null)
        return
      }

      setIsLoadingEstimate(true)
      try {
        const token = getAuthToken();
        const headers: any = {};
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }

        const originCityData = pakistanCities.find(c => c.name === formData.originCity)
        const destinationCityData = pakistanCities.find(c => c.name === formData.destinationCity)

        const response = await axios.post(
          `${BACKEND_URL}/api/citytocity/estimate`,
          {
            originCity: formData.originCity,
            destinationCity: formData.destinationCity,
            originCoords: originCityData?.coordinates,
            destinationCoords: destinationCityData?.coordinates,
            vehicleType: formData.vehicleType,
            passengers: formData.passengers,
            returnDateTime: formData.returnDateTime
          },
          { headers }
        )

        if (response.data) {
          const { estimatedFare, distanceKm } = response.data
          
          // setEstimatedPrice(`PKR ${estimatedFare.toLocaleString()}`)
          setEstimatedPrice(`$ ${estimatedFare.toFixed(2)}`)
          setEstimatedDistance(`${distanceKm.toFixed(0)} km`)
        }
      } catch (err) {
        console.error("❌ Error calculating estimate:", err)
        setEstimatedPrice("Unable to calculate")
        setEstimatedDistance("N/A")
      } finally {
        setIsLoadingEstimate(false)
      }
    }

    calculateEstimate()
  }, [formData.originCity, formData.destinationCity, formData.vehicleType, formData.passengers, formData.returnDateTime])

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {}

    if (!formData.originCity) newErrors.originCity = "Origin city is required"
    if (!formData.destinationCity) newErrors.destinationCity = "Destination city is required"
    if (formData.originCity === formData.destinationCity) {
      newErrors.destinationCity = "Origin and destination must be different"
    }
    if (!formData.departureDateTime) newErrors.departureDateTime = "Departure date and time is required"
    if (!formData.passengers || formData.passengers < 1) newErrors.passengers = "At least 1 passenger required"

    const minDeparture = new Date(Date.now() + 60 * 60 * 1000)
    if (formData.departureDateTime) {
      const departureDT = new Date(formData.departureDateTime)
      if (departureDT < minDeparture) {
        newErrors.departureDateTime = "Departure must be at least 1 hour from now"
      }
    }

    if (formData.returnDateTime) {
      const returnDT = new Date(formData.returnDateTime)
      const departureDT = new Date(formData.departureDateTime)
      if (returnDT <= departureDT) {
        newErrors.returnDateTime = "Return time must be after departure time"
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!isServiceEnabled) {
      setErrors({ submit: "City-to-City service is temporarily unavailable." })
      return
    }
    if (!validateForm()) return

    setIsSubmitting(true)
    setSuccessMessage("")

    const token = getAuthToken();
    const headers: any = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const originCityData = pakistanCities.find(c => c.name === formData.originCity)
    const destinationCityData = pakistanCities.find(c => c.name === formData.destinationCity)

    const payload = {
      originCity: formData.originCity,
      destinationCity: formData.destinationCity,
      originCoords: originCityData?.coordinates || formData.originCoords,
      destinationCoords: destinationCityData?.coordinates || formData.destinationCoords,
      departureDateTime: formData.departureDateTime,
      returnDateTime: formData.returnDateTime || null,
      passengers: formData.passengers,
      vehicleType: formData.vehicleType,
      paymentMethod: formData.paymentMethod,
      note: formData.note.trim(),
      timezone: getTimezoneOffset()
    }

    try {
      let res;
      if (editMode && bookingId) {
        // Update existing booking
        res = await axios.put(`${BACKEND_URL}/api/citytocity/${bookingId}`, payload, { headers })
        
        toast({
          title: "Booking Updated",
          description: "Your booking has been updated. Please confirm it again to proceed.",
        })
      } else {
        // Create new booking
        res = await axios.post(`${BACKEND_URL}/api/citytocity`, payload, { headers })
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-2xl mx-auto p-6">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Header */}
          <div className="p-6 border-b bg-gradient-to-r from-orange-50 via-amber-50 to-white">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-[#f97015] to-[#e8640f] rounded-2xl flex items-center justify-center shadow-lg">
                <MapPin className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {editMode ? "Edit City-to-City Travel" : "City-to-City Travel"}
                </h1>
                <p className="text-sm text-gray-600">
                  {editMode ? "Update your booking details" : "Book intercity transportation"}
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
                  City-to-City service is temporarily unavailable. Please try another service for now.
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
              serviceType="city-to-city"
              disabled={!isServiceEnabled}
              buildSnapshot={() => ({
                pickupLocation: formData.originCity,
                dropoffLocation: formData.destinationCity,
                vehicleType: formData.vehicleType,
                passengers: formData.passengers,
                note: formData.note,
                suggestedLabel:
                  formData.originCity && formData.destinationCity
                    ? `${formData.originCity} → ${formData.destinationCity}`
                    : "City to city",
              })}
              onApply={(t) => {
                const origin = (t.pickupLocation || "").trim()
                const dest = (t.dropoffLocation || "").trim()
                const originCityData = pakistanCities.find((c) => c.name === origin)
                const destCityData = pakistanCities.find((c) => c.name === dest)

                setFormData((prev) => ({
                  ...prev,
                  originCity: origin || prev.originCity,
                  destinationCity: dest || prev.destinationCity,
                  vehicleType: (t.vehicleType || "").trim() || prev.vehicleType,
                  originCoords:
                    originCityData?.coordinates ??
                    (origin === prev.originCity ? prev.originCoords : null),
                  destinationCoords:
                    destCityData?.coordinates ??
                    (dest === prev.destinationCity ? prev.destinationCoords : null),
                  ...(t.passengers !== undefined && t.passengers !== null
                    ? {
                        passengers: Number.isFinite(Number(t.passengers))
                          ? Math.max(0, Math.floor(Number(t.passengers)))
                          : prev.passengers,
                      }
                    : {}),
                  ...(t.note !== undefined ? { note: String(t.note ?? "").trim() } : {}),
                }))
              }}
            />

            {/* City Selection */}
            <div className="space-y-4">
              <div className="rounded-xl border border-gray-200 bg-white p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-gray-900">Available Intercity Routes</p>
                  <Button type="button" variant="outline" className="h-8 px-3" onClick={() => setShowRoutes((s) => !s)}>
                    {showRoutes ? "Hide" : "View"}
                  </Button>
                </div>
                {showRoutes && (
                  <div className="mt-3 space-y-2">
                    {routeCatalog.length === 0 ? (
                      <p className="text-xs text-gray-500">No specific configured routes yet. You can still book custom city-to-city travel.</p>
                    ) : (
                      routeCatalog.map((route, idx) => (
                        <button
                          type="button"
                          key={`${route.origin}-${route.destination}-${idx}`}
                          onClick={() => handleSelectRoute(route)}
                          className="w-full flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-left hover:bg-orange-50 hover:border-orange-200 transition-colors"
                        >
                          <span className="text-sm text-gray-700">{route.origin} → {route.destination}</span>
                          <span className="text-xs font-medium text-orange-700">Use Route</span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Origin City *</label>
                <select
                  value={formData.originCity}
                  onChange={(e) => handleInputChange("originCity", e.target.value)}
                  className={`w-full p-3 border-2 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
                    errors.originCity ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
                  }`}
                >
                  <option value="">Select origin city</option>
                  {pakistanCities.map((city) => (
                    <option key={city.name} value={city.name}>
                      {city.name}
                    </option>
                  ))}
                </select>
                {errors.originCity && (
                  <p className="text-xs text-red-600 mt-1.5 ml-1 font-medium">{errors.originCity}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Destination City *</label>
                <select
                  value={formData.destinationCity}
                  onChange={(e) => handleInputChange("destinationCity", e.target.value)}
                  className={`w-full p-3 border-2 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
                    errors.destinationCity ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
                  }`}
                >
                  <option value="">Select destination city</option>
                  {pakistanCities.map((city) => (
                    <option key={city.name} value={city.name}>
                      {city.name}
                    </option>
                  ))}
                </select>
                {errors.destinationCity && (
                  <p className="text-xs text-red-600 mt-1.5 ml-1 font-medium">{errors.destinationCity}</p>
                )}
              </div>
            </div>

            {/* Date and Time */}
            <div className="space-y-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
              <h3 className="font-semibold flex items-center gap-2 text-gray-900 text-sm">
                <Calendar className="h-4 w-4 text-[#f97015]" />
                Journey Details
              </h3>
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Departure Date & Time *</label>
                  <input
                    type="datetime-local"
                    value={formData.departureDateTime}
                    onChange={(e) => handleInputChange("departureDateTime", e.target.value)}
                    className={`w-full p-3 border-2 rounded-lg focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
                      errors.departureDateTime ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
                    }`}
                  />
                  {errors.departureDateTime && (
                    <p className="text-xs text-red-600 mt-1 font-medium">{errors.departureDateTime}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Return Date & Time (Optional)</label>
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

            {/* Passengers */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                <Users className="h-4 w-4 inline mr-1 text-[#f97015]" />
                Number of Passengers *
              </label>
              <input
                type="number"
                min="1"
                max="20"
                value={formData.passengers}
                onChange={(e) => handleInputChange("passengers", parseInt(e.target.value) || 1)}
                className={`w-full p-3 border-2 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent transition-all text-sm ${
                  errors.passengers ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
                }`}
              />
              {errors.passengers && (
                <p className="text-xs text-red-600 mt-1.5 ml-1 font-medium">{errors.passengers}</p>
              )}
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
                          {/* <div className="font-bold text-[#f97015]">PKR {vehicle.pricePerKm}/km</div> */}
                          <div className="font-bold text-[#f97015]">${vehicle.pricePerKm}/km</div>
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
                value={formData.note}
                onChange={(e) => handleInputChange("note", e.target.value)}
                rows={3}
                className="w-full p-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f97015] focus:border-transparent resize-none transition-all bg-white text-sm"
              />
            </div>

            {/* Estimate Display */}
            {estimatedPrice && estimatedDistance && (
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
                          <MapPin className="h-3 w-3" /> {estimatedDistance}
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
                !formData.originCity ||
                !formData.destinationCity ||
                !formData.departureDateTime ||
                !formData.passengers ||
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
    </div>
  )
}

export default CityToCityForm