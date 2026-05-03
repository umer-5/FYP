// // "use client"

// // import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
// // import { Button } from "@/components/ui/button"
// // import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
// // import { Badge } from "@/components/ui/badge"
// // import { useNavigation } from "./navigation-context"
// // import { ArrowLeft, Star, Phone, DollarSign, Car, Route, CheckCircle, MessageSquare, RefreshCw, Clock, AlertCircle } from "lucide-react"
// // import { useMobile } from "../hooks/use-mobile"
// // import { useEffect, useState } from "react"
// // import axios from "axios"
// // import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
// // import { toast } from "@/components/ui/use-toast"
// // import { io } from "socket.io-client"

// // export default function RideDetailScreen() {
// //   const { goBack, screenData, navigateTo } = useNavigation()
// //   const isMobile = useMobile()
// //   const [ride, setRide] = useState<any | null>(null)
// //   const [loadingRide, setLoadingRide] = useState(true)
// //   const [rideDriverDetails, setRideDriverDetails] = useState<any | null>(null)
// //   const [assignOpen, setAssignOpen] = useState(false)
// //   const [drivers, setDrivers] = useState<any[]>([])
// //   const [driversLoading, setDriversLoading] = useState(false)
// //   const [selectedDriver, setSelectedDriver] = useState<any | null>(null)
// //   const [assigning, setAssigning] = useState(false)
// //   const [driverLocation, setDriverLocation] = useState<any>(null)
// //   const [updatedETA, setUpdatedETA] = useState<any>(null)
// //   const [deleting, setDeleting] = useState(false)

// //   const baseURL = (import.meta as any).env?.VITE_API_BASE || "http://localhost:5000"

// //   // Fetch ride details (use admin aggregator and find by id/type)
// //   useEffect(() => {
// //     const load = async () => {
// //       setLoadingRide(true)
// //       try {
// //         console.log('screenData passed to ride-detail:', screenData)
// //         console.log('Customer data in screenData:', screenData?.customer)
// //         // if screenData contains a full ride object, use it
// //         if (screenData && (screenData._id || screenData.id) && (screenData.pickupLocation || screenData.type || screenData.customer)) {
// //           setRide(screenData)
// //           console.log('Using ride from screenData:', screenData)
// //           console.log('Ride customer:', screenData.customer)
// //           // if driver id present, fetch driver details for phone/vehicle
// //           const driverId = typeof screenData.assignedDriver === 'string' 
// //             ? screenData.assignedDriver 
// //             : screenData.assignedDriver?._id
          
// //           if (driverId && typeof driverId === 'string') {
// //             try {
// //               const token = localStorage.getItem('token')
// //               const headers = token ? { Authorization: `Bearer ${token}` } : {}
// //               const dr = await axios.get(`${baseURL}/api/driver/${driverId}`, { headers })
// //               setRideDriverDetails(dr.data)
// //             } catch (e) {
// //               console.warn('Failed to load driver details for ride', e)
// //             }
// //           }
// //           return
// //         }

// //         console.log('screenData missing full ride, fetching from API')
// //         // otherwise fetch all rides and find the one matching id passed in screenData
// //         const token = localStorage.getItem('token')
// //         const headers = token ? { Authorization: `Bearer ${token}` } : {}
// //         const res = await axios.get(`${baseURL}/api/admin/rides`, { headers })
// //         console.log('Admin rides API response:', res.data)
// //         const rides = res.data?.data || []
// //         const id = screenData?.id || screenData?._id || screenData?.rideId
// //         if (!id) {
// //           setRide(null)
// //           return
// //         }
// //         const found = rides.find((r: any) => (r._id?.toString() === id?.toString()) || (r.id?.toString() === id?.toString()))
// //         if (found) {
// //           setRide(found)
// //           console.log('Found ride from API:', found)
// //           console.log('Found ride customer:', found.customer)
// //           const driverId = typeof found.assignedDriver === 'string' 
// //             ? found.assignedDriver 
// //             : found.assignedDriver?._id
          
// //           if (driverId && typeof driverId === 'string') {
// //             try {
// //               const dr = await axios.get(`${baseURL}/api/driver/${driverId}`, { headers })
// //               setRideDriverDetails(dr.data)
// //             } catch (e) {
// //               console.warn('Failed to load driver details for ride', e)
// //             }
// //           }
// //         } else {
// //           setRide(null)
// //         }
// //       } catch (err:any) {
// //         console.error('Error loading ride details', err)
// //       } finally {
// //         setLoadingRide(false)
// //       }
// //     }

// //     load()
// //   }, [screenData])

// //   // Real-time driver location tracking and ETA updates
// //   useEffect(() => {
// //     if (!ride || ride.status !== 'In Progress' || !ride.assignedDriver) return

// //     const token = localStorage.getItem('token')
// //     const socket = io(baseURL, {
// //       auth: {
// //         token: token || '',
// //       },
// //       reconnection: true,
// //       reconnectionDelay: 1000,
// //       reconnectionAttempts: 10,
// //     })

// //     socket.on('connect', () => {
// //       console.log('✅ Socket connected to ride tracking')
// //       socket.emit('joinRideTracking', { rideId: ride._id })
// //     })

// //     socket.on('driverLocation', (data: any) => {
// //       console.log('📍 Driver location update:', data)
// //       setDriverLocation(data)
// //       if (data.eta) {
// //         setUpdatedETA(data.eta)
// //       }
// //     })

// //     socket.on('rideETAUpdated', (data: any) => {
// //       console.log('⏱️ ETA updated:', data)
// //       setUpdatedETA(data.eta)
// //     })

// //     socket.on('disconnect', () => {
// //       console.log('❌ Socket disconnected')
// //     })

// //     return () => {
// //       socket.disconnect()
// //     }
// //   }, [ride, baseURL])

// //   // Fetch available drivers when dialog opens
// //   useEffect(() => {
// //     if (!assignOpen) return

// //     // const fetchDrivers = async () => {
// //     //   try {
// //     //     setDriversLoading(true)
// //     //     const token = localStorage.getItem('token')
// //     //     const headers = token ? { Authorization: `Bearer ${token}` } : {}
// //     //     const res = await axios.get(`${baseURL}/api/admin/drivers`, { headers })
// //     //     let allDrivers = res.data?.data || []
        
// //     //     // Filter by vehicle type - only show drivers whose vehicle matches the ride's vehicleType
// //     //     if (ride?.vehicleType) {
// //     //       allDrivers = allDrivers.filter((driver: any) => {
// //     //         // Check if driver has a vehicle assigned
// //     //         if (!driver.vehicle && !driver.vehicleType) {
// //     //           return false
// //     //         }
// //     //         // Compare vehicle types
// //     //         const driverVehicleType = driver.vehicle?.type || driver.vehicleType
// //     //         return driverVehicleType === ride.vehicleType
// //     //       })
// //     //     } else {
// //     //       // If no vehicleType specified in ride, only show drivers with assigned vehicles
// //     //       allDrivers = allDrivers.filter((driver: any) => driver.vehicle || driver.vehicleType)
// //     //     }
        
// //     //     setDrivers(allDrivers)
// //     //   } catch (err: any) {
// //     //     console.error('Error fetching drivers:', err)
// //     //     toast({ title: 'Error', description: 'Failed to load drivers', variant: 'destructive' })
// //     //   } finally {
// //     //     setDriversLoading(false)
// //     //   }
// //     // }
// //     const fetchDrivers = async () => {
// //       try {
// //         setDriversLoading(true)
// //         const token = localStorage.getItem('token')
// //         const headers = token ? { Authorization: `Bearer ${token}` } : {}
// //         const res = await axios.get(`${baseURL}/api/admin/drivers`, { headers })
// //         let allDrivers = res.data?.data || []
        
// //         console.log('📋 All drivers fetched:', allDrivers.length)
// //         console.log('🚗 Ride vehicle type:', ride?.vehicleType)
        
// //         // Filter by vehicle type - only show drivers whose vehicle matches the ride's vehicleType
// //         if (ride?.vehicleType) {
// //           // Normalize the ride's vehicle type for comparison
// //           const normalizedRideVehicleType = ride.vehicleType.toLowerCase().trim()
          
// //           allDrivers = allDrivers.filter((driver: any) => {
// //             // Get vehicle type from various possible locations
// //             const driverVehicleType = 
// //               driver.vehicle?.type || 
// //               driver.vehicleType || 
// //               driver.vehicle?.vehicleType ||
// //               null
            
// //             // Log each driver's vehicle info for debugging
// //             console.log(`Driver ${driver.fullName}:`, {
// //               hasVehicle: !!driver.vehicle,
// //               vehicleType: driverVehicleType,
// //               vehicleObject: driver.vehicle,
// //               directVehicleType: driver.vehicleType
// //             })
            
// //             // Skip drivers without any vehicle type
// //             if (!driverVehicleType) {
// //               console.log(`❌ Driver ${driver.fullName} - No vehicle type found`)
// //               return false
// //             }
            
// //             // Normalize driver's vehicle type for comparison (case-insensitive)
// //             const normalizedDriverVehicleType = driverVehicleType.toLowerCase().trim()
            
// //             // Compare normalized types
// //             const matches = normalizedDriverVehicleType === normalizedRideVehicleType
            
// //             console.log(`${matches ? '✅' : '❌'} Driver ${driver.fullName} - Vehicle type: "${driverVehicleType}" ${matches ? 'matches' : 'does not match'} ride type: "${ride.vehicleType}"`)
            
// //             return matches
// //           })
          
// //           console.log(`✅ Filtered drivers (matching ${ride.vehicleType}):`, allDrivers.length)
// //         } else {
// //           // If no vehicleType specified in ride, only show drivers with assigned vehicles
// //           console.log('⚠️ No vehicle type specified in ride, showing all drivers with vehicles')
// //           allDrivers = allDrivers.filter((driver: any) => {
// //             const hasVehicle = !!(driver.vehicle || driver.vehicleType)
// //             console.log(`Driver ${driver.fullName} has vehicle:`, hasVehicle)
// //             return hasVehicle
// //           })
// //         }
        
// //         console.log('📊 Final drivers to show:', allDrivers.length)
// //         setDrivers(allDrivers)
// //       } catch (err: any) {
// //         console.error('Error fetching drivers:', err)
// //         toast({ title: 'Error', description: 'Failed to load drivers', variant: 'destructive' })
// //       } finally {
// //         setDriversLoading(false)
// //       }
// //     }

// //     fetchDrivers()
// //   }, [assignOpen, ride?.vehicleType, baseURL])

// //   const handleAssignDriver = async () => {
// //     if (!selectedDriver || !ride) return

// //     setAssigning(true)
// //     try {
// //       const token = localStorage.getItem('token')
// //       const headers = token ? { Authorization: `Bearer ${token}` } : {}
      
// //       const serviceTypeMap: Record<string, string> = {
// //         'city-to-city': 'city-to-city',
// //         'airport': 'airport',
// //         'rent-a-car': 'rent-a-car',
// //       }
// //       const serviceType = serviceTypeMap[ride.type] || ride.type

// //       await axios.post(
// //         `${baseURL}/api/driver-assignment/assign/${serviceType}/${ride._id}/${selectedDriver._id}`,
// //         {},
// //         { headers }
// //       )

// //       toast({ title: 'Success', description: 'Driver assigned successfully', variant: 'default' })
// //       setAssignOpen(false)
// //       setSelectedDriver(null)
// //       // Reload ride details
// //       const updatedRes = await axios.get(`${baseURL}/api/admin/rides`, { headers })
// //       const updatedRide = updatedRes.data?.data?.find((r: any) => r._id.toString() === ride._id.toString())
// //       if (updatedRide) {
// //         setRide(updatedRide)
// //       }
// //     } catch (err: any) {
// //       console.error('Error assigning driver:', err)
// //       toast({ title: 'Error', description: err.response?.data?.message || 'Failed to assign driver', variant: 'destructive' })
// //     } finally {
// //       setAssigning(false)
// //     }
// //   }

// //   const handleDeleteRide = async () => {
// //     if (!ride || !window.confirm('Are you sure you want to delete this ride record? This action cannot be undone.')) return

// //     setDeleting(true)
// //     try {
// //       const token = localStorage.getItem('token')
// //       const headers = token ? { Authorization: `Bearer ${token}` } : {}

// //       const serviceTypeMap: Record<string, string> = {
// //         'city-to-city': 'city-to-city',
// //         'airport': 'airport',
// //         'rent-a-car': 'rent-a-car',
// //       }
// //       const serviceType = serviceTypeMap[ride.type] || ride.type

// //       await axios.delete(`${baseURL}/api/ride/${serviceType}/${ride._id}`, { headers })
// //       toast({ title: 'Success', description: 'Ride record deleted successfully', variant: 'default' })
// //       goBack()
// //     } catch (err: any) {
// //       console.error('Error deleting ride:', err)
// //       toast({ title: 'Error', description: err.response?.data?.message || 'Failed to delete ride record', variant: 'destructive' })
// //     } finally {
// //       setDeleting(false)
// //     }
// //   }

// //   // show loading / not found before rendering derived values
// //   if (loadingRide) {
// //     return (
// //       <div className="min-h-screen bg-gray-50 p-8 text-center">
// //         <p className="text-gray-600">Loading ride...</p>
// //       </div>
// //     )
// //   }

// //   if (!ride) {
// //     return (
// //       <div className="min-h-screen bg-gray-50 p-8 text-center">
// //         <p className="text-gray-600">Ride not found</p>
// //       </div>
// //     )
// //   }

