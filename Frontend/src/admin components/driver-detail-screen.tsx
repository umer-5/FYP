// "use client"

// import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
// import { Button } from "@/components/ui/button"
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
// import { Badge } from "@/components/ui/badge"
// import { useNavigation } from "./navigation-context"
// import { ArrowLeft, Star, MapPin, Phone, Mail, Calendar, Car, Clock, CheckCircle, Edit, Ban } from "lucide-react"
// import { useMobile } from "../hooks/use-mobile"
// import { useEffect, useState } from "react"
// import axios from "axios"
// import { toast } from "@/components/ui/use-toast"

// export default function DriverDetailScreen() {
//   const { goBack, screenData, navigateTo } = useNavigation()
//   const isMobile = useMobile()

//   const [driver, setDriver] = useState<any | null>(null)
//   const [loading, setLoading] = useState(true)
//   const [recentRides, setRecentRides] = useState<any[]>([])
//   const [showAssignModal, setShowAssignModal] = useState(false)
//   const [availableRides, setAvailableRides] = useState<any[]>([])
//   const [showVehicleAssignModal, setShowVehicleAssignModal] = useState(false)
//   const [unassignedVehicles, setUnassignedVehicles] = useState<any[]>([])
//   const [loadingVehicles, setLoadingVehicles] = useState(false)

//   const baseURL = (import.meta as any).env?.VITE_API_BASE || "http://localhost:5000";

//   const mapToServiceType = (type: string) => {
//     if (!type) return 'airport'
//     const t = type.toString().toLowerCase()
//     if (t.includes('airport')) return 'airport'
//     if (t.includes('city')) return 'cityToCity'
//     if (t.includes('rent')) return 'rentACar'
//     if (t.includes('recreat') || t.includes('recreational')) return 'recreational'
//     return 'airport'
//   }

//   const fetchDriver = async (idParam?: string) => {
//     const id = idParam || screenData?.id || screenData?._id || screenData?.driverId
//     // If navigation passed a full or partial driver object (name/fullName), use it directly
//     if (!id && screenData && (screenData.fullName || screenData.name)) {
//       setDriver(screenData)
//       setLoading(false)
//       return
//     }

//     if (!id) {
//       setDriver(null)
//       setLoading(false)
//       return
//     }

//     try {
//       setLoading(true)
//       const token = localStorage.getItem('token')
//       const headers = token ? { Authorization: `Bearer ${token}` } : {}
//       const res = await axios.get(`${baseURL}/api/driver/${id}`, { headers })
//       setDriver(res.data)

//       // TODO: fetch recent rides for driver if you have an endpoint
//       setRecentRides([])
//     } catch (err: any) {
//       console.error('Error fetching driver:', err)
//       toast({ title: 'Error', description: err.response?.data?.message || 'Failed to fetch driver', variant: 'destructive' })
//     } finally {
//       setLoading(false)
//     }
//   }

//   useEffect(() => {
//     fetchDriver()
//   }, [screenData])

//   const loadUnassignedVehicles = async () => {
//     try {
//       setLoadingVehicles(true)
//       const token = localStorage.getItem('token')
//       const headers = token ? { Authorization: `Bearer ${token}` } : {}
//       const res = await axios.get(`${baseURL}/api/vehicle`, { headers })
//       const vehicles = res.data || []
//       const unassigned = vehicles.filter((v: any) => !v.assignedDriver)
//       setUnassignedVehicles(unassigned)
//     } catch (err: any) {
//       console.error('Error loading vehicles', err)
//       toast({ title: 'Error', description: 'Failed to load vehicles', variant: 'destructive' })
//     } finally {
//       setLoadingVehicles(false)
//     }
//   }

//   if (loading) {
//     return (
//       <div className="min-h-screen bg-gray-50 p-8 text-center">
//         <p className="text-gray-600">Loading driver...</p>
//       </div>
//     )
//   }

//   if (!driver) {
//     return (
//       <div className="min-h-screen bg-gray-50 p-8 text-center">
//         <p className="text-gray-600">No driver selected or driver not found</p>
//       </div>
//     )
//   }

//   const name = driver?.fullName || driver?.name || 'Driver'
//   const avatar = driver?.picture?.url || driver?.avatar || '/placeholder.svg'
//   const status = driver?.isSuspended ? 'Suspended' : (driver?.complianceStatus === 'approved' ? 'Approved' : 'Pending')
//   const rating = driver?.rating || driver?.averageRating || 0
//   const totalRides = driver?.totalRides || 0
//   const completionRate = driver?.completionRate ?? 0
//   const averageResponseTime = driver?.averageResponseTime || '—'
//   const totalDistance = driver?.totalDistance || '—'
//   const phone = driver?.phoneNumber || driver?.phone || '—'
//   const email = driver?.email || '—'
//   const vehicleAssigned = driver?.vehicle ? `${driver.vehicle.make || ''} ${driver.vehicle.model || ''} ${driver.vehicle.licensePlate ? `(${driver.vehicle.licensePlate})` : ''}` : 'No vehicle assigned'
//   const isApprovedFlag = Boolean(driver?.isApproved || driver?.complianceStatus === 'approved')