// //   // Derived display values from ride object
// //   const rideId = ride?._id || ride?.id || ''
// //   const rideStatus = ride?.status || 'Unknown'
// //   const rideDate = ride?.bookingDateTime || ride?.departureDateTime || ride?.createdAt || null
// //   const pickupAddress = ride?.pickupLocation || ride?.originCity || ride?.pickup?.address || '—'
// //   const dropoffAddress = ride?.dropoffLocation || ride?.destinationCity || ride?.dropoff?.address || '—'
// //   const rideDistance = ride?.distance || '—'
// //   const rideDuration = updatedETA?.durationText || ride?.duration || '—'
// //   const fareTotal = ride?.finalFare ?? ride?.totalFare ?? null
// //   const isRideInProgress = rideStatus === 'In Progress'
// //   const isTrackingAvailable = isRideInProgress && ride?.assignedDriver
  
// //   // Get customer data - use _originalCustomer if available (from dashboard transform), otherwise use customer
// //   const originalCustomerData = ride?._originalCustomer || ride?.customer
// //   const customerName = originalCustomerData?.fullName || originalCustomerData?.name || 'Customer'
// //   const customerAvatar = originalCustomerData?.picture || originalCustomerData?.avatar || '/placeholder.svg'
// //   const customerObj = originalCustomerData || null
// //   const customerPhone = originalCustomerData?.phoneNumber || originalCustomerData?.phone || null
  
// //   // Get driver data - use _originalDriver if available, otherwise use assignedDriver
// //   const originalDriverData = ride?._originalDriver || ride?.assignedDriver
// //   // Check if driver is actually assigned (has a valid ID and name)
// //   const isDriverAssigned = originalDriverData && (originalDriverData._id || originalDriverData.fullName || originalDriverData.name)
// //   const assignedDriver = isDriverAssigned ? originalDriverData : null

// //   return (
// //     <div className="min-h-screen bg-gray-50">
// //       {/* Header */}
// //       <div className="bg-white border-b border-gray-200 px-4 md:px-8 py-4">
// //         <div className="flex items-center gap-4">
// //           <Button variant="ghost" size="sm" onClick={goBack} className="rounded-none">
// //             <ArrowLeft className="w-4 h-4 mr-2" />
// //             Back
// //           </Button>
// //           <div>
// //             <h1 className="text-xl md:text-2xl font-bold text-gray-900">Ride {rideId}</h1>
// //             <div className="flex items-center gap-4">
// //               <Badge
// //                 className={
// //                   rideStatus === "Completed"
// //                     ? "bg-green-100 text-green-800 rounded-none"
// //                     : rideStatus === "In Progress"
// //                       ? "bg-blue-100 text-blue-800 rounded-none"
// //                       : "bg-orange-100 text-orange-800 rounded-none"
// //                 }
// //               >
// //                 {rideStatus}
// //               </Badge>
// //               <span className="text-sm text-gray-600">
// //                 {rideDate ? new Date(rideDate).toLocaleString() : '—'} • {rideDuration}
// //               </span>
// //             </div>
// //           </div>
// //           <div className="ml-auto flex gap-2">
// //             <Button variant="outline" className="rounded-none bg-transparent">
// //               <MessageSquare className="w-4 h-4 mr-2" />
// //               Contact Support
// //             </Button>
// //             <Button variant="outline" className="rounded-none bg-transparent">
// //               <RefreshCw className="w-4 h-4 mr-2" />
// //               Refund
// //             </Button>
// //           </div>
// //         </div>
// //       </div>

// //       <div className="p-4 md:p-8">
// //         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
// //           {/* Left Column - Main Details */}
// //           <div className="lg:col-span-2 space-y-6">
// //             {/* Route Information */}
// //             <Card className="rounded-none shadow-none">
// //               <CardHeader>
// //                 <CardTitle>Route Details</CardTitle>
// //               </CardHeader>
// //               <CardContent>
// //                 <div className="space-y-6">
// //                   {/* Pickup */}
// //                   <div className="flex items-start gap-4">
// //                     <div className="w-3 h-3 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
// //                     <div className="flex-1">
// //                       <p className="font-medium text-gray-900">Pickup Location</p>
// //                       <p className="text-gray-600 mt-1">{pickupAddress}</p>
// //                       <p className="text-sm text-gray-500 mt-1">{rideDate ? new Date(rideDate).toLocaleString() : '—'}</p>
// //                     </div>
// //                   </div>

// //                   {/* Route Line */}
// //                   <div className="flex items-center gap-4 ml-1">
// //                     <div className="w-1 h-8 bg-gray-300"></div>
// //                     <div className="flex items-center gap-2 text-sm text-gray-500">
// //                       <Route className="w-4 h-4" />
// //                       <span>
// //                         {rideDistance} • {rideDuration}
// //                       </span>
// //                     </div>
// //                   </div>

// //                   {/* Dropoff */}
// //                   <div className="flex items-start gap-4">
// //                     <div className="w-3 h-3 bg-red-500 rounded-full mt-2 flex-shrink-0"></div>
// //                     <div className="flex-1">
// //                       <p className="font-medium text-gray-900">Dropoff Location</p>
// //                       <p className="text-gray-600 mt-1">{dropoffAddress}</p>
// //                       <p className="text-sm text-gray-500 mt-1">{rideDate ? new Date(rideDate).toLocaleString() : '—'}</p>
// //                     </div>
// //                   </div>
// //                 </div>
// //               </CardContent>
// //             </Card>

// //             {/* Participants */}
// //             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
// //               {/* Driver or Ride Status */}
// //               <Card className="rounded-none shadow-none">
// //                 <CardHeader>
// //                   <CardTitle>{rideStatus === 'Cancel' || rideStatus === 'Cancelled' ? 'Ride Status' : 'Driver'}</CardTitle>
// //                 </CardHeader>
// //                 <CardContent>
// //                   {rideStatus === 'Cancel' || rideStatus === 'Cancelled' ? (
// //                     <div className="text-sm text-gray-500 flex flex-col gap-3">
// //                       <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded">
// //                         <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
// //                         <p className="text-red-700 font-medium">This ride has been cancelled</p>
// //                       </div>
// //                       <p className="text-sm text-gray-600">You can clear this record from the system.</p>
// //                       <Button
// //                         className="w-full bg-red-600 hover:bg-red-700 text-white rounded-none mt-2"
// //                         onClick={handleDeleteRide}
// //                         disabled={deleting}
// //                       >
// //                         {deleting ? 'Deleting...' : 'Clear Record / Delete Ride'}
// //                       </Button>
// //                     </div>
// //                   ) : assignedDriver ? (
// //                     <div
// //                       className="flex items-center gap-3 p-2 -m-2 rounded"
// //                       onClick={() => {
// //                         if (assignedDriver?._id) navigateTo("driver-detail", { id: assignedDriver._id })
// //                       }}
// //                     >
// //                       <Avatar className="w-12 h-12">
// //                         <AvatarImage src={assignedDriver?.picture || '/placeholder.svg'} className="rounded-full" />
// //                         <AvatarFallback className="rounded-full">
// //                           {(assignedDriver?.fullName || assignedDriver?.name || rideDriverDetails?.fullName || 'D')
// //                             .toString()
// //                             .split(" ")
// //                             .map((n: string) => n[0])
// //                             .join("")}
// //                         </AvatarFallback>
// //                       </Avatar>
// //                       <div className="flex-1">
// //                         <p className="font-medium text-gray-900">{rideDriverDetails?.fullName || assignedDriver?.fullName || assignedDriver?.name || 'Driver'}</p>
// //                         {rideDriverDetails?.rating && (
// //                           <div className="flex items-center gap-1 mt-1">
// //                             <Star className="w-4 h-4 text-yellow-500 fill-current" />
// //                             <span className="text-sm text-gray-600">{rideDriverDetails.rating}</span>
// //                           </div>
// //                         )}
// //                       </div>
// //                     </div>
// //                   ) : (
// //                     <div className="text-sm text-gray-500 flex flex-col gap-2">
// //                       <div>No driver assigned</div>
// //                       <Button
// //                         variant="outline"
// //                         className="rounded-none bg-transparent"
// //                         onClick={() => setAssignOpen(true)}
// //                       >
// //                         Assign Driver
// //                       </Button>

// //                       <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
// //                         <DialogContent>
// //                           <DialogHeader>
// //                             <DialogTitle>Assign Driver</DialogTitle>
// //                           </DialogHeader>
// //                           <div className="w-full space-y-4">
// //                             {driversLoading ? (
// //                               <p className="text-sm text-gray-600">Loading drivers...</p>
// //                             ) : drivers.length === 0 ? (
// //                               <p className="text-sm text-gray-600">No available drivers with {ride?.vehicleType || 'matching'} vehicle type</p>
// //                             ) : (
// //                               <>
// //                                 <div className="space-y-2 max-h-64 overflow-y-auto">
// //                                   {drivers.map((driver: any) => (
// //                                     <div
// //                                       key={driver._id}
// //                                       onClick={() => setSelectedDriver(driver)}
// //                                       className={`p-3 border rounded cursor-pointer transition-all ${
// //                                         selectedDriver?._id === driver._id
// //                                           ? 'border-blue-600 bg-blue-50'
// //                                           : 'border-gray-200 hover:border-gray-400'
// //                                       }`}
// //                                     >
// //                                       <div className="flex items-center gap-3">
// //                                         <Avatar className="w-10 h-10">
// //                                           <AvatarImage src={driver.picture || '/placeholder.svg'} />
// //                                           <AvatarFallback>
// //                                             {driver.fullName
// //                                               .split(' ')
// //                                               .map((n: string) => n[0])
// //                                               .join('')}
// //                                           </AvatarFallback>
// //                                         </Avatar>
// //                                         <div className="flex-1">
// //                                           <p className="font-medium text-sm text-gray-900">{driver.fullName}</p>
// //                                           <p className="text-xs text-gray-600">{driver.phoneNumber}</p>
// //                                           {driver.vehicle && (
// //                                             <p className="text-xs text-gray-600">
// //                                               {driver.vehicle.make} {driver.vehicle.model}
// //                                             </p>
// //                                           )}
// //                                         </div>
// //                                         {selectedDriver?._id === driver._id && (
// //                                           <CheckCircle className="w-5 h-5 text-blue-600" />
// //                                         )}
// //                                       </div>
// //                                     </div>
// //                                   ))}
// //                                 </div>
// //                                 <div className="flex gap-2 pt-4">
// //                                   <Button
// //                                     variant="outline"
// //                                     className="rounded-none bg-transparent flex-1"
// //                                     onClick={() => {
// //                                       setAssignOpen(false)
// //                                       setSelectedDriver(null)
// //                                     }}
// //                                   >
// //                                     Cancel
// //                                   </Button>
// //                                   <Button
// //                                     className="rounded-none bg-blue-600 hover:bg-blue-700 text-white flex-1"
// //                                     onClick={handleAssignDriver}
// //                                     disabled={!selectedDriver || assigning}
// //                                   >
// //                                     {assigning ? 'Assigning...' : 'Assign'}
// //                                   </Button>
// //                                 </div>
// //                               </>
// //                             )}
// //                           </div>
// //                         </DialogContent>
// //                       </Dialog>
// //                     </div>
// //                   )}
// //                   {assignedDriver && rideStatus !== 'Cancel' && rideStatus !== 'Cancelled' && (
// //                     <div className="mt-4 space-y-2">
// //                       {(rideDriverDetails?.phoneNumber || assignedDriver?.phoneNumber) && (
// //                         <div className="flex items-center gap-2">
// //                           <Phone className="w-4 h-4 text-gray-400" />
// //                           <span className="text-sm text-gray-600">{rideDriverDetails?.phoneNumber || assignedDriver?.phoneNumber}</span>
// //                         </div>
// //                       )}
// //                       {(rideDriverDetails?.vehicle || assignedDriver?.vehicle || assignedDriver?.vehicleSnapshot) && (
// //                         <div className="flex items-center gap-2">
// //                           <Car className="w-4 h-4 text-gray-400" />
// //                           <span className="text-sm text-gray-600">
// //                             {rideDriverDetails?.vehicle ? `${rideDriverDetails.vehicle.make || ''} ${rideDriverDetails.vehicle.model || ''} ${rideDriverDetails.vehicle.licensePlate ? `(${rideDriverDetails.vehicle.licensePlate})` : ''}` : assignedDriver?.vehicle ? `${assignedDriver.vehicle.make || ''} ${assignedDriver.vehicle.model || ''} ${assignedDriver.vehicle.licensePlate ? `(${assignedDriver.vehicle.licensePlate})` : ''}` : `${assignedDriver?.vehicleSnapshot?.make || ''} ${assignedDriver?.vehicleSnapshot?.model || ''} ${assignedDriver?.vehicleSnapshot?.plateNumber ? `(${assignedDriver.vehicleSnapshot.plateNumber})` : ''}`}
// //                           </span>
// //                         </div>
// //                       )}
// //                     </div>
// //                   )}
// //                 </CardContent>
// //               </Card>

// //               {/* Customer */}
// //               <Card className="rounded-none shadow-none">
// //                 <CardHeader>
// //                   <CardTitle>Customer</CardTitle>
// //                 </CardHeader>
// //                 <CardContent>
// //                   {customerObj ? (
// //                     <div
// //                       className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 p-2 -m-2 rounded"
// //                       onClick={() => {
// //                         if (customerObj?._id) navigateTo('customer-detail', { id: customerObj._id })
// //                       }}
// //                     >
// //                       <Avatar className="w-12 h-12">
// //                         <AvatarImage src={customerAvatar || '/placeholder.svg'} className="rounded-full" />
// //                         <AvatarFallback className="rounded-full">
// //                           {customerName
// //                             .toString()
// //                             .split(' ')
// //                             .map((n: string) => n[0])
// //                             .join('')}
// //                         </AvatarFallback>
// //                       </Avatar>
// //                       <div className="flex-1">
// //                         <p className="font-medium text-gray-900">{customerName}</p>
// //                         {originalCustomerData?.rating && (
// //                           <div className="flex items-center gap-1 mt-1">
// //                             <Star className="w-4 h-4 text-yellow-500 fill-current" />
// //                             <span className="text-sm text-gray-600">{originalCustomerData.rating}</span>
// //                           </div>
// //                         )}
// //                       </div>
// //                     </div>
// //                   ) : (
// //                     <p className="text-sm text-gray-500">No customer information available</p>
// //                   )}
// //                   <div className="mt-4 space-y-2">
// //                     {customerPhone && (
// //                       <div className="flex items-center gap-2">
// //                         <Phone className="w-4 h-4 text-gray-400" />
// //                         <span className="text-sm text-gray-600">{customerPhone}</span>
// //                       </div>
// //                     )}
// //                   </div>
// //                 </CardContent>
// //               </Card>
// //             </div>

// //             {/* Timeline */}
// //             <Card className="rounded-none shadow-none">
// //               <CardHeader>
// //                 <CardTitle className="flex items-center gap-2">
// //                   <Clock className="w-5 h-5" />
// //                   Ride Timeline
// //                 </CardTitle>
// //               </CardHeader>
// //               <CardContent>
// //                 <div className="space-y-4">
// //                   {ride.timeline && ride.timeline.length > 0 ? (
// //                     ride.timeline.map((event: any, index: number) => (
// //                       <div key={index} className="flex items-center gap-4">
// //                         <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
// //                           <CheckCircle className="w-4 h-4 text-green-600" />
// //                         </div>
// //                         <div className="flex-1">
// //                           <p className="font-medium text-gray-900">{event.event}</p>
// //                           <p className="text-sm text-gray-500">
// //                             {event.timestamp ? new Date(event.timestamp).toLocaleString() : 'Time not available'}
// //                           </p>
// //                         </div>
// //                       </div>
// //                     ))
// //                   ) : (
// //                     <div className="p-4 text-gray-500">No timeline available for this ride.</div>
// //                   )}
// //                 </div>
// //               </CardContent>
// //             </Card>

// //             {/* Notes */}
// //             {ride.notes && (
// //               <Card className="rounded-none shadow-none">
// //                 <CardHeader>
// //                   <CardTitle>Ride Notes</CardTitle>
// //                 </CardHeader>
// //                 <CardContent>
// //                   <p className="text-gray-700">{ride.notes}</p>
// //                 </CardContent>
// //               </Card>
// //             )}
// //           </div>

// //           {/* Right Column - Fare and Ratings */}
// //           <div className="space-y-6">
// //             {/* Fare Breakdown */}
// //             <Card className="rounded-none shadow-none">
// //               <CardHeader>
// //                 <CardTitle>Fare Breakdown</CardTitle>
// //               </CardHeader>
// //               <CardContent className="space-y-3">
// //                 {fareTotal !== null ? (
// //                   <div>
// //                     <div className="flex items-center justify-between">
// //                       <span className="font-medium text-gray-900">Total</span>
// //                       <span className="font-bold text-gray-900 text-lg">{typeof fareTotal === 'number' ? `$${fareTotal}` : fareTotal}</span>
// //                     </div>
// //                     {ride.payment && (
// //                       <div className="text-sm text-gray-600 mt-2">Payment record: {ride.payment?.method || JSON.stringify(ride.payment)}</div>
// //                     )}
// //                   </div>
// //                 ) : (
// //                   <div className="p-4 text-gray-500">No fare information available.</div>
// //                 )}
// //               </CardContent>
// //             </Card>

// //             {/* Payment Information */}
// //             <Card className="rounded-none shadow-none">
// //               <CardHeader>
// //                 <CardTitle>Payment Details</CardTitle>
// //               </CardHeader>
// //               <CardContent className="space-y-3">
// //                 <div className="flex items-center justify-between">
// //                   <span className="text-gray-600">Method:</span>
// //                   <span className="text-gray-900 font-medium">{ride.payment?.method || 'Not specified'}</span>
// //                 </div>
// //                 <div className="flex items-center justify-between">
// //                   <span className="text-gray-600">Amount:</span>
// //                   <span className="text-gray-900 font-medium">${ride.payment?.amount || 0}</span>
// //                 </div>
// //                 <div className="flex items-center justify-between">
// //                   <span className="text-gray-600">Status:</span>
// //                   <Badge
// //                     className={
// //                       ride.payment?.status === 'Paid' || ride.payment?.status === 'paid'
// //                         ? 'bg-green-100 text-green-800'
// //                         : ride.payment?.status === 'Pending' || ride.payment?.status === 'pending'
// //                           ? 'bg-yellow-100 text-yellow-800'
// //                           : 'bg-red-100 text-red-800'
// //                     }
// //                   >
// //                     {ride.payment?.status || 'Unknown'}
// //                   </Badge>
// //                 </div>
// //               </CardContent>
// //             </Card>

// //             {/* Ratings (if available) */}
// //             {(ride.rideRating || ride.driverRating || ride.customerRating) && (
// //               <Card className="rounded-none shadow-none">
// //                 <CardHeader>
// //                   <CardTitle>Ratings</CardTitle>
// //                 </CardHeader>
// //                 <CardContent className="space-y-4">
// //                   {ride.rideRating && (
// //                     <div className="flex items-center justify-between">
// //                       <span className="text-gray-600">Overall Ride</span>
// //                       <div className="flex items-center gap-1">
// //                         <Star className="w-4 h-4 text-yellow-500 fill-current" />
// //                         <span className="font-medium text-gray-900">{ride.rideRating}</span>
// //                       </div>
// //                     </div>
// //                   )}
// //                   {ride.driverRating && (
// //                     <div className="flex items-center justify-between">
// //                       <span className="text-gray-600">Driver Rating</span>
// //                       <div className="flex items-center gap-1">
// //                         <Star className="w-4 h-4 text-yellow-500 fill-current" />
// //                         <span className="font-medium text-gray-900">{ride.driverRating}</span>
// //                       </div>
// //                     </div>
// //                   )}
// //                   {ride.customerRating && (
// //                     <div className="flex items-center justify-between">
// //                       <span className="text-gray-600">Customer Rating</span>
// //                       <div className="flex items-center gap-1">
// //                         <Star className="w-4 h-4 text-yellow-500 fill-current" />
// //                         <span className="font-medium text-gray-900">{ride.customerRating}</span>
// //                       </div>
// //                     </div>
// //                   )}
// //                 </CardContent>
// //               </Card>
// //             )}

// //             {/* Quick Actions */}
// //             <Card className="rounded-none shadow-none">
// //               <CardHeader>
// //                 <CardTitle>Actions</CardTitle>
// //               </CardHeader>
// //               <CardContent className="space-y-3">
// //                 <Button 
// //                   className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-none disabled:opacity-50 disabled:cursor-not-allowed"
// //                   onClick={() => {
// //                     window.open(`/track/booking/${rideId}`, '_blank')
// //                   }}
// //                   disabled={!isTrackingAvailable}
// //                   title={!isTrackingAvailable ? 'Tracking available only when ride is in progress' : 'Click to track ride in real-time'}
// //                 >
// //                   Track Ride Live
// //                 </Button>
// //                 <Button className="w-full bg-orange-600 hover:bg-orange-700 text-white rounded-none">
// //                   Generate Invoice
// //                 </Button>
// //                 <Button variant="outline" className="w-full rounded-none bg-transparent">
// //                   Contact Driver
// //                 </Button>
// //                 <Button variant="outline" className="w-full rounded-none bg-transparent">
// //                   Contact Customer
// //                 </Button>
// //                 <Button variant="outline" className="w-full rounded-none bg-transparent text-red-600 border-red-200">
// //                   Report Issue
// //                 </Button>
// //               </CardContent>
// //             </Card>
// //           </div>
// //         </div>
// //       </div>
// //     </div>
// //   )
// // }






// "use client"

// import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
// import { Button } from "@/components/ui/button"
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
// import { Badge } from "@/components/ui/badge"
// import { useNavigation } from "./navigation-context"
// import { ArrowLeft, Star, Phone, DollarSign, Car, Route, CheckCircle, MessageSquare, RefreshCw, Clock, AlertCircle, UserX } from "lucide-react"
// import { useMobile } from "../hooks/use-mobile"
// import { useEffect, useState } from "react"
// import axios from "axios"
// import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
// import { toast } from "@/components/ui/use-toast"
// import { io } from "socket.io-client"

// export default function RideDetailScreen() {
//   const { goBack, screenData, navigateTo } = useNavigation()
//   const isMobile = useMobile()
//   const [ride, setRide] = useState<any | null>(null)
//   const [loadingRide, setLoadingRide] = useState(true)
//   const [rideDriverDetails, setRideDriverDetails] = useState<any | null>(null)
//   const [assignOpen, setAssignOpen] = useState(false)
//   const [drivers, setDrivers] = useState<any[]>([])
//   const [driversLoading, setDriversLoading] = useState(false)
//   const [selectedDriver, setSelectedDriver] = useState<any | null>(null)
//   const [assigning, setAssigning] = useState(false)
//   const [driverLocation, setDriverLocation] = useState<any>(null)
//   const [updatedETA, setUpdatedETA] = useState<any>(null)
//   const [deleting, setDeleting] = useState(false)
//   const [reassignOpen, setReassignOpen] = useState(false)
//   const [reassigning, setReassigning] = useState(false)

//   const baseURL = (import.meta as any).env?.VITE_API_BASE || "http://localhost:5000"

//   // Fetch ride details (use admin aggregator and find by id/type)
//   useEffect(() => {
//     const load = async () => {
//       setLoadingRide(true)
//       try {
//         console.log('screenData passed to ride-detail:', screenData)
//         console.log('Customer data in screenData:', screenData?.customer)
//         // if screenData contains a full ride object, use it
//         if (screenData && (screenData._id || screenData.id) && (screenData.pickupLocation || screenData.type || screenData.customer)) {
//           setRide(screenData)
//           console.log('Using ride from screenData:', screenData)
//           console.log('Ride customer:', screenData.customer)
//           // if driver id present, fetch driver details for phone/vehicle
//           const driverId = typeof screenData.assignedDriver === 'string' 
//             ? screenData.assignedDriver 
//             : screenData.assignedDriver?._id
          
//           if (driverId && typeof driverId === 'string') {
//             try {
//               const token = localStorage.getItem('token')
//               const headers = token ? { Authorization: `Bearer ${token}` } : {}
//               const dr = await axios.get(`${baseURL}/api/driver/${driverId}`, { headers })
//               setRideDriverDetails(dr.data)
//             } catch (e) {
//               console.warn('Failed to load driver details for ride', e)
//             }
//           }
//           return
//         }

//         console.log('screenData missing full ride, fetching from API')
//         // otherwise fetch all rides and find the one matching id passed in screenData
//         const token = localStorage.getItem('token')
//         const headers = token ? { Authorization: `Bearer ${token}` } : {}
//         const res = await axios.get(`${baseURL}/api/admin/rides`, { headers })
//         console.log('Admin rides API response:', res.data)
//         const rides = res.data?.data || []
//         const id = screenData?.id || screenData?._id || screenData?.rideId
//         if (!id) {
//           setRide(null)
//           return
//         }
//         const found = rides.find((r: any) => (r._id?.toString() === id?.toString()) || (r.id?.toString() === id?.toString()))
//         if (found) {
//           setRide(found)
//           console.log('Found ride from API:', found)
//           console.log('Found ride customer:', found.customer)
//           const driverId = typeof found.assignedDriver === 'string' 
//             ? found.assignedDriver 
//             : found.assignedDriver?._id
          
//           if (driverId && typeof driverId === 'string') {
//             try {
//               const dr = await axios.get(`${baseURL}/api/driver/${driverId}`, { headers })
//               setRideDriverDetails(dr.data)
//             } catch (e) {
//               console.warn('Failed to load driver details for ride', e)
//             }
//           }
//         } else {
//           setRide(null)
//         }
//       } catch (err:any) {
//         console.error('Error loading ride details', err)
//       } finally {
//         setLoadingRide(false)
//       }
//     }

//     load()
//   }, [screenData])

//   // Real-time driver location tracking and ETA updates
//   useEffect(() => {
//     if (!ride || ride.status !== 'in-progress' || !ride.assignedDriver) return

//     const token = localStorage.getItem('token')
//     const socket = io(baseURL, {
//       auth: {
//         token: token || '',
//       },
//       reconnection: true,
//       reconnectionDelay: 1000,
//       reconnectionAttempts: 10,
//     })

//     socket.on('connect', () => {
//       console.log('✅ Socket connected to ride tracking')
//       socket.emit('joinRideTracking', { rideId: ride._id })
//     })

//     socket.on('driverLocation', (data: any) => {
//       console.log('📍 Driver location update:', data)
//       setDriverLocation(data)
//       if (data.eta) {
//         setUpdatedETA(data.eta)
//       }
//     })

//     socket.on('rideETAUpdated', (data: any) => {
//       console.log('⏱️ ETA updated:', data)
//       setUpdatedETA(data.eta)
//     })

//     socket.on('disconnect', () => {
//       console.log('❌ Socket disconnected')
//     })

//     return () => {
//       socket.disconnect()
//     }
//   }, [ride, baseURL])

//   // Fetch available drivers when dialog opens (for both assign and reassign)
//   useEffect(() => {
//     if (!assignOpen && !reassignOpen) return

//     const fetchDrivers = async () => {
//       try {
//         setDriversLoading(true)
//         const token = localStorage.getItem('token')
//         const headers = token ? { Authorization: `Bearer ${token}` } : {}
//         const res = await axios.get(`${baseURL}/api/admin/drivers`, { headers })
//         let allDrivers = res.data?.data || []
        
//         console.log('📋 All drivers fetched:', allDrivers.length)
//         console.log('🚗 Ride vehicle type:', ride?.vehicleType)
        
//         // Filter by vehicle type - only show drivers whose vehicle matches the ride's vehicleType
//         if (ride?.vehicleType) {
//           // Normalize the ride's vehicle type for comparison
//           const normalizedRideVehicleType = ride.vehicleType.toLowerCase().trim()
          
//           allDrivers = allDrivers.filter((driver: any) => {
//             // Get vehicle type from various possible locations
//             const driverVehicleType = 
//               driver.vehicle?.type || 
//               driver.vehicleType || 
//               driver.vehicle?.vehicleType ||
//               null
            