//   return (
//     <div className="min-h-screen bg-gray-50">
//       {/* Header */}
//       <div className="bg-white border-b border-gray-200 px-4 md:px-8 py-4">
//         <div className="flex items-center gap-4">
//           <Button variant="ghost" size="sm" onClick={goBack} className="rounded-none">
//             <ArrowLeft className="w-4 h-4 mr-2" />
//             Back
//           </Button>
//           <div className="flex items-center gap-4">
//             <Avatar className="w-12 h-12">
//               <AvatarImage src={avatar} className="rounded-full" />
//               <AvatarFallback className="rounded-full">
//                 {name
//                   .split(" ")
//                   .map((n: string) => n[0])
//                   .join("")}
//               </AvatarFallback>
//             </Avatar>
//             <div>
//               <h1 className="text-xl md:text-2xl font-bold text-gray-900">{name}</h1>
//               <div className="flex items-center gap-4 mt-1">
//                 <Badge
//                   className={
//                     status === "Approved"
//                       ? "bg-green-100 text-green-800 rounded-none"
//                       : status === "Suspended"
//                         ? "bg-red-100 text-red-800 rounded-none"
//                         : "bg-gray-100 text-gray-800 rounded-none"
//                   }
//                 >
//                   {status}
//                 </Badge>
//                 <div className="flex items-center gap-1">
//                   <Star className="w-4 h-4 text-yellow-500 fill-current" />
//                   <span className="text-sm text-gray-600">{rating} rating</span>
//                 </div>
//                 <div className="flex items-center gap-1">
//                   <MapPin className="w-4 h-4 text-gray-400" />
//                   <span className="text-sm text-gray-600">{driver.location || '—'}</span>
//                 </div>
//               </div>
//             </div>
//           </div>
//           <div className="ml-auto flex gap-2">
//             <Button variant="outline" className="rounded-none bg-transparent">
//               <Edit className="w-4 h-4 mr-2" />
//               Edit
//             </Button>
//             <Button variant="outline" className="rounded-none bg-transparent text-red-600 border-red-200">
//               <Ban className="w-4 h-4 mr-2" />
//               Suspend
//             </Button>
//           </div>
//         </div>
//       </div>

//       <div className="p-4 md:p-8">
//         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
//           {/* Left Column - Stats and Info */}
//           <div className="lg:col-span-2 space-y-6">
//             {/* Performance Stats */}
//             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
//               <Card className="rounded-none shadow-none">
//                 <CardContent className="p-4">
//                   <div className="text-center">
//                     <p className="text-2xl font-bold text-gray-900">{totalRides}</p>
//                     <p className="text-sm text-gray-600">Total Rides</p>
//                   </div>
//                 </CardContent>
//               </Card>
//               <Card className="rounded-none shadow-none">
//                 <CardContent className="p-4">
//                   <div className="text-center">
//                     <p className="text-2xl font-bold text-gray-900">{completionRate}%</p>
//                     <p className="text-sm text-gray-600">Completion Rate</p>
//                   </div>
//                 </CardContent>
//               </Card>
//               <Card className="rounded-none shadow-none">
//                 <CardContent className="p-4">
//                   <div className="text-center">
//                     <p className="text-2xl font-bold text-gray-900">{averageResponseTime}</p>
//                     <p className="text-sm text-gray-600">Avg Response</p>
//                   </div>
//                 </CardContent>
//               </Card>
//               <Card className="rounded-none shadow-none">
//                 <CardContent className="p-4">
//                   <div className="text-center">
//                     <p className="text-2xl font-bold text-gray-900">{totalDistance}</p>
//                     <p className="text-sm text-gray-600">Total Distance</p>
//                   </div>
//                 </CardContent>
//               </Card>
//             </div>

//             {/* Recent Rides */}
//             <Card className="rounded-none shadow-none">
//               <CardHeader>
//                 <CardTitle>Recent Rides</CardTitle>
//               </CardHeader>
//               <CardContent>
//                 <div className="space-y-4">
//                   {recentRides.length === 0 ? (
//                     <div className="p-4 text-center text-gray-500">No recent rides found</div>
//                   ) : (
//                     recentRides.map((ride) => (
//                       <div
//                         key={ride.id}
//                         className="flex items-center justify-between p-4 border border-gray-200 hover:bg-gray-50 cursor-pointer"
//                         onClick={() => navigateTo("ride-detail", ride)}
//                       >
//                         <div className="flex-1">
//                           <div className="flex items-center gap-4 mb-2">
//                             <span className="font-medium text-gray-900">{ride.id}</span>
//                             <Badge
//                               className={
//                                 ride.status === "Completed"
//                                   ? "bg-green-100 text-green-800 rounded-none text-xs"
//                                   : "bg-orange-100 text-orange-800 rounded-none text-xs"
//                               }
//                             >
//                               {ride.status}
//                             </Badge>
//                           </div>
//                           <p className="text-sm text-gray-600 mb-1">{ride.customer}</p>
//                           <p className="text-sm text-gray-500">{ride.route}</p>
//                         </div>
//                         <div className="text-right">
//                           <p className="font-medium text-gray-900">{ride.amount}</p>
//                           <p className="text-sm text-gray-500">{ride.date}</p>
//                           <div className="flex items-center gap-1 mt-1">
//                             <Star className="w-3 h-3 text-yellow-500 fill-current" />
//                             <span className="text-xs text-gray-600">{ride.rating}</span>
//                           </div>
//                         </div>
//                       </div>
//                     ))
//                   )}
//                 </div>
//               </CardContent>
//             </Card>