//             // Log each driver's vehicle info for debugging
//             console.log(`Driver ${driver.fullName}:`, {
//               hasVehicle: !!driver.vehicle,
//               vehicleType: driverVehicleType,
//               vehicleObject: driver.vehicle,
//               directVehicleType: driver.vehicleType
//             })
            
//             // Skip drivers without any vehicle type
//             if (!driverVehicleType) {
//               console.log(`❌ Driver ${driver.fullName} - No vehicle type found`)
//               return false
//             }
            
//             // Normalize driver's vehicle type for comparison (case-insensitive)
//             const normalizedDriverVehicleType = driverVehicleType.toLowerCase().trim()
            
//             // Compare normalized types
//             const matches = normalizedDriverVehicleType === normalizedRideVehicleType
            
//             console.log(`${matches ? '✅' : '❌'} Driver ${driver.fullName} - Vehicle type: "${driverVehicleType}" ${matches ? 'matches' : 'does not match'} ride type: "${ride.vehicleType}"`)
            
//             return matches
//           })
          
//           console.log(`✅ Filtered drivers (matching ${ride.vehicleType}):`, allDrivers.length)
//         } else {
//           // If no vehicleType specified in ride, only show drivers with assigned vehicles
//           console.log('⚠️ No vehicle type specified in ride, showing all drivers with vehicles')
//           allDrivers = allDrivers.filter((driver: any) => {
//             const hasVehicle = !!(driver.vehicle || driver.vehicleType)
//             console.log(`Driver ${driver.fullName} has vehicle:`, hasVehicle)
//             return hasVehicle
//           })
//         }
        
//         // For reassignment, filter out the currently assigned driver
//         if (reassignOpen && ride?.assignedDriver) {
//           const currentDriverId = typeof ride.assignedDriver === 'string' 
//             ? ride.assignedDriver 
//             : ride.assignedDriver?._id
          
//           allDrivers = allDrivers.filter((driver: any) => 
//             driver._id.toString() !== currentDriverId?.toString()
//           )
//           console.log(`🔄 Filtered out current driver, ${allDrivers.length} drivers remaining`)
//         }
        
//         console.log('📊 Final drivers to show:', allDrivers.length)
//         setDrivers(allDrivers)
//       } catch (err: any) {
//         console.error('Error fetching drivers:', err)
//         toast({ title: 'Error', description: 'Failed to load drivers', variant: 'destructive' })
//       } finally {
//         setDriversLoading(false)
//       }
//     }

//     fetchDrivers()
//   }, [assignOpen, reassignOpen, ride?.vehicleType, ride?.assignedDriver, baseURL])

//   const handleAssignDriver = async () => {
//     if (!selectedDriver || !ride) return

//     setAssigning(true)
//     try {
//       const token = localStorage.getItem('token')
//       const headers = token ? { Authorization: `Bearer ${token}` } : {}
      
//       const serviceTypeMap: Record<string, string> = {
//         'city-to-city': 'city-to-city',
//         'airport': 'airport',
//         'rent-a-car': 'rent-a-car',
//       }
//       const serviceType = serviceTypeMap[ride.type] || ride.type

//       await axios.post(
//         `${baseURL}/api/driver-assignment/assign/${serviceType}/${ride._id}/${selectedDriver._id}`,
//         {},
//         { headers }
//       )

//       toast({ title: 'Success', description: 'Driver assigned successfully', variant: 'default' })
//       setAssignOpen(false)
//       setSelectedDriver(null)
//       // Reload ride details
//       const updatedRes = await axios.get(`${baseURL}/api/admin/rides`, { headers })
//       const updatedRide = updatedRes.data?.data?.find((r: any) => r._id.toString() === ride._id.toString())
//       if (updatedRide) {
//         setRide(updatedRide)
//         // Fetch new driver details
//         const driverId = typeof updatedRide.assignedDriver === 'string' 
//           ? updatedRide.assignedDriver 
//           : updatedRide.assignedDriver?._id
        
//         if (driverId) {
//           try {
//             const dr = await axios.get(`${baseURL}/api/driver/${driverId}`, { headers })
//             setRideDriverDetails(dr.data)
//           } catch (e) {
//             console.warn('Failed to load new driver details', e)
//           }
//         }
//       }
//     } catch (err: any) {
//       console.error('Error assigning driver:', err)
//       toast({ title: 'Error', description: err.response?.data?.message || 'Failed to assign driver', variant: 'destructive' })
//     } finally {
//       setAssigning(false)
//     }
//   }

//   const handleReassignDriver = async () => {
//     if (!selectedDriver || !ride) return

//     setReassigning(true)
//     try {
//       const token = localStorage.getItem('token')
//       const headers = token ? { Authorization: `Bearer ${token}` } : {}
      
//       const serviceTypeMap: Record<string, string> = {
//         'city-to-city': 'city-to-city',
//         'airport': 'airport',
//         'rent-a-car': 'rent-a-car',
//       }
//       const serviceType = serviceTypeMap[ride.type] || ride.type

//       await axios.post(
//         `${baseURL}/api/driver-assignment/reassign/${serviceType}/${ride._id}/${selectedDriver._id}`,
//         {},
//         { headers }
//       )

//       toast({ title: 'Success', description: 'Driver reassigned successfully', variant: 'default' })
//       setReassignOpen(false)
//       setSelectedDriver(null)
//       // Reload ride details
//       const updatedRes = await axios.get(`${baseURL}/api/admin/rides`, { headers })
//       const updatedRide = updatedRes.data?.data?.find((r: any) => r._id.toString() === ride._id.toString())
//       if (updatedRide) {
//         setRide(updatedRide)
//         // Fetch new driver details
//         const driverId = typeof updatedRide.assignedDriver === 'string' 
//           ? updatedRide.assignedDriver 
//           : updatedRide.assignedDriver?._id
        
//         if (driverId) {
//           try {
//             const dr = await axios.get(`${baseURL}/api/driver/${driverId}`, { headers })
//             setRideDriverDetails(dr.data)
//           } catch (e) {
//             console.warn('Failed to load new driver details', e)
//           }
//         }
//       }
//     } catch (err: any) {
//       console.error('Error reassigning driver:', err)
//       toast({ title: 'Error', description: err.response?.data?.message || 'Failed to reassign driver', variant: 'destructive' })
//     } finally {
//       setReassigning(false)
//     }
//   }

//   const handleDeleteRide = async () => {
//     if (!ride || !window.confirm('Are you sure you want to delete this ride record? This action cannot be undone.')) return

//     setDeleting(true)
//     try {
//       const token = localStorage.getItem('token')
//       const headers = token ? { Authorization: `Bearer ${token}` } : {}

//       const serviceTypeMap: Record<string, string> = {
//         'city-to-city': 'city-to-city',
//         'airport': 'airport',
//         'rent-a-car': 'rent-a-car',
//       }
//       const serviceType = serviceTypeMap[ride.type] || ride.type

//       await axios.delete(`${baseURL}/api/ride/${serviceType}/${ride._id}`, { headers })
//       toast({ title: 'Success', description: 'Ride record deleted successfully', variant: 'default' })
//       goBack()
//     } catch (err: any) {
//       console.error('Error deleting ride:', err)
//       toast({ title: 'Error', description: err.response?.data?.message || 'Failed to delete ride record', variant: 'destructive' })
//     } finally {
//       setDeleting(false)
//     }
//   }

//   // show loading / not found before rendering derived values
//   if (loadingRide) {
//     return (
//       <div className="min-h-screen bg-gray-50 p-8 text-center">
//         <p className="text-gray-600">Loading ride...</p>
//       </div>
//     )
//   }

//   if (!ride) {
//     return (
//       <div className="min-h-screen bg-gray-50 p-8 text-center">
//         <p className="text-gray-600">Ride not found</p>
//       </div>
//     )
//   }

//   // Derived display values from ride object
//   const rideId = ride?._id || ride?.id || ''
//   const rideStatus = ride?.status || 'Unknown'
//   const rideDate = ride?.bookingDateTime || ride?.departureDateTime || ride?.createdAt || null
//   const pickupAddress = ride?.pickupLocation || ride?.originCity || ride?.pickup?.address || '—'
//   const dropoffAddress = ride?.dropoffLocation || ride?.destinationCity || ride?.dropoff?.address || '—'
//   const rideDistance = ride?.distance || '—'
//   const rideDuration = updatedETA?.durationText || ride?.duration || '—'
//   const fareTotal = ride?.finalFare ?? ride?.totalFare ?? null
//   const isRideInProgress = rideStatus === 'in-progress' || rideStatus === 'In Progress'
//   const isTrackingAvailable = isRideInProgress && ride?.assignedDriver
  
//   // Get customer data - use _originalCustomer if available (from dashboard transform), otherwise use customer
//   const originalCustomerData = ride?._originalCustomer || ride?.customer
//   const customerName = originalCustomerData?.fullName || originalCustomerData?.name || 'Customer'
//   const customerAvatar = originalCustomerData?.picture || originalCustomerData?.avatar || '/placeholder.svg'
//   const customerObj = originalCustomerData || null
//   const customerPhone = originalCustomerData?.phoneNumber || originalCustomerData?.phone || null
  
//   // Get driver data - use _originalDriver if available, otherwise use assignedDriver
//   const originalDriverData = ride?._originalDriver || ride?.assignedDriver
//   // Check if driver is actually assigned (has a valid ID and name)
//   const isDriverAssigned = originalDriverData && (originalDriverData._id || originalDriverData.fullName || originalDriverData.name)
//   const assignedDriver = isDriverAssigned ? originalDriverData : null

//   return (
//     <div className="min-h-screen bg-gray-50">
//       {/* Header */}
//       <div className="bg-white border-b border-gray-200 px-4 md:px-8 py-4">
//         <div className="flex items-center gap-4">
//           <Button variant="ghost" size="sm" onClick={goBack} className="rounded-none">
//             <ArrowLeft className="w-4 h-4 mr-2" />
//             Back
//           </Button>
//           <div>
//             <h1 className="text-xl md:text-2xl font-bold text-gray-900">Ride {rideId}</h1>
//             <div className="flex items-center gap-4">
//               <Badge
//                 className={
//                   rideStatus === "Completed"
//                     ? "bg-green-100 text-green-800 rounded-none"
//                     : rideStatus === "In Progress"
//                       ? "bg-blue-100 text-blue-800 rounded-none"
//                       : "bg-orange-100 text-orange-800 rounded-none"
//                 }
//               >
//                 {rideStatus}
//               </Badge>
//               <span className="text-sm text-gray-600">
//                 {rideDate ? new Date(rideDate).toLocaleString() : '—'} • {rideDuration}
//               </span>
//             </div>
//           </div>
//           <div className="ml-auto flex gap-2">
//             <Button variant="outline" className="rounded-none bg-transparent">
//               <MessageSquare className="w-4 h-4 mr-2" />
//               Contact Support
//             </Button>
//             <Button variant="outline" className="rounded-none bg-transparent">
//               <RefreshCw className="w-4 h-4 mr-2" />
//               Refund
//             </Button>
//           </div>
//         </div>
//       </div>

//       <div className="p-4 md:p-8">
//         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
//           {/* Left Column - Main Details */}
//           <div className="lg:col-span-2 space-y-6">
//             {/* Route Information */}
//             <Card className="rounded-none shadow-none">
//               <CardHeader>
//                 <CardTitle>Route Details</CardTitle>
//               </CardHeader>
//               <CardContent>
//                 <div className="space-y-6">
//                   {/* Pickup */}
//                   <div className="flex items-start gap-4">
//                     <div className="w-3 h-3 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
//                     <div className="flex-1">
//                       <p className="font-medium text-gray-900">Pickup Location</p>
//                       <p className="text-gray-600 mt-1">{pickupAddress}</p>
//                       <p className="text-sm text-gray-500 mt-1">{rideDate ? new Date(rideDate).toLocaleString() : '—'}</p>
//                     </div>
//                   </div>

//                   {/* Route Line */}
//                   <div className="flex items-center gap-4 ml-1">
//                     <div className="w-1 h-8 bg-gray-300"></div>
//                     <div className="flex items-center gap-2 text-sm text-gray-500">
//                       <Route className="w-4 h-4" />
//                       <span>
//                         {rideDistance} • {rideDuration}
//                       </span>
//                     </div>
//                   </div>

//                   {/* Dropoff */}
//                   <div className="flex items-start gap-4">
//                     <div className="w-3 h-3 bg-red-500 rounded-full mt-2 flex-shrink-0"></div>
//                     <div className="flex-1">
//                       <p className="font-medium text-gray-900">Dropoff Location</p>
//                       <p className="text-gray-600 mt-1">{dropoffAddress}</p>
//                       <p className="text-sm text-gray-500 mt-1">{rideDate ? new Date(rideDate).toLocaleString() : '—'}</p>
//                     </div>
//                   </div>
//                 </div>
//               </CardContent>
//             </Card>

//             {/* Participants */}
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//               {/* Driver or Ride Status */}
//               <Card className="rounded-none shadow-none">
//                 <CardHeader>
//                   <CardTitle>{rideStatus === 'Cancel' || rideStatus === 'Cancelled' ? 'Ride Status' : 'Driver'}</CardTitle>
//                 </CardHeader>
//                 <CardContent>
//                   {rideStatus === 'Cancel' || rideStatus === 'Cancelled' ? (
//                     <div className="text-sm text-gray-500 flex flex-col gap-3">
//                       <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded">
//                         <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
//                         <p className="text-red-700 font-medium">This ride has been cancelled</p>
//                       </div>
//                       <p className="text-sm text-gray-600">You can clear this record from the system.</p>
//                       <Button
//                         className="w-full bg-red-600 hover:bg-red-700 text-white rounded-none mt-2"
//                         onClick={handleDeleteRide}
//                         disabled={deleting}
//                       >
//                         {deleting ? 'Deleting...' : 'Clear Record / Delete Ride'}
//                       </Button>
//                     </div>
//                   ) : assignedDriver ? (
//                     <div>
//                       <div
//                         className="flex items-center gap-3 p-2 -m-2 rounded cursor-pointer hover:bg-gray-50"
//                         onClick={() => {
//                           if (assignedDriver?._id) navigateTo("driver-detail", { id: assignedDriver._id })
//                         }}
//                       >
//                         <Avatar className="w-12 h-12">
//                           <AvatarImage src={assignedDriver?.picture || '/placeholder.svg'} className="rounded-full" />
//                           <AvatarFallback className="rounded-full">
//                             {(assignedDriver?.fullName || assignedDriver?.name || rideDriverDetails?.fullName || 'D')
//                               .toString()
//                               .split(" ")
//                               .map((n: string) => n[0])
//                               .join("")}
//                           </AvatarFallback>
//                         </Avatar>
//                         <div className="flex-1">
//                           <p className="font-medium text-gray-900">{rideDriverDetails?.fullName || assignedDriver?.fullName || assignedDriver?.name || 'Driver'}</p>
//                           {rideDriverDetails?.rating && (
//                             <div className="flex items-center gap-1 mt-1">
//                               <Star className="w-4 h-4 text-yellow-500 fill-current" />
//                               <span className="text-sm text-gray-600">{rideDriverDetails.rating}</span>
//                             </div>
//                           )}
//                         </div>
//                       </div>
                      
//                       {/* Driver Contact Info */}
//                       <div className="mt-4 space-y-2">
//                         {(rideDriverDetails?.phoneNumber || assignedDriver?.phoneNumber) && (
//                           <div className="flex items-center gap-2">
//                             <Phone className="w-4 h-4 text-gray-400" />
//                             <span className="text-sm text-gray-600">{rideDriverDetails?.phoneNumber || assignedDriver?.phoneNumber}</span>
//                           </div>
//                         )}
//                         {(rideDriverDetails?.vehicle || assignedDriver?.vehicle || assignedDriver?.vehicleSnapshot) && (
//                           <div className="flex items-center gap-2">
//                             <Car className="w-4 h-4 text-gray-400" />
//                             <span className="text-sm text-gray-600">
//                               {rideDriverDetails?.vehicle ? `${rideDriverDetails.vehicle.make || ''} ${rideDriverDetails.vehicle.model || ''} ${rideDriverDetails.vehicle.licensePlate ? `(${rideDriverDetails.vehicle.licensePlate})` : ''}` : assignedDriver?.vehicle ? `${assignedDriver.vehicle.make || ''} ${assignedDriver.vehicle.model || ''} ${assignedDriver.vehicle.licensePlate ? `(${assignedDriver.vehicle.licensePlate})` : ''}` : `${assignedDriver?.vehicleSnapshot?.make || ''} ${assignedDriver?.vehicleSnapshot?.model || ''} ${assignedDriver?.vehicleSnapshot?.plateNumber ? `(${assignedDriver.vehicleSnapshot.plateNumber})` : ''}`}
//                             </span>
//                           </div>
//                         )}
//                       </div>

//                       {/* Reassign Driver Button */}
//                       <Button
//                         variant="outline"
//                         className="rounded-none bg-transparent w-full mt-4"
//                         onClick={() => {
//                           setSelectedDriver(null)
//                           setReassignOpen(true)
//                         }}
//                       >
//                         <UserX className="w-4 h-4 mr-2" />
//                         Reassign Driver
//                       </Button>

//                       {/* Reassign Driver Dialog */}
//                       <Dialog open={reassignOpen} onOpenChange={setReassignOpen}>
//                         <DialogContent>
//                           <DialogHeader>
//                             <DialogTitle>Reassign Driver</DialogTitle>
//                           </DialogHeader>
//                           <div className="w-full space-y-4">
//                             <div className="p-3 bg-yellow-50 border border-yellow-200 rounded">
//                               <p className="text-sm text-yellow-800">
//                                 <strong>Current driver:</strong> {rideDriverDetails?.fullName || assignedDriver?.fullName || 'Unknown'}
//                               </p>
//                               <p className="text-xs text-yellow-700 mt-1">
//                                 They will be notified of the reassignment
//                               </p>
//                             </div>
                            
//                             {driversLoading ? (
//                               <p className="text-sm text-gray-600">Loading drivers...</p>
//                             ) : drivers.length === 0 ? (
//                               <p className="text-sm text-gray-600">No other available drivers with {ride?.vehicleType || 'matching'} vehicle type</p>
//                             ) : (
//                               <>
//                                 <div className="space-y-2 max-h-64 overflow-y-auto">
//                                   {drivers.map((driver: any) => (
//                                     <div
//                                       key={driver._id}
//                                       onClick={() => setSelectedDriver(driver)}
//                                       className={`p-3 border rounded cursor-pointer transition-all ${
//                                         selectedDriver?._id === driver._id
//                                           ? 'border-blue-600 bg-blue-50'
//                                           : 'border-gray-200 hover:border-gray-400'
//                                       }`}
//                                     >
//                                       <div className="flex items-center gap-3">
//                                         <Avatar className="w-10 h-10">
//                                           <AvatarImage src={driver.picture || '/placeholder.svg'} />
//                                           <AvatarFallback>
//                                             {driver.fullName
//                                               .split(' ')
//                                               .map((n: string) => n[0])
//                                               .join('')}
//                                           </AvatarFallback>
//                                         </Avatar>
//                                         <div className="flex-1">
//                                           <p className="font-medium text-sm text-gray-900">{driver.fullName}</p>
//                                           <p className="text-xs text-gray-600">{driver.phoneNumber}</p>
//                                           {driver.vehicle && (
//                                             <p className="text-xs text-gray-600">
//                                               {driver.vehicle.make} {driver.vehicle.model}
//                                             </p>
//                                           )}
//                                         </div>
//                                         {selectedDriver?._id === driver._id && (
//                                           <CheckCircle className="w-5 h-5 text-blue-600" />
//                                         )}
//                                       </div>
//                                     </div>
//                                   ))}
//                                 </div>
//                                 <div className="flex gap-2 pt-4">
//                                   <Button
//                                     variant="outline"
//                                     className="rounded-none bg-transparent flex-1"
//                                     onClick={() => {
//                                       setReassignOpen(false)
//                                       setSelectedDriver(null)
//                                     }}
//                                   >
//                                     Cancel
//                                   </Button>
//                                   <Button
//                                     className="rounded-none bg-blue-600 hover:bg-blue-700 text-white flex-1"
//                                     onClick={handleReassignDriver}
//                                     disabled={!selectedDriver || reassigning}
//                                   >
//                                     {reassigning ? 'Reassigning...' : 'Reassign Driver'}
//                                   </Button>
//                                 </div>
//                               </>
//                             )}
//                           </div>
//                         </DialogContent>
//                       </Dialog>
//                     </div>
//                   ) : (
//                     <div className="text-sm text-gray-500 flex flex-col gap-2">
//                       <div>No driver assigned</div>
//                       <Button
//                         variant="outline"
//                         className="rounded-none bg-transparent"
//                         onClick={() => {
//                           setSelectedDriver(null)
//                           setAssignOpen(true)
//                         }}
//                       >
//                         Assign Driver
//                       </Button>

//                       <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
//                         <DialogContent>
//                           <DialogHeader>
//                             <DialogTitle>Assign Driver</DialogTitle>
//                           </DialogHeader>
//                           <div className="w-full space-y-4">
//                             {driversLoading ? (
//                               <p className="text-sm text-gray-600">Loading drivers...</p>
//                             ) : drivers.length === 0 ? (
//                               <p className="text-sm text-gray-600">No available drivers with {ride?.vehicleType || 'matching'} vehicle type</p>
//                             ) : (
//                               <>
//                                 <div className="space-y-2 max-h-64 overflow-y-auto">
//                                   {drivers.map((driver: any) => (
//                                     <div
//                                       key={driver._id}
//                                       onClick={() => setSelectedDriver(driver)}
//                                       className={`p-3 border rounded cursor-pointer transition-all ${
//                                         selectedDriver?._id === driver._id
//                                           ? 'border-blue-600 bg-blue-50'
//                                           : 'border-gray-200 hover:border-gray-400'
//                                       }`}
//                                     >
//                                       <div className="flex items-center gap-3">
//                                         <Avatar className="w-10 h-10">
//                                           <AvatarImage src={driver.picture || '/placeholder.svg'} />
//                                           <AvatarFallback>
//                                             {driver.fullName
//                                               .split(' ')
//                                               .map((n: string) => n[0])
//                                               .join('')}
//                                           </AvatarFallback>
//                                         </Avatar>
//                                         <div className="flex-1">
//                                           <p className="font-medium text-sm text-gray-900">{driver.fullName}</p>
//                                           <p className="text-xs text-gray-600">{driver.phoneNumber}</p>
//                                           {driver.vehicle && (
//                                             <p className="text-xs text-gray-600">
//                                               {driver.vehicle.make} {driver.vehicle.model}
//                                             </p>
//                                           )}
//                                         </div>
//                                         {selectedDriver?._id === driver._id && (
//                                           <CheckCircle className="w-5 h-5 text-blue-600" />
//                                         )}
//                                       </div>
//                                     </div>
//                                   ))}
//                                 </div>
//                                 <div className="flex gap-2 pt-4">
//                                   <Button
//                                     variant="outline"
//                                     className="rounded-none bg-transparent flex-1"
//                                     onClick={() => {
//                                       setAssignOpen(false)
//                                       setSelectedDriver(null)
//                                     }}
//                                   >
//                                     Cancel
//                                   </Button>
//                                   <Button
//                                     className="rounded-none bg-blue-600 hover:bg-blue-700 text-white flex-1"
//                                     onClick={handleAssignDriver}
//                                     disabled={!selectedDriver || assigning}
//                                   >
//                                     {assigning ? 'Assigning...' : 'Assign'}
//                                   </Button>
//                                 </div>
//                               </>
//                             )}
//                           </div>
//                         </DialogContent>
//                       </Dialog>
//                     </div>
//                   )}
//                 </CardContent>
//               </Card>