//             {/* Documents */}
//             <Card className="rounded-none shadow-none">
//               <CardHeader>
//                 <CardTitle>Documents</CardTitle>
//               </CardHeader>
//               <CardContent>
//                 <div className="space-y-3">
//                   {driver.documents?.length === 0 ? (
//                     <div className="p-4 text-center text-gray-500">No documents found</div>
//                   ) : (
//                     driver.documents.map((doc: any, index: number) => (
//                       <div key={index} className="flex items-center justify-between p-3 border border-gray-200">
//                         <div className="flex items-center gap-3">
//                           <div
//                             className={`w-8 h-8 rounded-full flex items-center justify-center ${
//                               doc.isApproved ? "bg-green-100" : "bg-orange-100"
//                             }`}
//                           >
//                             {doc.isApproved ? (
//                               <CheckCircle className="w-4 h-4 text-green-600" />
//                             ) : (
//                               <Clock className="w-4 h-4 text-orange-600" />
//                             )}
//                           </div>
//                           <div>
//                             <p className="font-medium text-gray-900">{doc.type ? (doc.type.charAt(0).toUpperCase() + doc.type.slice(1)) : 'Document'}</p>
//                             <p className="text-sm text-gray-500">Expiry: {doc.expiryDate ? new Date(doc.expiryDate).toLocaleDateString() : '—'}</p>
//                           </div>
//                         </div>
//                         <Badge
//                           className={
//                             doc.isApproved
//                               ? "bg-green-100 text-green-800 rounded-none text-xs"
//                               : "bg-orange-100 text-orange-800 rounded-none text-xs"
//                           }
//                         >
//                           {doc.isApproved ? 'verified' : 'pending'}
//                         </Badge>
//                       </div>
//                     ))
//                   )}
//                 </div>
//               </CardContent>
//             </Card>
//           </div>

//           {/* Right Column - Contact and Vehicle Info */}
//           <div className="space-y-6">
//             {/* Contact Information */}
//             <Card className="rounded-none shadow-none">
//               <CardHeader>
//                 <CardTitle>Contact Information</CardTitle>
//               </CardHeader>
//               <CardContent className="space-y-4">
//                 <div className="flex items-center gap-3">
//                   <Phone className="w-4 h-4 text-gray-400" />
//                   <span className="text-gray-900">{phone}</span>
//                 </div>
//                 <div className="flex items-center gap-3">
//                   <Mail className="w-4 h-4 text-gray-400" />
//                   <span className="text-gray-900">{email}</span>
//                 </div>
//                 <div className="flex items-center gap-3">
//                   <Calendar className="w-4 h-4 text-gray-400" />
//                   <span className="text-gray-900">Joined {driver.createdAt ? new Date(driver.createdAt).toLocaleDateString() : '—'}</span>
//                 </div>
//               </CardContent>
//             </Card>

//             {isApprovedFlag && (
//               <> 
//                 {/* Vehicle Information */}
//                 <Card className="rounded-none shadow-none">
//                   <CardHeader>
//                     <CardTitle>Vehicle Information</CardTitle>
//                   </CardHeader>
//                   <CardContent className="space-y-4">
//                     <div className="flex items-center gap-3">
//                       <Car className="w-4 h-4 text-gray-400" />
//                       <span className="text-gray-900">{vehicleAssigned}</span>
//                     </div>
//                     {driver.vehicle ? (
//                       <Button
//                         variant="outline"
//                         className={`w-full rounded-none bg-transparent`}
//                         onClick={() => navigateTo("vehicle-detail", { id: driver.vehicle._id || driver.vehicle })}
//                       >
//                         View Vehicle Details
//                       </Button>
//                     ) : (
//                       <Button
//                         variant="outline"
//                         className={`w-full rounded-none bg-transparent`}
//                         onClick={async () => {
//                           setShowVehicleAssignModal(true)
//                           await loadUnassignedVehicles()
//                         }}
//                       >
//                         Assign Vehicle
//                       </Button>
//                     )}
//                   </CardContent>
//                 </Card>

//                 {/* Earnings */}
//                 <Card className="rounded-none shadow-none">
//                   <CardHeader>
//                     <CardTitle>Earnings</CardTitle>
//                   </CardHeader>
//                   <CardContent className="space-y-4">
//                     <div className="flex items-center justify-between">
//                       <span className="text-gray-600">Total Earnings</span>
//                       <span className="font-medium text-gray-900">{driver.earnings || '—'}</span>
//                     </div>
//                     <div className="flex items-center justify-between">
//                       <span className="text-gray-600">This Month</span>
//                       <span className="font-medium text-gray-900">{driver.monthlyEarnings || '—'}</span>
//                     </div>
//                     <div className="flex items-center justify-between">
//                       <span className="text-gray-600">This Week</span>
//                       <span className="font-medium text-gray-900">{driver.weeklyRides || 0} rides</span>
//                     </div>
//                   </CardContent>
//                 </Card>

//                 {/* Quick Actions */}
//                 <Card className="rounded-none shadow-none">
//                   <CardHeader>
//                     <CardTitle>Quick Actions</CardTitle>
//                   </CardHeader>
//                   <CardContent className="space-y-3">
//                     <Button
//                       className="w-full bg-orange-600 hover:bg-orange-700 text-white rounded-none"
//                       onClick={async () => {
//                         // If driver has no vehicle, prompt to assign one first
//                         if (!driver.vehicle) {
//                           toast({ title: 'Please assign a vehicle first', description: 'Select a vehicle to assign to this driver.' })
//                           setShowVehicleAssignModal(true)
//                           await loadUnassignedVehicles()
//                           return
//                         }