//               {/* Customer */}
//               <Card className="rounded-none shadow-none">
//                 <CardHeader>
//                   <CardTitle>Customer</CardTitle>
//                 </CardHeader>
//                 <CardContent>
//                   {customerObj ? (
//                     <div
//                       className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 p-2 -m-2 rounded"
//                       onClick={() => {
//                         if (customerObj?._id) navigateTo('customer-detail', { id: customerObj._id })
//                       }}
//                     >
//                       <Avatar className="w-12 h-12">
//                         <AvatarImage src={customerAvatar || '/placeholder.svg'} className="rounded-full" />
//                         <AvatarFallback className="rounded-full">
//                           {customerName
//                             .toString()
//                             .split(' ')
//                             .map((n: string) => n[0])
//                             .join('')}
//                         </AvatarFallback>
//                       </Avatar>
//                       <div className="flex-1">
//                         <p className="font-medium text-gray-900">{customerName}</p>
//                         {originalCustomerData?.rating && (
//                           <div className="flex items-center gap-1 mt-1">
//                             <Star className="w-4 h-4 text-yellow-500 fill-current" />
//                             <span className="text-sm text-gray-600">{originalCustomerData.rating}</span>
//                           </div>
//                         )}
//                       </div>
//                     </div>
//                   ) : (
//                     <p className="text-sm text-gray-500">No customer information available</p>
//                   )}
//                   <div className="mt-4 space-y-2">
//                     {customerPhone && (
//                       <div className="flex items-center gap-2">
//                         <Phone className="w-4 h-4 text-gray-400" />
//                         <span className="text-sm text-gray-600">{customerPhone}</span>
//                       </div>
//                     )}
//                   </div>
//                 </CardContent>
//               </Card>
//             </div>

          //   {/* Timeline */}
          //   <Card className="rounded-none shadow-none">
          //     <CardHeader>
          //       <CardTitle className="flex items-center gap-2">
          //         <Clock className="w-5 h-5" />
          //         Ride Timeline
          //       </CardTitle>
          //     </CardHeader>
          //     <CardContent>
          //       <div className="space-y-4">
          //         {ride.timeline && ride.timeline.length > 0 ? (
          //           ride.timeline.map((event: any, index: number) => (
          //             <div key={index} className="flex items-center gap-4">
          //               <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
          //                 <CheckCircle className="w-4 h-4 text-green-600" />
          //               </div>
          //               <div className="flex-1">
          //                 <p className="font-medium text-gray-900">{event.event}</p>
          //                 <p className="text-sm text-gray-500">
          //                   {event.timestamp ? new Date(event.timestamp).toLocaleString() : 'Time not available'}
          //                 </p>
          //               </div>
          //             </div>
          //           ))
          //         ) : (
          //           <div className="p-4 text-gray-500">No timeline available for this ride.</div>
          //         )}
          //       </div>
          //     </CardContent>
          //   </Card>

          //   {/* Notes */}
          //   {ride.notes && (
          //     <Card className="rounded-none shadow-none">
          //       <CardHeader>
          //         <CardTitle>Ride Notes</CardTitle>
          //       </CardHeader>
          //       <CardContent>
          //         <p className="text-gray-700">{ride.notes}</p>
          //       </CardContent>
          //     </Card>
          //   )}
          // </div>

          // {/* Right Column - Fare and Ratings */}
          // <div className="space-y-6">
          //   {/* Fare Breakdown */}
          //   <Card className="rounded-none shadow-none">
          //     <CardHeader>
          //       <CardTitle>Fare Breakdown</CardTitle>
          //     </CardHeader>
          //     <CardContent className="space-y-3">
          //       {fareTotal !== null ? (
          //         <div>
          //           <div className="flex items-center justify-between">
          //             <span className="font-medium text-gray-900">Total</span>
          //             <span className="font-bold text-gray-900 text-lg">{typeof fareTotal === 'number' ? `$${fareTotal}` : fareTotal}</span>
          //           </div>
          //           {ride.payment && (
          //             <div className="text-sm text-gray-600 mt-2">Payment record: {ride.payment?.method || JSON.stringify(ride.payment)}</div>
          //           )}
          //         </div>
          //       ) : (
          //         <div className="p-4 text-gray-500">No fare information available.</div>
          //       )}
          //     </CardContent>
          //   </Card>

          //   {/* Payment Information */}
          //   <Card className="rounded-none shadow-none">
          //     <CardHeader>
          //       <CardTitle>Payment Details</CardTitle>
          //     </CardHeader>
          //     <CardContent className="space-y-3">
          //       <div className="flex items-center justify-between">
          //         <span className="text-gray-600">Method:</span>
          //         <span className="text-gray-900 font-medium">{ride.payment?.method || 'Not specified'}</span>
          //       </div>
          //       <div className="flex items-center justify-between">
          //         <span className="text-gray-600">Amount:</span>
          //         <span className="text-gray-900 font-medium">${ride.payment?.amount || 0}</span>
          //       </div>
          //       <div className="flex items-center justify-between">
          //         <span className="text-gray-600">Status:</span>
          //         <Badge
          //           className={
          //             ride.payment?.status === 'Paid' || ride.payment?.status === 'paid'
          //               ? 'bg-green-100 text-green-800'
          //               : ride.payment?.status === 'Pending' || ride.payment?.status === 'pending'
          //                 ? 'bg-yellow-100 text-yellow-800'
          //                 : 'bg-red-100 text-red-800'
          //           }
          //         >
          //           {ride.payment?.status || 'Unknown'}
          //         </Badge>
          //       </div>
          //     </CardContent>
          //   </Card>

          //   {/* Ratings (if available) */}
          //   {(ride.rideRating || ride.driverRating || ride.customerRating) && (
          //     <Card className="rounded-none shadow-none">
          //       <CardHeader>
          //         <CardTitle>Ratings</CardTitle>
          //       </CardHeader>
          //       <CardContent className="space-y-4">
          //         {ride.rideRating && (
          //           <div className="flex items-center justify-between">
          //             <span className="text-gray-600">Overall Ride</span>
          //             <div className="flex items-center gap-1">
          //               <Star className="w-4 h-4 text-yellow-500 fill-current" />
          //               <span className="font-medium text-gray-900">{ride.rideRating}</span>
          //             </div>
          //           </div>
          //         )}
          //         {ride.driverRating && (
          //           <div className="flex items-center justify-between">
          //             <span className="text-gray-600">Driver Rating</span>
          //             <div className="flex items-center gap-1">
          //               <Star className="w-4 h-4 text-yellow-500 fill-current" />
          //               <span className="font-medium text-gray-900">{ride.driverRating}</span>
          //             </div>
          //           </div>
          //         )}
          //         {ride.customerRating && (
          //           <div className="flex items-center justify-between">
          //             <span className="text-gray-600">Customer Rating</span>
          //             <div className="flex items-center gap-1">
          //               <Star className="w-4 h-4 text-yellow-500 fill-current" />
          //               <span className="font-medium text-gray-900">{ride.customerRating}</span>
          //             </div>
          //           </div>
          //         )}
          //       </CardContent>
          //     </Card>
          //   )}

          //   {/* Quick Actions */}
          //   <Card className="rounded-none shadow-none">
          //     <CardHeader>
          //       <CardTitle>Actions</CardTitle>
          //     </CardHeader>
          //     <CardContent className="space-y-3">
          //       <Button 
          //         className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-none disabled:opacity-50 disabled:cursor-not-allowed"
          //         onClick={() => {
          //           window.open(`/track/booking/${rideId}`, '_blank')
          //         }}
          //         disabled={!isTrackingAvailable}
          //         title={!isTrackingAvailable ? 'Tracking available only when ride is in progress' : 'Click to track ride in real-time'}
          //       >
          //         Track Ride Live
          //       </Button>
          //       <Button className="w-full bg-orange-600 hover:bg-orange-700 text-white rounded-none">
          //         Generate Invoice
          //       </Button>
          //       <Button variant="outline" className="w-full rounded-none bg-transparent">
          //         Contact Driver
          //       </Button>
          //       <Button variant="outline" className="w-full rounded-none bg-transparent">
          //         Contact Customer
          //       </Button>
          //       <Button variant="outline" className="w-full rounded-none bg-transparent text-red-600 border-red-200">
          //         Report Issue
          //       </Button>
          //     </CardContent>
          //   </Card>
          // </div>
//         </div>
//       </div>
//     </div>
//   )
// }




"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useNavigation } from "./navigation-context"
import { ArrowLeft, Star, Phone, DollarSign, Car, Route, CheckCircle, MessageSquare, RefreshCw, Clock, AlertCircle, UserX, Loader2 } from "lucide-react"
import { useMobile } from "../hooks/use-mobile"
import { useEffect, useState } from "react"
import axios from "axios"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { toast } from "@/components/ui/use-toast"
import { io } from "socket.io-client"

import { rideDetailTitle } from "./lib/admin-display"
import {
  adminDetailHeaderInner,
  adminDetailHeaderWrapper,
  adminDetailPageBody,
  adminPageBackground,
} from "./lib/admin-shell"

export default function RideDetailScreen() {
  const { goBack, screenData, navigateTo } = useNavigation()
  const isMobile = useMobile()
  const [ride, setRide] = useState<any | null>(null)
  const [loadingRide, setLoadingRide] = useState(true)
  const [rideDriverDetails, setRideDriverDetails] = useState<any | null>(null)
  const [assignOpen, setAssignOpen] = useState(false)
  const [drivers, setDrivers] = useState<any[]>([])
  const [driversLoading, setDriversLoading] = useState(false)
  const [selectedDriver, setSelectedDriver] = useState<any | null>(null)
  const [assigning, setAssigning] = useState(false)
  const [driverLocation, setDriverLocation] = useState<any>(null)
  const [updatedETA, setUpdatedETA] = useState<any>(null)
  const [deleting, setDeleting] = useState(false)
  const [reassignOpen, setReassignOpen] = useState(false)
  const [reassigning, setReassigning] = useState(false)
  const [cancellingRide, setCancellingRide] = useState(false)

  const baseURL = (import.meta as any).env?.VITE_API_BASE || "http://localhost:5000"
  const serviceTypeMap: Record<string, string> = {
    'city-to-city': 'city-to-city',
    cityToCity: 'city-to-city',
    airport: 'airport',
    'rent-a-car': 'rent-a-car',
    rentACar: 'rent-a-car',
  }

  const getApiServiceType = (rideObj: any) => {
    const rawType = rideObj?.type || rideObj?.serviceType
    return serviceTypeMap[rawType] || rawType
  }

  const canAdminCancelRide = (status: string) =>
    ["pending", "estimated", "confirmed", "driver-assigned", "assigned"].includes(
      String(status || "").toLowerCase()
    )

  // Fetch ride details (use admin aggregator and find by id/type)
  useEffect(() => {
    const load = async () => {
      setLoadingRide(true)
      try {
        console.log('screenData passed to ride-detail:', screenData)
        console.log('Customer data in screenData:', screenData?.customer)
        // if screenData contains a full ride object, use it
        if (screenData && (screenData._id || screenData.id) && (screenData.pickupLocation || screenData.type || screenData.customer)) {
          setRide(screenData)
          console.log('Using ride from screenData:', screenData)
          console.log('Ride customer:', screenData.customer)
          // if driver id present, fetch driver details for phone/vehicle
          const driverId = typeof screenData.assignedDriver === 'string' 
            ? screenData.assignedDriver 
            : screenData.assignedDriver?._id
          
          if (driverId && typeof driverId === 'string') {
            try {
              const token = localStorage.getItem('token')
              const headers = token ? { Authorization: `Bearer ${token}` } : {}
              const dr = await axios.get(`${baseURL}/api/driver/${driverId}`, { headers })
              setRideDriverDetails(dr.data)
            } catch (e) {
              console.warn('Failed to load driver details for ride', e)
            }
          }
          return
        }

        console.log('screenData missing full ride, fetching from API')
        // otherwise fetch all rides and find the one matching id passed in screenData
        const token = localStorage.getItem('token')
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        const res = await axios.get(`${baseURL}/api/admin/rides`, { headers })
        console.log('Admin rides API response:', res.data)
        const rides = res.data?.data || []
        const id = screenData?.id || screenData?._id || screenData?.rideId
        if (!id) {
          setRide(null)
          return
        }
        const found = rides.find((r: any) => (r._id?.toString() === id?.toString()) || (r.id?.toString() === id?.toString()))
        if (found) {
          setRide(found)
          console.log('Found ride from API:', found)
          console.log('Found ride customer:', found.customer)
          const driverId = typeof found.assignedDriver === 'string' 
            ? found.assignedDriver 
            : found.assignedDriver?._id
          
          if (driverId && typeof driverId === 'string') {
            try {
              const dr = await axios.get(`${baseURL}/api/driver/${driverId}`, { headers })
              setRideDriverDetails(dr.data)
            } catch (e) {
              console.warn('Failed to load driver details for ride', e)
            }
          }
        } else {
          setRide(null)
        }
      } catch (err:any) {
        console.error('Error loading ride details', err)
      } finally {
        setLoadingRide(false)
      }
    }

    load()
  }, [screenData])

  // Real-time driver location tracking and ETA updates
  useEffect(() => {
    if (!ride || ride.status !== 'in-progress' || !ride.assignedDriver) return

    const token = localStorage.getItem('token')
    const socket = io(baseURL, {
      auth: {
        token: token || '',
      },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    })

    socket.on('connect', () => {
      console.log('✅ Socket connected to ride tracking')
      socket.emit('joinRideTracking', { rideId: ride._id })
    })

    socket.on('driverLocation', (data: any) => {
      console.log('📍 Driver location update:', data)
      setDriverLocation(data)
      if (data.eta) {
        setUpdatedETA(data.eta)
      }
    })

    socket.on('rideETAUpdated', (data: any) => {
      console.log('⏱️ ETA updated:', data)
      setUpdatedETA(data.eta)
    })

    socket.on('disconnect', () => {
      console.log('❌ Socket disconnected')
    })

    return () => {
      socket.disconnect()
    }
  }, [ride, baseURL])

  // Fetch available drivers when dialog opens (for both assign and reassign)
  useEffect(() => {
    if (!assignOpen && !reassignOpen) return

    const fetchDrivers = async () => {
      try {
        setDriversLoading(true)
        const token = localStorage.getItem('token')
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        const res = await axios.get(`${baseURL}/api/admin/drivers`, { headers })
        let allDrivers = res.data?.data || []
        
        console.log('📋 All drivers fetched:', allDrivers.length)
        console.log('🚗 Ride vehicle type:', ride?.vehicleType)
        
        // Filter by vehicle type - only show drivers whose vehicle matches the ride's vehicleType
        if (ride?.vehicleType) {
          // Normalize the ride's vehicle type for comparison
          const normalizedRideVehicleType = ride.vehicleType.toLowerCase().trim()
          
          allDrivers = allDrivers.filter((driver: any) => {
            // Get vehicle type from various possible locations
            const driverVehicleType = 
              driver.vehicle?.type || 
              driver.vehicleType || 
              driver.vehicle?.vehicleType ||
              null
            
            // Log each driver's vehicle info for debugging
            console.log(`Driver ${driver.fullName}:`, {
              hasVehicle: !!driver.vehicle,
              vehicleType: driverVehicleType,
              vehicleObject: driver.vehicle,
              directVehicleType: driver.vehicleType
            })
            
            // Skip drivers without any vehicle type
            if (!driverVehicleType) {
              console.log(`❌ Driver ${driver.fullName} - No vehicle type found`)
              return false
            }
            
            // Normalize driver's vehicle type for comparison (case-insensitive)
            const normalizedDriverVehicleType = driverVehicleType.toLowerCase().trim()
            
            // Compare normalized types
            const matches = normalizedDriverVehicleType === normalizedRideVehicleType
            
            console.log(`${matches ? '✅' : '❌'} Driver ${driver.fullName} - Vehicle type: "${driverVehicleType}" ${matches ? 'matches' : 'does not match'} ride type: "${ride.vehicleType}"`)
            
            return matches
          })
          
          console.log(`✅ Filtered drivers (matching ${ride.vehicleType}):`, allDrivers.length)
        } else {
          // If no vehicleType specified in ride, only show drivers with assigned vehicles
          console.log('⚠️ No vehicle type specified in ride, showing all drivers with vehicles')
          allDrivers = allDrivers.filter((driver: any) => {
            const hasVehicle = !!(driver.vehicle || driver.vehicleType)
            console.log(`Driver ${driver.fullName} has vehicle:`, hasVehicle)
            return hasVehicle
          })
        }
        
        // For reassignment, filter out the currently assigned driver
        if (reassignOpen && ride?.assignedDriver) {
          const currentDriverId = typeof ride.assignedDriver === 'string' 
            ? ride.assignedDriver 
            : ride.assignedDriver?._id
          
          allDrivers = allDrivers.filter((driver: any) => 
            driver._id.toString() !== currentDriverId?.toString()
          )
          console.log(`🔄 Filtered out current driver, ${allDrivers.length} drivers remaining`)
        }
        
        console.log('📊 Final drivers to show:', allDrivers.length)
        setDrivers(allDrivers)
      } catch (err: any) {
        console.error('Error fetching drivers:', err)
        toast({ title: 'Error', description: 'Failed to load drivers', variant: 'destructive' })
      } finally {
        setDriversLoading(false)
      }
    }

    fetchDrivers()
  }, [assignOpen, reassignOpen, ride?.vehicleType, ride?.assignedDriver, baseURL])
  // Fetch available drivers when dialog opens (for both assign and reassign)

  const handleAssignDriver = async () => {
    if (!selectedDriver || !ride) return

    setAssigning(true)
    try {
      const token = localStorage.getItem('token')
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      
      const serviceTypeMap: Record<string, string> = {
        'city-to-city': 'city-to-city',
        'airport': 'airport',
        'rent-a-car': 'rent-a-car',
      }
      const serviceType = serviceTypeMap[ride.type] || ride.type

      await axios.post(
        `${baseURL}/api/driver-assignment/assign/${serviceType}/${ride._id}/${selectedDriver._id}`,
        {},
        { headers }
      )

      toast({ title: 'Success', description: 'Driver assigned successfully', variant: 'default' })
      setAssignOpen(false)
      setSelectedDriver(null)
      // Reload ride details
      const updatedRes = await axios.get(`${baseURL}/api/admin/rides`, { headers })
      const updatedRide = updatedRes.data?.data?.find((r: any) => r._id.toString() === ride._id.toString())
      if (updatedRide) {
        setRide(updatedRide)
        // Fetch new driver details
        const driverId = typeof updatedRide.assignedDriver === 'string' 
          ? updatedRide.assignedDriver 
          : updatedRide.assignedDriver?._id
        
        if (driverId) {
          try {
            const dr = await axios.get(`${baseURL}/api/driver/${driverId}`, { headers })
            setRideDriverDetails(dr.data)
          } catch (e) {
            console.warn('Failed to load new driver details', e)
          }
        }
      }
    } catch (err: any) {
      console.error('Error assigning driver:', err)
      toast({ title: 'Error', description: err.response?.data?.message || 'Failed to assign driver', variant: 'destructive' })
    } finally {
      setAssigning(false)
    }
  }

  const handleReassignDriver = async () => {
    if (!selectedDriver || !ride) return

    setReassigning(true)
    try {
      const token = localStorage.getItem('token')
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      
      const serviceTypeMap: Record<string, string> = {
        'city-to-city': 'city-to-city',
        'airport': 'airport',
        'rent-a-car': 'rent-a-car',
      }
      const serviceType = serviceTypeMap[ride.type] || ride.type

      await axios.post(
        `${baseURL}/api/driver-assignment/reassign/${serviceType}/${ride._id}/${selectedDriver._id}`,
        {},
        { headers }
      )

      toast({ title: 'Success', description: 'Driver reassigned successfully', variant: 'default' })
      setReassignOpen(false)
      setSelectedDriver(null)
      // Reload ride details
      const updatedRes = await axios.get(`${baseURL}/api/admin/rides`, { headers })
      const updatedRide = updatedRes.data?.data?.find((r: any) => r._id.toString() === ride._id.toString())
      if (updatedRide) {
        setRide(updatedRide)
        // Fetch new driver details
        const driverId = typeof updatedRide.assignedDriver === 'string' 
          ? updatedRide.assignedDriver 
          : updatedRide.assignedDriver?._id
        
        if (driverId) {
          try {
            const dr = await axios.get(`${baseURL}/api/driver/${driverId}`, { headers })
            setRideDriverDetails(dr.data)
          } catch (e) {
            console.warn('Failed to load new driver details', e)
          }
        }
      }
    } catch (err: any) {
      console.error('Error reassigning driver:', err)
      toast({ title: 'Error', description: err.response?.data?.message || 'Failed to reassign driver', variant: 'destructive' })
    } finally {
      setReassigning(false)
    }
  }

  const handleDeleteRide = async () => {
    if (!ride || !window.confirm('Are you sure you want to delete this ride record? This action cannot be undone.')) return

    setDeleting(true)
    try {
      const token = localStorage.getItem('token')
      const headers = token ? { Authorization: `Bearer ${token}` } : {}

      const serviceType = getApiServiceType(ride)

      await axios.delete(`${baseURL}/api/ride/${serviceType}/${ride._id}`, { headers })
      toast({ title: 'Success', description: 'Ride record deleted successfully', variant: 'default' })
      goBack()
    } catch (err: any) {
      console.error('Error deleting ride:', err)
      toast({ title: 'Error', description: err.response?.data?.message || 'Failed to delete ride record', variant: 'destructive' })
    } finally {
      setDeleting(false)
    }
  }

  const handleCancelRideByAdmin = async () => {
    if (!ride) return
    if (!canAdminCancelRide(ride.status)) {
      toast({
        title: "Not Allowed",
        description: "This ride can only be cancelled before it starts.",
        variant: "destructive",
      })
      return
    }

    if (!window.confirm("Cancel this ride now? This is only allowed before ride start.")) return

    setCancellingRide(true)
    try {
      const token = localStorage.getItem("token")
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      const serviceType = getApiServiceType(ride)

      const res = await axios.delete(
        `${baseURL}/api/ride/admin/cancel/${serviceType}/${ride._id}`,
        { headers }
      )

      const updatedRide = res.data?.ride || null
      if (updatedRide) {
        setRide((prev: any) => ({ ...prev, ...updatedRide }))
      } else {
        setRide((prev: any) => (prev ? { ...prev, status: "cancelled" } : prev))
      }
      toast({ title: "Success", description: "Ride cancelled by admin.", variant: "default" })
    } catch (err: any) {
      console.error("Error cancelling ride by admin:", err)
      toast({
        title: "Error",
        description: err?.response?.data?.error || "Failed to cancel ride",
        variant: "destructive",
      })
    } finally {
      setCancellingRide(false)
    }
  }

  // show loading / not found before rendering derived values
  if (loadingRide) {
    return (
      <div className={`${adminPageBackground} flex items-center justify-center p-8`}>
        <div className="text-center">
          <Loader2 className="mx-auto mb-4 h-10 w-10 animate-spin text-[#f97015]" aria-hidden />
          <p className="text-gray-600">Loading ride...</p>
        </div>
      </div>
    )
  }

  if (!ride) {
    return (
      <div className={`${adminPageBackground} flex items-center justify-center p-8`}>
        <p className="text-gray-600">Ride not found</p>
      </div>
    )
  }

  // Derived display values from ride object
  const rideId = ride?._id || ride?.id || ''
  const rideStatus = ride?.status || 'Unknown'
  const rideDate = ride?.bookingDateTime || ride?.departureDateTime || ride?.createdAt || null
  const pickupAddress = ride?.pickupLocation || ride?.originCity || ride?.pickup?.address || '—'
  const dropoffAddress = ride?.dropoffLocation || ride?.destinationCity || ride?.dropoff?.address || '—'
  const rideDistance = ride?.distance || '—'
  const rideDuration = updatedETA?.durationText || ride?.duration || '—'
  const fareTotal = ride?.finalFare ?? ride?.totalFare ?? null
  const isRideInProgress = rideStatus === 'in-progress' || rideStatus === 'In Progress'
  const isTrackingAvailable = isRideInProgress && ride?.assignedDriver
  
  // Get customer data - use _originalCustomer if available (from dashboard transform), otherwise use customer
  const originalCustomerData = ride?._originalCustomer || ride?.customer
  const customerName = originalCustomerData?.fullName || originalCustomerData?.name || 'Customer'
  const customerAvatar = originalCustomerData?.picture || originalCustomerData?.avatar || '/placeholder.svg'
  const customerObj = originalCustomerData || null
  const customerPhone = originalCustomerData?.phoneNumber || originalCustomerData?.phone || null
  
  // Get driver data - use _originalDriver if available, otherwise use assignedDriver
  const originalDriverData = ride?._originalDriver || ride?.assignedDriver
  // Check if driver is actually assigned (has a valid ID and name)
  const isDriverAssigned = originalDriverData && (originalDriverData._id || originalDriverData.fullName || originalDriverData.name)
  const assignedDriver = isDriverAssigned ? originalDriverData : null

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
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold tracking-tight text-gray-900 md:text-2xl">{rideDetailTitle(ride)}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-3 md:gap-4">
              <Badge
                className={
                  rideStatus === "completed"
                    ? "bg-green-100 text-green-800 rounded-none"
                    : isRideInProgress
                      ? "bg-blue-100 text-blue-800 rounded-none"
                      : "bg-orange-100 text-orange-800 rounded-none"
                }
              >
                {rideStatus}
              </Badge>
              <span className="text-sm text-gray-600">
                {rideDate ? new Date(rideDate).toLocaleString() : '—'} • {rideDuration}
              </span>
            </div>
          </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button variant="outline" className="rounded-none bg-transparent">
              <MessageSquare className="w-4 h-4 mr-2" />
              Contact Support
            </Button>
            <Button variant="outline" className="rounded-none bg-transparent">
              <RefreshCw className="w-4 h-4 mr-2" />
              Refund
            </Button>
          </div>
        </div>
      </div>

      <div className={adminDetailPageBody}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left Column - Main Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Route Information */}
            <Card className="rounded-none shadow-none">
              <CardHeader>
                <CardTitle>Route Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Pickup */}
                  <div className="flex items-start gap-4">
                    <div className="w-3 h-3 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">Pickup Location</p>
                      <p className="text-gray-600 mt-1">{pickupAddress}</p>
                      <p className="text-sm text-gray-500 mt-1">{rideDate ? new Date(rideDate).toLocaleString() : '—'}</p>
                    </div>
                  </div>

                  {/* Route Line */}
                  <div className="flex items-center gap-4 ml-1">
                    <div className="w-1 h-8 bg-gray-300"></div>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <Route className="w-4 h-4" />
                      <span>
                        {rideDistance} • {rideDuration}
                      </span>
                    </div>
                  </div>

                  {/* Dropoff */}
                  <div className="flex items-start gap-4">
                    <div className="w-3 h-3 bg-red-500 rounded-full mt-2 flex-shrink-0"></div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">Dropoff Location</p>
                      <p className="text-gray-600 mt-1">{dropoffAddress}</p>
                      <p className="text-sm text-gray-500 mt-1">{rideDate ? new Date(rideDate).toLocaleString() : '—'}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Participants */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Driver or Ride Status */}
              <Card className="rounded-none shadow-none">
                <CardHeader>
                  <CardTitle>{rideStatus === 'cancelled' || rideStatus === 'Cancelled' ? 'Ride Status' : 'Driver'}</CardTitle>
                </CardHeader>
                <CardContent>
                  {(rideStatus === 'cancelled' || rideStatus === 'Cancelled') ? (
                    <div className="text-sm text-gray-500 flex flex-col gap-3">
                      <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded">
                        <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                        <p className="text-red-700 font-medium">This ride has been cancelled</p>
                      </div>
                      <p className="text-sm text-gray-600">You can clear this record from the system.</p>
                      <Button
                        className="w-full bg-red-600 hover:bg-red-700 text-white rounded-none mt-2"
                        onClick={handleDeleteRide}
                        disabled={deleting}
                      >
                        {deleting ? 'Deleting...' : 'Clear Record / Delete Ride'}
                      </Button>
                    </div>
                  ) : assignedDriver ? (
                    <div>
                      <div
                        className="flex items-center gap-3 p-2 -m-2 rounded cursor-pointer hover:bg-gray-50"
                        onClick={() => {
                          if (assignedDriver?._id) navigateTo("driver-detail", { id: assignedDriver._id })
                        }}
                      >
                        <Avatar className="w-12 h-12">
                          <AvatarImage src={assignedDriver?.picture || '/placeholder.svg'} className="rounded-full" />
                          <AvatarFallback className="rounded-full">
                            {(assignedDriver?.fullName || assignedDriver?.name || rideDriverDetails?.fullName || 'D')
                              .toString()
                              .split(" ")
                              .map((n: string) => n[0])
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">{rideDriverDetails?.fullName || assignedDriver?.fullName || assignedDriver?.name || 'Driver'}</p>
                          {rideDriverDetails?.rating && (
                            <div className="flex items-center gap-1 mt-1">
                              <Star className="w-4 h-4 text-yellow-500 fill-current" />
                              <span className="text-sm text-gray-600">{rideDriverDetails.rating}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      {/* Driver Contact Info */}
                      <div className="mt-4 space-y-2">
                        {(rideDriverDetails?.phoneNumber || assignedDriver?.phoneNumber) && (
                          <div className="flex items-center gap-2">
                            <Phone className="w-4 h-4 text-gray-400" />
                            <span className="text-sm text-gray-600">{rideDriverDetails?.phoneNumber || assignedDriver?.phoneNumber}</span>
                          </div>
                        )}
                        {(rideDriverDetails?.vehicle || assignedDriver?.vehicle || assignedDriver?.vehicleSnapshot) && (
                          <div className="flex items-center gap-2">
                            <Car className="w-4 h-4 text-gray-400" />
                            <span className="text-sm text-gray-600">
                              {rideDriverDetails?.vehicle ? `${rideDriverDetails.vehicle.make || ''} ${rideDriverDetails.vehicle.model || ''} ${rideDriverDetails.vehicle.licensePlate ? `(${rideDriverDetails.vehicle.licensePlate})` : ''}` : assignedDriver?.vehicle ? `${assignedDriver.vehicle.make || ''} ${assignedDriver.vehicle.model || ''} ${assignedDriver.vehicle.licensePlate ? `(${assignedDriver.vehicle.licensePlate})` : ''}` : `${assignedDriver?.vehicleSnapshot?.make || ''} ${assignedDriver?.vehicleSnapshot?.model || ''} ${assignedDriver?.vehicleSnapshot?.plateNumber ? `(${assignedDriver.vehicleSnapshot.plateNumber})` : ''}`}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Reassign Driver Button */}
                      <Button
                        variant="outline"
                        className="rounded-none bg-transparent w-full mt-4"
                        onClick={() => {
                          setSelectedDriver(null)
                          setReassignOpen(true)
                        }}
                        disabled={isRideInProgress}
                        title={isRideInProgress ? 'Cannot reassign driver while ride is in progress' : 'Reassign a different driver to this ride'}
                      >
                        <UserX className="w-4 h-4 mr-2" />
                        Reassign Driver
                      </Button>
                      {isRideInProgress && (
                        <p className="text-xs text-orange-600 mt-2">
                          ⚠️ Driver cannot be reassigned during an active ride
                        </p>
                      )}

                      {/* Reassign Driver Dialog */}
                      <Dialog open={reassignOpen} onOpenChange={setReassignOpen}>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Reassign Driver</DialogTitle>
                          </DialogHeader>
                          <div className="w-full space-y-4">
                            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded">
                              <p className="text-sm text-yellow-800">
                                <strong>Current driver:</strong> {rideDriverDetails?.fullName || assignedDriver?.fullName || 'Unknown'}
                              </p>
                              <p className="text-xs text-yellow-700 mt-1">
                                They will be notified of the reassignment
                              </p>
                            </div>
                            
                            {driversLoading ? (
                              <p className="text-sm text-gray-600">Loading drivers...</p>
                            ) : drivers.length === 0 ? (
                              <p className="text-sm text-gray-600">No other available drivers with {ride?.vehicleType || 'matching'} vehicle type</p>
                            ) : (
                              <>
                                <div className="space-y-2 max-h-64 overflow-y-auto">
                                  {drivers.map((driver: any) => (
                                    <div
                                      key={driver._id}
                                      onClick={() => setSelectedDriver(driver)}
                                      className={`p-3 border rounded cursor-pointer transition-all ${
                                        selectedDriver?._id === driver._id
                                          ? 'border-blue-600 bg-blue-50'
                                          : 'border-gray-200 hover:border-gray-400'
                                      }`}
                                    >
                                      <div className="flex items-center gap-3">
                                        <Avatar className="w-10 h-10">
                                          <AvatarImage src={driver.picture || '/placeholder.svg'} />
                                          <AvatarFallback>
                                            {driver.fullName
                                              .split(' ')
                                              .map((n: string) => n[0])
                                              .join('')}
                                          </AvatarFallback>
                                        </Avatar>
                                        <div className="flex-1">
                                          <p className="font-medium text-sm text-gray-900">{driver.fullName}</p>
                                          <p className="text-xs text-gray-600">{driver.phoneNumber}</p>
                                          {driver.vehicle && (
                                            <p className="text-xs text-gray-600">
                                              {driver.vehicle.make} {driver.vehicle.model}
                                            </p>
                                          )}
                                        </div>
                                        {selectedDriver?._id === driver._id && (
                                          <CheckCircle className="w-5 h-5 text-blue-600" />
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                                <div className="flex gap-2 pt-4">
                                  <Button
                                    variant="outline"
                                    className="rounded-none bg-transparent flex-1"
                                    onClick={() => {
                                      setReassignOpen(false)
                                      setSelectedDriver(null)
                                    }}
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    className="rounded-none bg-blue-600 hover:bg-blue-700 text-white flex-1"
                                    onClick={handleReassignDriver}
                                    disabled={!selectedDriver || reassigning}
                                  >
                                    {reassigning ? 'Reassigning...' : 'Reassign Driver'}
                                  </Button>
                                </div>
                              </>
                            )}
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  ) : (
                    <div className="text-sm text-gray-500 flex flex-col gap-2">
                      <div>No driver assigned</div>
                      <Button
                        variant="outline"
                        className="rounded-none bg-transparent"
                        onClick={() => {
                          setSelectedDriver(null)
                          setAssignOpen(true)
                        }}
                      >
                        Assign Driver
                      </Button>

                      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Assign Driver</DialogTitle>
                          </DialogHeader>
                          <div className="w-full space-y-4">
                            {driversLoading ? (
                              <p className="text-sm text-gray-600">Loading drivers...</p>
                            ) : drivers.length === 0 ? (
                              <p className="text-sm text-gray-600">No available drivers with {ride?.vehicleType || 'matching'} vehicle type</p>
                            ) : (
                              <>
                                <div className="space-y-2 max-h-64 overflow-y-auto">
                                  {drivers.map((driver: any) => (
                                    <div
                                      key={driver._id}
                                      onClick={() => setSelectedDriver(driver)}
                                      className={`p-3 border rounded cursor-pointer transition-all ${
                                        selectedDriver?._id === driver._id
                                          ? 'border-blue-600 bg-blue-50'
                                          : 'border-gray-200 hover:border-gray-400'
                                      }`}
                                    >
                                      <div className="flex items-center gap-3">
                                        <Avatar className="w-10 h-10">
                                          <AvatarImage src={driver.picture || '/placeholder.svg'} />
                                          <AvatarFallback>
                                            {driver.fullName
                                              .split(' ')
                                              .map((n: string) => n[0])
                                              .join('')}
                                          </AvatarFallback>
                                        </Avatar>
                                        <div className="flex-1">
                                          <p className="font-medium text-sm text-gray-900">{driver.fullName}</p>
                                          <p className="text-xs text-gray-600">{driver.phoneNumber}</p>
                                          {driver.vehicle && (
                                            <p className="text-xs text-gray-600">
                                              {driver.vehicle.make} {driver.vehicle.model}
                                            </p>
                                          )}
                                        </div>
                                        {selectedDriver?._id === driver._id && (
                                          <CheckCircle className="w-5 h-5 text-blue-600" />
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                                <div className="flex gap-2 pt-4">
                                  <Button
                                    variant="outline"
                                    className="rounded-none bg-transparent flex-1"
                                    onClick={() => {
                                      setAssignOpen(false)
                                      setSelectedDriver(null)
                                    }}
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    className="rounded-none bg-blue-600 hover:bg-blue-700 text-white flex-1"
                                    onClick={handleAssignDriver}
                                    disabled={!selectedDriver || assigning}
                                  >
                                    {assigning ? 'Assigning...' : 'Assign'}
                                  </Button>
                                </div>
                              </>
                            )}
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Customer Card - Remaining code continues... */}
              <Card className="rounded-none shadow-none">
                <CardHeader>
                  <CardTitle>Customer</CardTitle>
                </CardHeader>
                <CardContent>
                  {customerObj ? (
                    <div
                      className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 p-2 -m-2 rounded"
                      onClick={() => {
                        if (customerObj?._id) navigateTo('customer-detail', { id: customerObj._id })
                      }}
                    >
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={customerAvatar || '/placeholder.svg'} className="rounded-full" />
                        <AvatarFallback className="rounded-full">
                          {customerName
                            .toString()
                            .split(' ')
                            .map((n: string) => n[0])
                            .join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{customerName}</p>
                        {originalCustomerData?.rating && (
                          <div className="flex items-center gap-1 mt-1">
                            <Star className="w-4 h-4 text-yellow-500 fill-current" />
                            <span className="text-sm text-gray-600">{originalCustomerData.rating}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">No customer information available</p>
                  )}
                  <div className="mt-4 space-y-2">
                    {customerPhone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-gray-400" />
                        <span className="text-sm text-gray-600">{customerPhone}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
            {/* Timeline */}
            <Card className="rounded-none shadow-none">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Ride Timeline
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {ride.timeline && ride.timeline.length > 0 ? (
                    ride.timeline.map((event: any, index: number) => (
                      <div key={index} className="flex items-center gap-4">
                        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">{event.event}</p>
                          <p className="text-sm text-gray-500">
                            {event.timestamp ? new Date(event.timestamp).toLocaleString() : 'Time not available'}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-gray-500">No timeline available for this ride.</div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Notes */}
            {ride.notes && (
              <Card className="rounded-none shadow-none">
                <CardHeader>
                  <CardTitle>Ride Notes</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700">{ride.notes}</p>
                </CardContent>
              </Card>
            )}
          {/* </div> */}

            {/* Remaining sections like Timeline, Notes, etc. would continue here but truncated for brevity */}
          </div>

          {/* Right Column sections would continue here */}
          {/* Right Column - Fare and Ratings */}
          <div className="space-y-6">
            {/* Fare Breakdown - Only for non-recreational trips */}
            {!ride.isRecreationalTrip ? (
              <Card className="rounded-none shadow-none">
                <CardHeader>
                  <CardTitle>Fare Breakdown</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {fareTotal !== null ? (
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-gray-900">Total</span>
                        <span className="font-bold text-gray-900 text-lg">{typeof fareTotal === 'number' ? `$${fareTotal}` : fareTotal}</span>
                      </div>
                      {ride.payment && (
                        <div className="text-sm text-gray-600 mt-2">Payment record: {ride.payment?.method || JSON.stringify(ride.payment)}</div>
                      )}
                    </div>
                  ) : (
                    <div className="p-4 text-gray-500">No fare information available.</div>
                  )}
                </CardContent>
              </Card>
            ) : (
              /* Recreational Trip Stats */
              <Card className="rounded-none shadow-none">
                <CardHeader>
                  <CardTitle>
                    {ride.isPrivate ? 'Private Trip Details' : 'Trip Booking Stats'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Trip Type:</span>
                    <Badge className={ride.isPrivate ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'}>
                      {ride.isPrivate ? 'Private' : 'Shared'}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Total Seats:</span>
                    <span className="text-gray-900 font-medium">{ride.totalSeats || 0}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Confirmed Seats:</span>
                    <span className="text-gray-900 font-medium">{ride.confirmedSeats || 0}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Available Seats:</span>
                    <span className="text-gray-900 font-medium">
                      {(ride.totalSeats || 0) - (ride.confirmedSeats || 0)}
                    </span>
                  </div>
                  
                  <div className="pt-3 border-t border-gray-200">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Price per Seat:</span>
                      <span className="text-gray-900 font-medium">${ride.pricePerSeat || 0}</span>
                    </div>
                  </div>
                  
                  {ride.isPrivate && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Total Paid:</span>
                      <span className="text-green-600 font-bold text-lg">
                        ${ride.totalFare || 0}
                      </span>
                    </div>
                  )}
                  
                  {!ride.isPrivate && (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Confirmed Bookings:</span>
                        <span className="text-gray-900 font-medium">{ride.confirmedBookings || 0}</span>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Pending Bookings:</span>
                        <span className="text-orange-600 font-medium">{ride.pendingBookings || 0}</span>
                      </div>
                      
                      <div className="flex items-center justify-between pt-2 border-t">
                        <span className="text-gray-600">Total Revenue:</span>
                        <span className="text-green-600 font-bold text-lg">
                          ${ride.totalFare || 0}
                        </span>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Payment Information - Only for non-recreational trips */}
            {!ride.isRecreationalTrip ? (
              <Card className="rounded-none shadow-none">
                <CardHeader>
                  <CardTitle>Payment Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Method:</span>
                    <span className="text-gray-900 font-medium">{ride.payment?.method || 'Not specified'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Amount:</span>
                    <span className="text-gray-900 font-medium">${ride.payment?.amount || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Status:</span>
                    <Badge
                      className={
                        ride.payment?.status === 'Paid' || ride.payment?.status === 'paid'
                          ? 'bg-green-100 text-green-800'
                          : ride.payment?.status === 'Pending' || ride.payment?.status === 'pending'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                      }
                    >
                      {ride.payment?.status || 'Unknown'}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ) : (
              /* Bookings List for Recreational Trips */
              <Card className="rounded-none shadow-none">
                <CardHeader>
                  <CardTitle>Passenger List</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {ride.registeredUsers && ride.registeredUsers.length > 0 ? (
                    ride.registeredUsers.map((booking: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-3 border border-gray-200 rounded">
                        <div className="flex-1">
                          <p className="font-medium text-gray-900 text-sm">
                            {booking.customer?.fullName || booking.customer?.name || 'Unknown'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {booking.seatsBooked} seat(s)
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-gray-900">
                            ${booking.paidAmount || 0}
                          </p>
                          <Badge
                            className={`text-xs ${
                              booking.paymentStatus === 'Paid'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-yellow-100 text-yellow-800'
                            }`}
                          >
                            {booking.paymentStatus}
                          </Badge>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500 p-3">No bookings yet</p>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Ratings (if available) */}
            {(ride.rideRating || ride.driverRating || ride.customerRating) && (
              <Card className="rounded-none shadow-none">
                <CardHeader>
                  <CardTitle>Ratings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {ride.rideRating && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Overall Ride</span>
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-yellow-500 fill-current" />
                        <span className="font-medium text-gray-900">{ride.rideRating}</span>
                      </div>
                    </div>
                  )}
                  {ride.driverRating && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Driver Rating</span>
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-yellow-500 fill-current" />
                        <span className="font-medium text-gray-900">{ride.driverRating}</span>
                      </div>
                    </div>
                  )}
                  {ride.customerRating && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Customer Rating</span>
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-yellow-500 fill-current" />
                        <span className="font-medium text-gray-900">{ride.customerRating}</span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Quick Actions */}
            <Card className="rounded-none shadow-none">
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-none disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => {
                    window.open(`/track/booking/${rideId}`, '_blank')
                  }}
                  disabled={!isTrackingAvailable}
                  title={!isTrackingAvailable ? 'Tracking available only when ride is in progress' : 'Click to track ride in real-time'}
                >
                  Track Ride Live
                </Button>
                <Button className="w-full bg-orange-600 hover:bg-orange-700 text-white rounded-none">
                  Generate Invoice
                </Button>
                <Button
                  onClick={handleCancelRideByAdmin}
                  disabled={!canAdminCancelRide(rideStatus) || cancellingRide}
                  className="w-full bg-red-600 hover:bg-red-700 text-white rounded-none disabled:opacity-50 disabled:cursor-not-allowed"
                  title={
                    canAdminCancelRide(rideStatus)
                      ? "Cancel ride before driver starts"
                      : "Ride cannot be cancelled after it has started or finished"
                  }
                >
                  {cancellingRide ? "Cancelling Ride..." : "Cancel Ride (Admin)"}
                </Button>
                <Button variant="outline" className="w-full rounded-none bg-transparent">
                  Contact Driver
                </Button>
                <Button variant="outline" className="w-full rounded-none bg-transparent">
                  Contact Customer
                </Button>
                <Button variant="outline" className="w-full rounded-none bg-transparent text-red-600 border-red-200">
                  Report Issue
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}