//                         setShowAssignModal(true)
//                         try {
//                           const token = localStorage.getItem('token')
//                           const headers = token ? { Authorization: `Bearer ${token}` } : {}
//                           const res = await axios.get(`${baseURL}/api/admin/rides`, { headers })
//                           const rides = res.data?.data || []
//                           // filter out assigned/completed/cancelled
//                           const filtered = rides.filter((r: any) => {
//                             const s = (r.status || '').toString().toLowerCase()
//                             if (['driver assigned','driver-assigned','completed','cancelled'].includes(s)) return false
//                             // enforce vehicle type if requested by booking
//                             const requested = r.vehicleType || null
//                             const driverVehicleType = driver?.vehicle?.type || null
//                             if (requested && driverVehicleType) {
//                               return requested.toString().toLowerCase() === driverVehicleType.toString().toLowerCase()
//                             }
//                             return true
//                           })
//                           setAvailableRides(filtered)
//                         } catch (err:any) {
//                           console.error('Error fetching rides for assignment', err)
//                           toast({ title: 'Error', description: err.response?.data?.message || 'Failed to load rides', variant: 'destructive' })
//                         }
//                       }}
//                     >
//                       Assign Ride
//                     </Button>
//                     <Button variant="outline" className="w-full rounded-none bg-transparent">
//                       Send Message
//                     </Button>
//                     <Button variant="outline" className="w-full rounded-none bg-transparent">
//                       View All Rides
//                     </Button>
//                   </CardContent>
//                 </Card>
//               </>
//             )}
//           </div>
//         </div>
//       </div>
//       {showAssignModal && (
//         <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center">
//           <div className="bg-white w-full max-w-2xl p-4 rounded">
//             <div className="flex items-center justify-between mb-3">
//               <h3 className="font-medium">Select a ride to assign</h3>
//               <button className="text-gray-600" onClick={() => setShowAssignModal(false)}>Close</button>
//             </div>
//             <div className="max-h-96 overflow-y-auto">
//               {availableRides.length === 0 ? (
//                 <div className="p-4 text-gray-500">No available rides matching this driver's vehicle type.</div>
//               ) : (
//                 availableRides.map((r: any) => (
//                   <div key={r._id || r.id} className="p-3 border-b border-gray-100 flex justify-between items-center">
//                     <div>
//                       <div className="font-medium">{r._id || r.id} — {r.type}</div>
//                       <div className="text-sm text-gray-600">{r.pickupLocation} → {r.dropoffLocation}</div>
//                       {r.vehicleType && <div className="text-xs text-gray-500">Requested: {r.vehicleType}</div>}
//                     </div>
//                     <div className="flex gap-2">
//                       <button
//                         className="bg-green-600 text-white px-3 py-1 rounded"
//                         onClick={async () => {
//                           const ok = confirm(`Assign ride ${r._id || r.id} to ${driver.fullName || driver.name}?`)
//                           if (!ok) return
//                           try {
//                             const token = localStorage.getItem('token')
//                             const headers = token ? { Authorization: `Bearer ${token}` } : {}
//                             const serviceType = mapToServiceType(r.type)
//                             const id = r._id || r.id
//                             const url = `${baseURL}/api/driver-assignment/assign/${serviceType}/${id}/${driver._id || driver.id}`
//                             const resp = await axios.post(url, {}, { headers })
//                             toast({ title: 'Success', description: resp.data?.message || 'Ride assigned' })
//                             setShowAssignModal(false)
//                             // optional: refresh driver details
//                           } catch (err:any) {
//                             console.error('Assign error', err)
//                             toast({ title: 'Error', description: err.response?.data?.error || 'Failed to assign ride', variant: 'destructive' })
//                           }
//                         }}
//                       >Assign</button>
//                     </div>
//                   </div>
//                 ))
//               )}
//             </div>
//           </div>
//         </div>
//       )}
//       {showVehicleAssignModal && (
//         <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center">
//           <div className="bg-white w-full max-w-2xl p-4 rounded">
//             <div className="flex items-center justify-between mb-3">
//               <h3 className="font-medium">Assign a vehicle to {driver.fullName || driver.name}</h3>
//               <button className="text-gray-600" onClick={() => setShowVehicleAssignModal(false)}>Close</button>
//             </div>
//             <div className="max-h-96 overflow-y-auto">
//               {loadingVehicles ? (
//                 <div className="p-4 text-gray-500">Loading vehicles...</div>
//               ) : unassignedVehicles.length === 0 ? (
//                 <div className="p-4 text-gray-500">No unassigned vehicles available.</div>
//               ) : (
//                 unassignedVehicles.map((v: any) => (
//                   <div key={v._id || v.id} className="p-3 border-b border-gray-100 flex justify-between items-center">
//                     <div>
//                       <div className="font-medium">{v.make} {v.model} {v.licensePlate ? `(${v.licensePlate})` : ''}</div>
//                       <div className="text-sm text-gray-600">Type: {v.type || '—'} • Color: {v.color || '—'}</div>
//                       <div className="text-xs text-gray-500">Status: {v.status || '—'}</div>
//                     </div>
//                     <div className="flex gap-2">
//                       <button
//                         className="bg-green-600 text-white px-3 py-1 rounded"
//                         onClick={async () => {
//                           const ok = confirm(`Assign vehicle ${v.make} ${v.model} to ${driver.fullName || driver.name}?`)
//                           if (!ok) return
//                           try {
//                             const token = localStorage.getItem('token')
//                             const headers = token ? { Authorization: `Bearer ${token}` } : {}
//                             const vid = v._id || v.id
//                             const did = driver._id || driver.id
//                             const resp = await axios.post(`${baseURL}/api/vehicle/assign/${vid}/${did}`, {}, { headers })
//                             toast({ title: 'Success', description: resp.data?.message || 'Vehicle assigned' })
//                             setShowVehicleAssignModal(false)
//                             // refresh driver details
//                             await fetchDriver(did)
//                           } catch (err:any) {
//                             console.error('Vehicle assign error', err)
//                             toast({ title: 'Error', description: err.response?.data?.message || 'Failed to assign vehicle', variant: 'destructive' })
//                           }
//                         }}
//                       >Assign</button>
//                     </div>
//                   </div>
//                 ))
//               )}
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   )
// }



"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useNavigation } from "./navigation-context"
import { ArrowLeft, Star, MapPin, Phone, Mail, Calendar, Car, Clock, CheckCircle, Edit, Ban, UserCheck, Loader2 } from "lucide-react"
import { useMobile } from "../hooks/use-mobile"
import { useEffect, useState } from "react"
import axios from "axios"
import { toast } from "@/components/ui/use-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

import { assignRidePrimaryLabel, rideTableSummary } from "./lib/admin-display"
import {
  adminDetailHeaderInner,
  adminDetailHeaderWrapper,
  adminDetailPageBody,
  adminPageBackground,
} from "./lib/admin-shell"

export default function DriverDetailScreen() {
  const { goBack, screenData, navigateTo } = useNavigation()
  const isMobile = useMobile()

  const [driver, setDriver] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [recentRides, setRecentRides] = useState<any[]>([])
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [availableRides, setAvailableRides] = useState<any[]>([])
  const [showVehicleAssignModal, setShowVehicleAssignModal] = useState(false)
  const [unassignedVehicles, setUnassignedVehicles] = useState<any[]>([])
  const [loadingVehicles, setLoadingVehicles] = useState(false)
  const [showSuspendDialog, setShowSuspendDialog] = useState(false)
  const [suspensionReason, setSuspensionReason] = useState("")
  const [actionLoading, setActionLoading] = useState(false)

  const baseURL = (import.meta as any).env?.VITE_API_BASE || "http://localhost:5000";

  const mapToServiceType = (type: string) => {
    if (!type) return 'airport'
    const t = type.toString().toLowerCase()
    if (t.includes('airport')) return 'airport'
    if (t.includes('city')) return 'cityToCity'
    if (t.includes('rent')) return 'rentACar'
    if (t.includes('recreat') || t.includes('recreational')) return 'recreational'
    return 'airport'
  }

  const fetchDriver = async (idParam?: string) => {
    const id = idParam || screenData?.id || screenData?._id || screenData?.driverId
    // If navigation passed a full or partial driver object (name/fullName), use it directly
    if (!id && screenData && (screenData.fullName || screenData.name)) {
      setDriver(screenData)
      setLoading(false)
      return
    }

    if (!id) {
      setDriver(null)
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      const res = await axios.get(`${baseURL}/api/driver/${id}`, { headers })
      setDriver(res.data)

      // TODO: fetch recent rides for driver if you have an endpoint
      setRecentRides([])
    } catch (err: any) {
      console.error('Error fetching driver:', err)
      toast({ title: 'Error', description: err.response?.data?.message || 'Failed to fetch driver', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDriver()
  }, [screenData])

  const loadUnassignedVehicles = async () => {
    try {
      setLoadingVehicles(true)
      const token = localStorage.getItem('token')
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      const res = await axios.get(`${baseURL}/api/vehicle`, { headers })
      const vehicles = res.data || []
      const unassigned = vehicles.filter((v: any) => !v.assignedDriver)
      setUnassignedVehicles(unassigned)
    } catch (err: any) {
      console.error('Error loading vehicles', err)
      toast({ title: 'Error', description: 'Failed to load vehicles', variant: 'destructive' })
    } finally {
      setLoadingVehicles(false)
    }
  }

  const handleSuspendDriver = async () => {
    if (!driver) return
    
    try {
      setActionLoading(true)
      const token = localStorage.getItem('token')
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      
      const response = await axios.put(
        `${baseURL}/api/driver/suspend/${driver._id}`,
        { reason: suspensionReason },
        { headers }
      )
      
      toast({
        title: 'Success',
        description: response.data.message || 'Driver suspended successfully'
      })
      
      setShowSuspendDialog(false)
      setSuspensionReason("")
      
      // Refresh driver data
      await fetchDriver(driver._id)
    } catch (err: any) {
      console.error('Error suspending driver:', err)
      toast({
        title: 'Error',
        description: err.response?.data?.message || 'Failed to suspend driver',
        variant: 'destructive'
      })
    } finally {
      setActionLoading(false)
    }
  }

  const handleReinstateDriver = async () => {
    if (!driver) return
    
    const confirmed = confirm(`Are you sure you want to reinstate ${driver.fullName || driver.name}?`)
    if (!confirmed) return
    
    try {
      setActionLoading(true)
      const token = localStorage.getItem('token')
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      
      const response = await axios.put(
        `${baseURL}/api/driver/reinstate/${driver._id}`,
        {},
        { headers }
      )
      
      toast({
        title: 'Success',
        description: response.data.message || 'Driver reinstated successfully'
      })
      
      // Refresh driver data
      await fetchDriver(driver._id)
    } catch (err: any) {
      console.error('Error reinstating driver:', err)
      toast({
        title: 'Error',
        description: err.response?.data?.message || 'Failed to reinstate driver',
        variant: 'destructive'
      })
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return (
      <div className={`${adminPageBackground} flex items-center justify-center p-8`}>
        <div className="text-center">
          <Loader2 className="mx-auto mb-4 h-10 w-10 animate-spin text-[#f97015]" aria-hidden />
          <p className="text-gray-600">Loading driver...</p>
        </div>
      </div>
    )
  }

  if (!driver) {
    return (
      <div className={`${adminPageBackground} flex items-center justify-center p-8`}>
        <p className="text-gray-600">No driver selected or driver not found</p>
      </div>
    )
  }

  const name = driver?.fullName || driver?.name || 'Driver'
  const avatar = driver?.picture?.url || driver?.avatar || '/placeholder.svg'
  const status = driver?.isSuspended ? 'Suspended' : (driver?.complianceStatus === 'approved' ? 'Approved' : 'Pending')
  const rating = driver?.rating || driver?.averageRating || 0
  const totalRides = driver?.totalRides || 0
  const completionRate = driver?.completionRate ?? 0
  const averageResponseTime = driver?.averageResponseTime || '—'
  const totalDistance = driver?.totalDistance || '—'
  const phone = driver?.phoneNumber || driver?.phone || '—'
  const email = driver?.email || '—'
  const vehicleAssigned = driver?.vehicle ? `${driver.vehicle.make || ''} ${driver.vehicle.model || ''} ${driver.vehicle.licensePlate ? `(${driver.vehicle.licensePlate})` : ''}` : 'No vehicle assigned'
  const isApprovedFlag = Boolean(driver?.isApproved || driver?.complianceStatus === 'approved')

  return (
    <div className={adminPageBackground}>
      {/* Header */}
      <div className={adminDetailHeaderWrapper}>
        <div className={`${adminDetailHeaderInner} flex flex-wrap items-center justify-between gap-y-3`}>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3 md:gap-4">
          <Button variant="ghost" size="sm" onClick={goBack} className="shrink-0 rounded-none">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div className="flex min-w-0 items-center gap-4">
            <Avatar className="h-12 w-12 shrink-0">
              <AvatarImage src={avatar} className="rounded-full" />
              <AvatarFallback className="rounded-full">
                {name
                  .split(" ")
                  .map((n: string) => n[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-gray-900">{name}</h1>
              <div className="flex items-center gap-4 mt-1">
                <Badge
                  className={
                    status === "Approved"
                      ? "bg-green-100 text-green-800 rounded-none"
                      : status === "Suspended"
                        ? "bg-red-100 text-red-800 rounded-none"
                        : "bg-gray-100 text-gray-800 rounded-none"
                  }
                >
                  {status}
                </Badge>
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-yellow-500 fill-current" />
                  <span className="text-sm text-gray-600">{rating} rating</span>
                </div>
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-600">{driver.location || '—'}</span>
                </div>
              </div>
            </div>
          </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button variant="outline" className="rounded-none bg-transparent">
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
            
            {driver?.isSuspended ? (
              <Button 
                variant="outline" 
                className="rounded-none bg-transparent text-green-600 border-green-200 hover:bg-green-50"
                onClick={handleReinstateDriver}
                disabled={actionLoading}
              >
                <UserCheck className="w-4 h-4 mr-2" />
                {actionLoading ? 'Reinstating...' : 'Reinstate'}
              </Button>
            ) : (
              <Button 
                variant="outline" 
                className="rounded-none bg-transparent text-red-600 border-red-200 hover:bg-red-50"
                onClick={() => setShowSuspendDialog(true)}
                disabled={actionLoading}
              >
                <Ban className="w-4 h-4 mr-2" />
                Suspend
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className={adminDetailPageBody}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left Column - Stats and Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Suspension Warning */}
            {driver?.isSuspended && (
              <Card className="rounded-none shadow-none border-red-200 bg-red-50">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Ban className="w-5 h-5 text-red-600 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-red-900">Driver Suspended</h3>
                      <p className="text-sm text-red-700 mt-1">
                        {driver.suspensionReason || 'No reason provided'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Performance Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="rounded-none shadow-none">
                <CardContent className="p-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-gray-900">{totalRides}</p>
                    <p className="text-sm text-gray-600">Total Rides</p>
                  </div>
                </CardContent>
              </Card>
              <Card className="rounded-none shadow-none">
                <CardContent className="p-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-gray-900">{completionRate}%</p>
                    <p className="text-sm text-gray-600">Completion Rate</p>
                  </div>
                </CardContent>
              </Card>
              <Card className="rounded-none shadow-none">
                <CardContent className="p-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-gray-900">{averageResponseTime}</p>
                    <p className="text-sm text-gray-600">Avg Response</p>
                  </div>
                </CardContent>
              </Card>
              <Card className="rounded-none shadow-none">
                <CardContent className="p-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-gray-900">{totalDistance}</p>
                    <p className="text-sm text-gray-600">Total Distance</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Rides */}
            <Card className="rounded-none shadow-none">
              <CardHeader>
                <CardTitle>Recent Rides</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentRides.length === 0 ? (
                    <div className="p-4 text-center text-gray-500">No recent rides found</div>
                  ) : (
                    recentRides.map((ride) => (
                      <div
                        key={ride.id}
                        className="flex items-center justify-between p-4 border border-gray-200 hover:bg-gray-50 cursor-pointer"
                        onClick={() => navigateTo("ride-detail", ride)}
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-4 mb-2">
                            <span className="font-medium text-gray-900">
                              {rideTableSummary({
                                type: ride.type,
                                createdAt: ride.date,
                                bookingDateTime: ride.bookingDateTime,
                              })}
                            </span>
                            <Badge
                              className={
                                ride.status === "Completed"
                                  ? "bg-green-100 text-green-800 rounded-none text-xs"
                                  : "bg-orange-100 text-orange-800 rounded-none text-xs"
                              }
                            >
                              {ride.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600 mb-1">{ride.customer}</p>
                          <p className="text-sm text-gray-500">{ride.route}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-gray-900">{ride.amount}</p>
                          <p className="text-sm text-gray-500">{ride.date}</p>
                          <div className="flex items-center gap-1 mt-1">
                            <Star className="w-3 h-3 text-yellow-500 fill-current" />
                            <span className="text-xs text-gray-600">{ride.rating}</span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Documents */}
            <Card className="rounded-none shadow-none">
              <CardHeader>
                <CardTitle>Documents</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {driver.documents?.length === 0 ? (
                    <div className="p-4 text-center text-gray-500">No documents found</div>
                  ) : (
                    driver.documents.map((doc: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-3 border border-gray-200">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              doc.isApproved ? "bg-green-100" : "bg-orange-100"
                            }`}
                          >
                            {doc.isApproved ? (
                              <CheckCircle className="w-4 h-4 text-green-600" />
                            ) : (
                              <Clock className="w-4 h-4 text-orange-600" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{doc.type ? (doc.type.charAt(0).toUpperCase() + doc.type.slice(1)) : 'Document'}</p>
                            <p className="text-sm text-gray-500">Expiry: {doc.expiryDate ? new Date(doc.expiryDate).toLocaleDateString() : '—'}</p>
                          </div>
                        </div>
                        <Badge
                          className={
                            doc.isApproved
                              ? "bg-green-100 text-green-800 rounded-none text-xs"
                              : "bg-orange-100 text-orange-800 rounded-none text-xs"
                          }
                        >
                          {doc.isApproved ? 'verified' : 'pending'}
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Contact and Vehicle Info */}
          <div className="space-y-6">
            {/* Contact Information */}
            <Card className="rounded-none shadow-none">
              <CardHeader>
                <CardTitle>Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-900">{phone}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-900">{email}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-900">Joined {driver.createdAt ? new Date(driver.createdAt).toLocaleDateString() : '—'}</span>
                </div>
              </CardContent>
            </Card>

            {isApprovedFlag && !driver?.isSuspended && (
              <> 
                {/* Vehicle Information */}
                <Card className="rounded-none shadow-none">
                  <CardHeader>
                    <CardTitle>Vehicle Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-3">
                      <Car className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-900">{vehicleAssigned}</span>
                    </div>
                    {driver.vehicle ? (
                      <Button
                        variant="outline"
                        className={`w-full rounded-none bg-transparent`}
                        onClick={() => navigateTo("vehicle-detail", { id: driver.vehicle._id || driver.vehicle })}
                      >
                        View Vehicle Details
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        className={`w-full rounded-none bg-transparent`}
                        onClick={async () => {
                          setShowVehicleAssignModal(true)
                          await loadUnassignedVehicles()
                        }}
                      >
                        Assign Vehicle
                      </Button>
                    )}
                  </CardContent>
                </Card>

                {/* Earnings */}
                <Card className="rounded-none shadow-none">
                  <CardHeader>
                    <CardTitle>Earnings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Total Earnings</span>
                      <span className="font-medium text-gray-900">{driver.earnings || '—'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">This Month</span>
                      <span className="font-medium text-gray-900">{driver.monthlyEarnings || '—'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">This Week</span>
                      <span className="font-medium text-gray-900">{driver.weeklyRides || 0} rides</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card className="rounded-none shadow-none">
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button
                      className="w-full bg-orange-600 hover:bg-orange-700 text-white rounded-none"
                      onClick={async () => {
                        // If driver has no vehicle, prompt to assign one first
                        if (!driver.vehicle) {
                          toast({ title: 'Please assign a vehicle first', description: 'Select a vehicle to assign to this driver.' })
                          setShowVehicleAssignModal(true)
                          await loadUnassignedVehicles()
                          return
                        }

                        setShowAssignModal(true)
                        try {
                          const token = localStorage.getItem('token')
                          const headers = token ? { Authorization: `Bearer ${token}` } : {}
                          const res = await axios.get(`${baseURL}/api/admin/rides`, { headers })
                          const rides = res.data?.data || []
                          // filter out assigned/completed/cancelled
                          const filtered = rides.filter((r: any) => {
                            const s = (r.status || '').toString().toLowerCase()
                            if (['driver assigned','driver-assigned','completed','cancelled'].includes(s)) return false
                            // enforce vehicle type if requested by booking
                            const requested = r.vehicleType || null
                            const driverVehicleType = driver?.vehicle?.type || null
                            if (requested && driverVehicleType) {
                              return requested.toString().toLowerCase() === driverVehicleType.toString().toLowerCase()
                            }
                            return true
                          })
                          setAvailableRides(filtered)
                        } catch (err:any) {
                          console.error('Error fetching rides for assignment', err)
                          toast({ title: 'Error', description: err.response?.data?.message || 'Failed to load rides', variant: 'destructive' })
                        }
                      }}
                    >
                      Assign Ride
                    </Button>
                    <Button variant="outline" className="w-full rounded-none bg-transparent">
                      Send Message
                    </Button>
                    <Button variant="outline" className="w-full rounded-none bg-transparent">
                      View All Rides
                    </Button>
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Suspend Driver Dialog */}
      <Dialog open={showSuspendDialog} onOpenChange={setShowSuspendDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Suspend Driver</DialogTitle>
            <DialogDescription>
              Are you sure you want to suspend {name}? Please provide a reason.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="reason">Suspension Reason</Label>
              <Textarea
                id="reason"
                placeholder="Enter reason for suspension..."
                value={suspensionReason}
                onChange={(e) => setSuspensionReason(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowSuspendDialog(false)
                setSuspensionReason("")
              }}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleSuspendDriver}
              disabled={actionLoading || !suspensionReason.trim()}
            >
              {actionLoading ? 'Suspending...' : 'Suspend Driver'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {showAssignModal && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white w-full max-w-2xl p-4 rounded">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-medium">Select a ride to assign</h3>
              <button className="text-gray-600" onClick={() => setShowAssignModal(false)}>Close</button>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {availableRides.length === 0 ? (
                <div className="p-4 text-gray-500">No available rides matching this driver's vehicle type.</div>
              ) : (
                availableRides.map((r: any) => (
                  <div key={r._id || r.id} className="p-3 border-b border-gray-100 flex justify-between items-center">
                    <div>
                      <div className="font-medium">{assignRidePrimaryLabel(r)}</div>
                      <div className="text-sm text-gray-600">{r.pickupLocation} → {r.dropoffLocation}</div>
                      {r.vehicleType && <div className="text-xs text-gray-500">Requested: {r.vehicleType}</div>}
                    </div>
                    <div className="flex gap-2">
                      <button
                        className="bg-green-600 text-white px-3 py-1 rounded"
                        onClick={async () => {
                          const ok = confirm(
                            `Assign this ${assignRidePrimaryLabel(r)} ride to ${driver.fullName || driver.name}?`
                          )
                          if (!ok) return
                          try {
                            const token = localStorage.getItem('token')
                            const headers = token ? { Authorization: `Bearer ${token}` } : {}
                            const serviceType = mapToServiceType(r.type)
                            const id = r._id || r.id
                            const url = `${baseURL}/api/driver-assignment/assign/${serviceType}/${id}/${driver._id || driver.id}`
                            const resp = await axios.post(url, {}, { headers })
                            toast({ title: 'Success', description: resp.data?.message || 'Ride assigned' })
                            setShowAssignModal(false)
                            // optional: refresh driver details
                          } catch (err:any) {
                            console.error('Assign error', err)
                            toast({ title: 'Error', description: err.response?.data?.error || 'Failed to assign ride', variant: 'destructive' })
                          }
                        }}
                      >Assign</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      {showVehicleAssignModal && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white w-full max-w-2xl p-4 rounded">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-medium">Assign a vehicle to {driver.fullName || driver.name}</h3>
              <button className="text-gray-600" onClick={() => setShowVehicleAssignModal(false)}>Close</button>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {loadingVehicles ? (
                <div className="p-4 text-gray-500">Loading vehicles...</div>
              ) : unassignedVehicles.length === 0 ? (
                <div className="p-4 text-gray-500">No unassigned vehicles available.</div>
              ) : (
                unassignedVehicles.map((v: any) => (
                  <div key={v._id || v.id} className="p-3 border-b border-gray-100 flex justify-between items-center">
                    <div>
                      <div className="font-medium">{v.make} {v.model} {v.licensePlate ? `(${v.licensePlate})` : ''}</div>
                      <div className="text-sm text-gray-600">Type: {v.type || '—'} • Color: {v.color || '—'}</div>
                      <div className="text-xs text-gray-500">Status: {v.status || '—'}</div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        className="bg-green-600 text-white px-3 py-1 rounded"
                        onClick={async () => {
                          const ok = confirm(`Assign vehicle ${v.make} ${v.model} to ${driver.fullName || driver.name}?`)
                          if (!ok) return
                          try {
                            const token = localStorage.getItem('token')
                            const headers = token ? { Authorization: `Bearer ${token}` } : {}
                            const vid = v._id || v.id
                            const did = driver._id || driver.id
                            const resp = await axios.post(`${baseURL}/api/vehicle/assign/${vid}/${did}`, {}, { headers })
                            toast({ title: 'Success', description: resp.data?.message || 'Vehicle assigned' })
                            setShowVehicleAssignModal(false)
                            // refresh driver details
                            await fetchDriver(did)
                          } catch (err:any) {
                            console.error('Vehicle assign error', err)
                            toast({ title: 'Error', description: err.response?.data?.message || 'Failed to assign vehicle', variant: 'destructive' })
                          }
                        }}
                      >Assign</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}