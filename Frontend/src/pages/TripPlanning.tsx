"use client"

import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import axios from "axios"
import {
  Calendar,
  MapPin,
  Users,
  DollarSign,
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle,
  Clock,
  Navigation,
  Info,
  UserPlus,
  Lock,
  Ticket,
  History,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { defaultServiceAvailability, fetchServiceAvailability } from "@/lib/serviceAvailability"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"

// const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:5000"
const BACKEND_URL = "http://localhost:5000"

interface Trip {
  _id: string
  tripName: string
  description?: string
  startLocation: string
  endLocation: string
  startDateTime: string
  endDateTime?: string
  pricePerSeat: number
  totalSeats: number
  bookedSeats: number
  status: "upcoming" | "ongoing" | "completed" | "cancelled"
  distance?: string
  duration?: string
  startCoordinates?: { lat: number; lng: number }
  endCoordinates?: { lat: number; lng: number }
  isPrivate?: boolean
  privateOwner?: string
  registeredUsers?: Array<{
    customer: string
    seatsBooked: number
    paymentStatus: string
    paymentIntentId?: string
  }>
}

interface UserBooking {
  tripId: string
  seatsBooked: number
  paymentStatus: string
  registeredAt: string
  paymentIntentId?: string
}

const TripPlanning = () => {
  const [trips, setTrips] = useState<Trip[]>([])
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isBooking, setIsBooking] = useState(false)
  const [seatsToBook, setSeatsToBook] = useState(1)
  const [bookingMode, setBookingMode] = useState<"shared" | "private">("shared")
  const [privateGroupSize, setPrivateGroupSize] = useState(4)
  const [userBookings, setUserBookings] = useState<Map<string, UserBooking>>(new Map())
  const [activeTab, setActiveTab] = useState<"available" | "booked">("available")
  const [bookedTrips, setBookedTrips] = useState<Trip[]>([])
  
  // Cancel dialog states
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [cancelLoading, setCancelLoading] = useState(false)
  const [tripToCancel, setTripToCancel] = useState<Trip | null>(null)
  const [seatsToCancel, setSeatsToCancel] = useState(1)
  const [seatCancelError, setSeatCancelError] = useState('')
  const [isServiceEnabled, setIsServiceEnabled] = useState(defaultServiceAvailability.recreationalTrip)
  
  const navigate = useNavigate()
  const { toast } = useToast()

  const getAuthToken = () => {
    if (typeof window === "undefined") return null
    return localStorage.getItem("token") || localStorage.getItem("authToken") || null
  }

  const getCurrentUserId = () => {
    if (typeof window === "undefined") return null
    const userStr = localStorage.getItem("user")
    if (userStr) {
      try {
        const user = JSON.parse(userStr)
        return user._id || user.id || null
      } catch (e) {
        return null
      }
    }
    return null
  }

  useEffect(() => {
    fetchTrips()
    fetchUserBookings()
  }, [])

  useEffect(() => {
    const loadAvailability = async () => {
      const availability = await fetchServiceAvailability(BACKEND_URL)
      setIsServiceEnabled(availability.recreationalTrip)
    }
    loadAvailability()
  }, [])

  const fetchTrips = async () => {
    try {
      setIsLoading(true)
      const token = getAuthToken()

      if (!token) {
        toast({
          title: "Authentication Required",
          description: "Please log in to view trips",
          variant: "destructive",
        })
        navigate("/login-phone-verification")
        return
      }

      const response = await axios.get(`${BACKEND_URL}/api/recreationaltrips`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { status: "upcoming" },
      })

      if (response.data.success) {
        const allTrips = response.data.data || []
        setTrips(allTrips)
      }
    } catch (error: any) {
      console.error("Error fetching trips:", error)
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to load trips",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const fetchUserBookings = async () => {
    try {
      const token = getAuthToken()
      if (!token) return

      // Fetch user's booked trips
      const response = await axios.get(`${BACKEND_URL}/api/recreationaltrips/my-trips`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.data.success) {
        const { sharedTrips = [], privateTrips = [] } = response.data.data
        const allBookedTrips = [...sharedTrips, ...privateTrips]
        setBookedTrips(allBookedTrips)

        // Create a map of user bookings for quick lookup
        const userId = getCurrentUserId()
        const bookingsMap = new Map<string, UserBooking>()

        allBookedTrips.forEach((trip: Trip) => {
          if (trip.registeredUsers) {
            const userBooking = trip.registeredUsers.find(
              (booking) => booking.customer === userId
            )
            if (userBooking) {
              bookingsMap.set(trip._id, {
                tripId: trip._id,
                seatsBooked: userBooking.seatsBooked,
                paymentStatus: userBooking.paymentStatus,
                registeredAt: new Date().toISOString(),
                paymentIntentId: userBooking.paymentIntentId,
              })
            }
          }
        })

        setUserBookings(bookingsMap)
      }
    } catch (error: any) {
      console.error("Error fetching user bookings:", error)
      // Don't show error toast for this as it's a background fetch
    }
  }

  const getUserBookingForTrip = (tripId: string): UserBooking | undefined => {
    return userBookings.get(tripId)
  }

  const getTotalUserSeatsForTrip = (tripId: string): number => {
    const booking = userBookings.get(tripId)
    return booking?.seatsBooked || 0
  }

  const handleTripClick = (trip: Trip) => {
    setSelectedTrip(trip)
    setSeatsToBook(1)
    setBookingMode("shared")
    setPrivateGroupSize(4)
  }

  const handleBookTrip = async () => {
    if (!selectedTrip) return
    if (!isServiceEnabled) {
      toast({
        title: "Service Unavailable",
        description: "Recreational trip service is temporarily unavailable.",
        variant: "destructive",
      })
      return
    }

    const totalUserSeats = getTotalUserSeatsForTrip(selectedTrip._id)

    if (bookingMode === "shared") {
      const availableSeats = selectedTrip.totalSeats - selectedTrip.bookedSeats
      if (seatsToBook > availableSeats) {
        toast({
          title: "Not Enough Seats",
          description: `Only ${availableSeats} seat(s) available`,
          variant: "destructive",
        })
        return
      }

      // Production check: Warn if booking many seats relative to total
      if (seatsToBook + totalUserSeats > selectedTrip.totalSeats * 0.5) {
        const confirmBooking = window.confirm(
          `You're about to book ${seatsToBook} seat(s). You already have ${totalUserSeats} seat(s) booked. Continue?`
        )
        if (!confirmBooking) return
      }
    }

    try {
      setIsBooking(true)
      const token = getAuthToken()

      if (!token) {
        toast({
          title: "Authentication Required",
          description: "Please log in to book",
          variant: "destructive",
        })
        navigate("/login-phone-verification")
        return
      }

      if (bookingMode === "private") {
        // Book a private/separate trip
        const response = await axios.post(
          `${BACKEND_URL}/api/recreationaltrips/book-private/${selectedTrip._id}`,
          {
            groupSize: privateGroupSize,
            paymentMethod: "Card",
          },
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        )

        if (response.data.clientSecret) {
          const bookingId = response.data.bookingId || response.data.privateTripId
          navigate(`/payment?bookingId=${bookingId}`, {
            state: {
              clientSecret: response.data.clientSecret,
              tripId: response.data.privateTripId || selectedTrip._id,
              tripName: `${selectedTrip.tripName} (Private)`,
              seats: privateGroupSize,
              amount: selectedTrip.pricePerSeat * privateGroupSize,
              type: "recreational-trip-private",
              isPrivate: true,
              startLocation: selectedTrip.startLocation,
              endLocation: selectedTrip.endLocation,
              startDateTime: selectedTrip.startDateTime,
            },
          })

          toast({
            title: "Redirecting to Payment",
            description: "Complete your payment to confirm the private trip",
          })
        }
      } else {
        // Book shared trip (allows multiple bookings from same user)
        const response = await axios.post(
          `${BACKEND_URL}/api/recreationaltrips/book/${selectedTrip._id}`,
          {
            seats: seatsToBook,
            paymentMethod: "Card",
          },
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        )

        if (response.data.clientSecret) {
          const bookingId = response.data.bookingId || selectedTrip._id
          navigate(`/payment?bookingId=${bookingId}`, {
            state: {
              clientSecret: response.data.clientSecret,
              tripId: response.data.tripId || selectedTrip._id,
              tripName: selectedTrip.tripName,
              seats: seatsToBook,
              amount: selectedTrip.pricePerSeat * seatsToBook,
              type: "recreational-trip",
              startLocation: selectedTrip.startLocation,
              endLocation: selectedTrip.endLocation,
              startDateTime: selectedTrip.startDateTime,
            },
          })

          toast({
            title: "Redirecting to Payment",
            description: "Complete your payment to confirm your booking",
          })
        }
      }
    } catch (error: any) {
      console.error("Error booking trip:", error)
      toast({
        title: "Booking Failed",
        description: error.response?.data?.message || "Failed to create booking",
        variant: "destructive",
      })
    } finally {
      setIsBooking(false)
    }
  }

  const handleCancelClick = (trip: Trip) => {
    const userBooking = getUserBookingForTrip(trip._id)
    if (!userBooking) return

    setTripToCancel(trip)
    setSeatCancelError('')
    
    // For shared trips, initialize seat cancellation
    if (!trip.isPrivate) {
      const totalSeats = userBooking.seatsBooked
      setSeatsToCancel(totalSeats)
    } else {
      // For private trips, always cancel all seats
      setSeatsToCancel(userBooking.seatsBooked)
    }
    
    setShowCancelDialog(true)
  }

  const validateSeatsToCancel = () => {
    if (!tripToCancel) {
      return true
    }

    const userBooking = getUserBookingForTrip(tripToCancel._id)
    if (!userBooking) return false

    const totalSeats = userBooking.seatsBooked
    const isPrivate = tripToCancel.isPrivate
    
    // For private trips, no validation needed (always cancel all)
    if (isPrivate) {
      return true
    }
    
    if (!seatsToCancel || seatsToCancel < 1) {
      setSeatCancelError('Please enter at least 1 seat to cancel')
      return false
    }
    
    if (seatsToCancel > totalSeats) {
      setSeatCancelError(`You can only cancel up to ${totalSeats} seat${totalSeats > 1 ? 's' : ''}`)
      return false
    }
    
    if (!Number.isInteger(Number(seatsToCancel))) {
      setSeatCancelError('Please enter a whole number')
      return false
    }
    
    setSeatCancelError('')
    return true
  }

  const confirmCancel = async () => {
    if (!tripToCancel) return

    const userBooking = getUserBookingForTrip(tripToCancel._id)
    if (!userBooking) return

    // Validate seats for shared trips
    if (!tripToCancel.isPrivate) {
      if (!validateSeatsToCancel()) {
        return
      }
    }

    try {
      setCancelLoading(true)
      const token = getAuthToken()

      if (!token) {
        toast({
          title: "Authentication Required",
          description: "Please log in to cancel booking",
          variant: "destructive",
        })
        return
      }

      const requestData: any = {
        paymentIntentId: userBooking.paymentIntentId,
      }

      // For private trips, cancel the entire trip
      if (tripToCancel.isPrivate) {
        // Private trip cancellation
        const response = await axios.delete(
          `${BACKEND_URL}/api/recreationaltrips/cancel-booking/${tripToCancel._id}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            data: requestData,
          }
        )

        toast({
          title: "Private Trip Cancelled",
          description: response.data.message || "Your private trip has been cancelled and refund will be processed.",
        })
      } else {
        // Shared trip - can cancel specific seats
        requestData.seatsToCancel = parseInt(seatsToCancel.toString())

        const response = await axios.delete(
          `${BACKEND_URL}/api/recreationaltrips/cancel-booking/${tripToCancel._id}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            data: requestData,
          }
        )

        const totalSeats = userBooking.seatsBooked
        const isPartialCancel = seatsToCancel < totalSeats
        
        if (isPartialCancel) {
          toast({
            title: "Seats Cancelled",
            description: `${seatsToCancel} seat${seatsToCancel > 1 ? 's' : ''} cancelled. Refund will be processed within 5-7 business days.`,
          })
        } else {
          toast({
            title: "Booking Cancelled",
            description: "Your booking has been cancelled. Refund will be processed within 5-7 business days.",
          })
        }
      }

      setShowCancelDialog(false)
      setTripToCancel(null)
      
      // Refresh the trips and bookings
      await fetchTrips()
      await fetchUserBookings()
      
    } catch (error: any) {
      console.error('Cancel error:', error)
      toast({
        title: "Cancellation Failed",
        description: error.response?.data?.message || error.response?.data?.error || "Failed to cancel booking",
        variant: "destructive"
      })
    } finally {
      setCancelLoading(false)
    }
  }

  const canCancelTrip = (trip: Trip): boolean => {
    const userId = getCurrentUserId()
    if (!userId) {
      console.log("No user ID - cannot cancel")
      return false
    }

    // ✅ Check trip.registeredUsers FIRST (primary source)
    let userBooking = trip.registeredUsers?.find(
      (booking) => booking.customer.toString() === userId.toString()
    )

    // ✅ Fallback to userBookings Map if not found
    if (!userBooking) {
      const bookingFromMap = getUserBookingForTrip(trip._id)
      if (bookingFromMap) {
        userBooking = {
          customer: userId,
          seatsBooked: bookingFromMap.seatsBooked,
          paymentStatus: bookingFromMap.paymentStatus,
          paymentIntentId: bookingFromMap.paymentIntentId,
        }
      }
    }

    if (!userBooking) {
      console.log(`No booking found for trip ${trip._id}`)
      return false
    }

    // ✅ Added detailed logging
    console.log(`Checking cancel eligibility for trip ${trip._id}:`, {
      paymentStatus: userBooking.paymentStatus,
      tripStatus: trip.status,
      startDateTime: trip.startDateTime,
    })
    
    const isPaid = userBooking.paymentStatus === 'Paid'
    const isUpcoming = trip.status === 'upcoming'
    const notCancelled = trip.status !== 'cancelled'
    const tripNotStarted = new Date(trip.startDateTime) > new Date()
    
    return isPaid && isUpcoming && notCancelled && tripNotStarted
    // return true
  }

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return "Invalid date"
      return date.toLocaleDateString("en-US", {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    } catch (e) {
      return "Invalid date"
    }
  }

  const formatTime = (dateString: string) => {
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return "Invalid time"
      return date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      })
    } catch (e) {
      return "Invalid time"
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "upcoming":
        return "bg-blue-100 text-blue-800"
      case "ongoing":
        return "bg-orange-100 text-orange-800"
      case "completed":
        return "bg-green-100 text-green-800"
      case "cancelled":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case "Paid":
        return "bg-green-100 text-green-800"
      case "Pending":
        return "bg-yellow-100 text-yellow-800"
      case "Refunded":
        return "bg-purple-100 text-purple-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-[#f97015] mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Loading trips...</p>
        </div>
      </div>
    )
  }

  if (selectedTrip) {
    const availableSeats = selectedTrip.totalSeats - selectedTrip.bookedSeats
    const totalAmount = bookingMode === "private" 
      ? selectedTrip.pricePerSeat * privateGroupSize
      : selectedTrip.pricePerSeat * seatsToBook
    const userBooking = getUserBookingForTrip(selectedTrip._id)
    const totalUserSeats = getTotalUserSeatsForTrip(selectedTrip._id)
    const showCancelButton = canCancelTrip(selectedTrip)

    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          {!isServiceEnabled && (
            <div className="mb-6 rounded-xl border-2 border-red-200 bg-red-50 p-4">
              <p className="text-sm font-medium text-red-800">
                Recreational trip service is temporarily unavailable. Booking is disabled for now.
              </p>
            </div>
          )}

          {/* Header */}
          <div className="flex items-center gap-4 mb-6">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSelectedTrip(null)}
              className="h-10 w-10"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold text-gray-900">Trip Details</h1>
          </div>

          {/* User's Existing Booking Alert */}
          {userBooking && (
            <Card className="mb-6 border-2 border-blue-200 bg-blue-50">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Ticket className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="font-semibold text-blue-900 mb-1">You have an existing booking</h4>
                    <p className="text-sm text-blue-700">
                      You've already booked <strong>{totalUserSeats} seat(s)</strong> for this trip.
                      {userBooking.paymentStatus === "Paid" && " Payment confirmed ✓"}
                      {userBooking.paymentStatus === "Pending" && " Payment pending"}
                    </p>
                    <p className="text-xs text-blue-600 mt-1">
                      You can book additional seats if available.
                    </p>
                  </div>
                  <Badge className={getPaymentStatusColor(userBooking.paymentStatus)}>
                    {userBooking.paymentStatus}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Trip Details Card */}
          <Card className="mb-6 shadow-lg border-0">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">{selectedTrip.tripName}</h2>
                  <div className="flex items-center gap-2">
                    <Badge className={`${getStatusColor(selectedTrip.status)} rounded-md`}>
                      {selectedTrip.status.charAt(0).toUpperCase() + selectedTrip.status.slice(1)}
                    </Badge>
                    {selectedTrip.isPrivate && (
                      <Badge className="bg-purple-100 text-purple-800 rounded-md">
                        <Lock className="h-3 w-3 mr-1" />
                        Private
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold text-[#f97015]">
                    {/* PKR {selectedTrip.pricePerSeat.toLocaleString()} */}
                    ${selectedTrip.pricePerSeat.toFixed(2)}
                  </div>
                  <div className="text-sm text-gray-500">per seat</div>
                </div>
              </div>

              {selectedTrip.description && (
                <p className="text-gray-600 mb-6 leading-relaxed">{selectedTrip.description}</p>
              )}

              {/* Route Information */}
              <div className="space-y-4 mb-6">
                <div className="flex items-start gap-3 p-4 bg-green-50 rounded-xl border border-green-200">
                  <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <MapPin className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="text-xs font-semibold text-green-700 mb-1">Starting Point</div>
                    <div className="font-semibold text-gray-900">{selectedTrip.startLocation}</div>
                  </div>
                </div>

                <div className="flex justify-center">
                  <div className="w-0.5 h-8 bg-gray-300"></div>
                </div>

                <div className="flex items-start gap-3 p-4 bg-red-50 rounded-xl border border-red-200">
                  <div className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <Navigation className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="text-xs font-semibold text-red-700 mb-1">Destination</div>
                    <div className="font-semibold text-gray-900">{selectedTrip.endLocation}</div>
                  </div>
                </div>
              </div>

              {/* Trip Info Grid */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="p-4 bg-gray-50 rounded-xl">
                  <div className="flex items-center gap-2 text-gray-600 mb-1">
                    <Calendar className="h-4 w-4" />
                    <span className="text-xs font-semibold">Departure</span>
                  </div>
                  <div className="font-semibold text-gray-900">{formatDate(selectedTrip.startDateTime)}</div>
                  <div className="text-sm text-gray-600">{formatTime(selectedTrip.startDateTime)}</div>
                </div>

                {selectedTrip.endDateTime && (
                  <div className="p-4 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-2 text-gray-600 mb-1">
                      <Calendar className="h-4 w-4" />
                      <span className="text-xs font-semibold">Return</span>
                    </div>
                    <div className="font-semibold text-gray-900">{formatDate(selectedTrip.endDateTime)}</div>
                    <div className="text-sm text-gray-600">{formatTime(selectedTrip.endDateTime)}</div>
                  </div>
                )}

                {selectedTrip.duration && (
                  <div className="p-4 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-2 text-gray-600 mb-1">
                      <Clock className="h-4 w-4" />
                      <span className="text-xs font-semibold">Duration</span>
                    </div>
                    <div className="font-semibold text-gray-900">{selectedTrip.duration}</div>
                  </div>
                )}

                {selectedTrip.distance && (
                  <div className="p-4 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-2 text-gray-600 mb-1">
                      <MapPin className="h-4 w-4" />
                      <span className="text-xs font-semibold">Distance</span>
                    </div>
                    <div className="font-semibold text-gray-900">{selectedTrip.distance}</div>
                  </div>
                )}
              </div>

              {/* Cancel Button - Show for existing paid bookings */}
              {showCancelButton && (
                <div className="mb-6">
                  <Button
                    variant="destructive"
                    onClick={() => handleCancelClick(selectedTrip)}
                    className="w-full"
                  >
                    <X className="h-4 w-4 mr-2" />
                    {selectedTrip.isPrivate ? 'Cancel Private Trip' : 'Cancel Booking'}
                  </Button>
                  <div className="flex items-start gap-2 p-2 mt-2 bg-amber-50 rounded text-xs text-amber-800">
                    <AlertCircle className="h-3 w-3 mt-0.5" />
                    <span>
                      {selectedTrip.isPrivate 
                        ? 'Cancelling will refund your entire private trip booking.'
                        : 'You can cancel individual seats or your entire booking. Refund will be processed according to our cancellation policy.'}
                    </span>
                  </div>
                </div>
              )}

              {/* Booking Mode Tabs */}
              <Tabs value={bookingMode} onValueChange={(value) => setBookingMode(value as "shared" | "private")} className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="shared" className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Shared Trip
                  </TabsTrigger>
                  <TabsTrigger value="private" className="flex items-center gap-2">
                    <Lock className="h-4 w-4" />
                    Private Trip
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="shared" className="space-y-6">
                  {/* Seats Information */}
                  <div className="p-4 bg-blue-50 rounded-xl border-2 border-blue-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Users className="h-5 w-5 text-blue-600" />
                        <span className="font-semibold text-blue-900">Available Seats</span>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-blue-900">{availableSeats}</div>
                        <div className="text-xs text-blue-700">out of {selectedTrip.totalSeats}</div>
                      </div>
                    </div>
                  </div>

                  {/* Seat Selection */}
                  {availableSeats > 0 && (
                    <div className="space-y-4">
                      <label className="block text-sm font-semibold text-gray-700">
                        Number of Seats to Book
                      </label>
                      <div className="flex items-center gap-4">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setSeatsToBook(Math.max(1, seatsToBook - 1))}
                          disabled={seatsToBook <= 1}
                          className="h-12 w-12"
                        >
                          -
                        </Button>
                        <div className="flex-1 text-center">
                          <div className="text-3xl font-bold text-gray-900">{seatsToBook}</div>
                          <div className="text-xs text-gray-500">seat(s)</div>
                        </div>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setSeatsToBook(Math.min(availableSeats, seatsToBook + 1))}
                          disabled={seatsToBook >= availableSeats}
                          className="h-12 w-12"
                        >
                          +
                        </Button>
                      </div>
                      <div className="p-3 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600 text-center">
                          You'll share this trip with other travelers
                          {totalUserSeats > 0 && ` (You currently have ${totalUserSeats} seat(s) booked)`}
                        </p>
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="private" className="space-y-6">
                  {/* Private Trip Info */}
                  <div className="p-4 bg-purple-50 rounded-xl border-2 border-purple-200">
                    <div className="flex items-start gap-3">
                      <Lock className="h-5 w-5 text-purple-600 mt-0.5" />
                      <div>
                        <h4 className="font-semibold text-purple-900 mb-1">Private Trip</h4>
                        <p className="text-sm text-purple-700">
                          Book a dedicated trip just for your group. Same route, exclusive experience!
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Group Size Selection */}
                  <div className="space-y-4">
                    <label className="block text-sm font-semibold text-gray-700">
                      Group Size
                    </label>
                    <div className="flex items-center gap-4">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setPrivateGroupSize(Math.max(1, privateGroupSize - 1))}
                        disabled={privateGroupSize <= 1}
                        className="h-12 w-12"
                      >
                        -
                      </Button>
                      <div className="flex-1 text-center">
                        <div className="text-3xl font-bold text-gray-900">{privateGroupSize}</div>
                        <div className="text-xs text-gray-500">people</div>
                      </div>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setPrivateGroupSize(privateGroupSize + 1)}
                        className="h-12 w-12"
                      >
                        +
                      </Button>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-600 text-center">
                        This trip will be exclusively for your group
                      </p>
                    </div>
                  </div>

                  {/* Benefits List */}
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-gray-700">Private Trip Benefits:</h4>
                    <ul className="space-y-2">
                      <li className="flex items-start gap-2 text-sm text-gray-600">
                        <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <span>Exclusive trip just for your group</span>
                      </li>
                      <li className="flex items-start gap-2 text-sm text-gray-600">
                        <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <span>Flexible scheduling options</span>
                      </li>
                      <li className="flex items-start gap-2 text-sm text-gray-600">
                        <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <span>Privacy and comfort for your party</span>
                      </li>
                      <li className="flex items-start gap-2 text-sm text-gray-600">
                        <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <span>Same great route and experience</span>
                      </li>
                    </ul>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Booking Summary & Action */}
          {(bookingMode === "private" || availableSeats > 0) ? (
            <Card className="shadow-lg border-0">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Price per seat</span>
                    {/* <span className="font-semibold">PKR {selectedTrip.pricePerSeat.toLocaleString()}</span> */}
                    <span className="font-semibold">${selectedTrip.pricePerSeat.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">
                      {bookingMode === "private" ? "Group size" : "Number of seats"}
                    </span>
                    <span className="font-semibold">
                      × {bookingMode === "private" ? privateGroupSize : seatsToBook}
                    </span>
                  </div>
                  {bookingMode === "private" && (
                    <div className="p-3 bg-purple-50 rounded-lg">
                      <div className="flex items-center gap-2 justify-center text-purple-700">
                        <Lock className="h-4 w-4" />
                        <span className="text-sm font-semibold">Private Trip Booking</span>
                      </div>
                    </div>
                  )}
                  <div className="border-t pt-4">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-lg font-bold text-gray-900">Total Amount</span>
                      <span className="text-2xl font-bold text-[#f97015]">
                        {/* PKR {totalAmount.toLocaleString()} */}
                        ${totalAmount.toFixed(2)}
                      </span>
                    </div>
                    <Button
                      onClick={handleBookTrip}
                      disabled={isBooking || !isServiceEnabled}
                      className="w-full bg-[#f97015] hover:bg-[#e8640f] text-white font-bold py-4 rounded-xl transition-all shadow-lg"
                    >
                      {isBooking ? (
                        <span className="flex items-center justify-center gap-2">
                          <Loader2 className="h-5 w-5 animate-spin" />
                          Processing...
                        </span>
                      ) : (
                        <span className="flex items-center justify-center gap-2">
                          <DollarSign className="h-5 w-5" />
                          {!isServiceEnabled
                            ? "Service Unavailable"
                            : userBooking
                            ? "Book Additional Seats"
                            : "Proceed to Payment"}
                        </span>
                      )}
                    </Button>
                    <p className="text-xs text-center text-gray-500 mt-3">
                      Secure payment • Instant confirmation
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="shadow-lg border-0 bg-red-50 border-red-200">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 text-red-800 mb-4">
                  <AlertCircle className="h-6 w-6" />
                  <div>
                    <div className="font-semibold">Shared Trip Fully Booked</div>
                    <div className="text-sm">All seats have been reserved for the shared trip</div>
                  </div>
                </div>
                <Button
                  onClick={() => setBookingMode("private")}
                  variant="outline"
                  className="w-full border-purple-300 text-purple-700 hover:bg-purple-50"
                >
                  <Lock className="h-4 w-4 mr-2" />
                  Book as Private Trip Instead
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/dashboard")}
            className="h-10 w-10"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Trip Planning</h1>
            <p className="text-gray-600">Discover and book exciting recreational trips</p>
          </div>
        </div>

        {/* Tabs for Available and Booked Trips */}
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "available" | "booked")} className="w-full mb-6">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="available" className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Available Trips ({trips.filter(t => !t.isPrivate).length})
            </TabsTrigger>
            <TabsTrigger value="booked" className="flex items-center gap-2">
              <History className="h-4 w-4" />
              My Bookings ({bookedTrips.length})
            </TabsTrigger>
          </TabsList>

          {/* Available Trips Tab */}
          <TabsContent value="available" className="mt-6">
            {trips.filter(t => !t.isPrivate).length === 0 ? (
              <Card className="shadow-lg border-0">
                <CardContent className="p-12 text-center">
                  <Info className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">No Trips Available</h3>
                  <p className="text-gray-600">
                    There are no upcoming trips at the moment. Check back soon for new adventures!
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {trips.filter(t => !t.isPrivate).map((trip) => {
                  const availableSeats = trip.totalSeats - trip.bookedSeats
                  const userBooking = getUserBookingForTrip(trip._id)
                  const hasBooking = !!userBooking
                  const showCancel = canCancelTrip(trip)
                  
                  return (
                    <Card
                      key={trip._id}
                      className="shadow-lg hover:shadow-xl transition-all border-0 overflow-hidden"
                    >
                      <div className={`h-3 ${hasBooking ? 'bg-gradient-to-r from-blue-500 to-blue-600' : 'bg-gradient-to-r from-[#f97015] to-[#e8640f]'}`}></div>
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <h3 
                            className="text-xl font-bold text-gray-900 flex-1 pr-2 cursor-pointer hover:text-[#f97015]"
                            onClick={() => handleTripClick(trip)}
                          >
                            {trip.tripName}
                          </h3>
                          <Badge className={`${getStatusColor(trip.status)} rounded-md shrink-0`}>
                            {trip.status}
                          </Badge>
                        </div>

                        {hasBooking && (
                          <div className="mb-4 p-2 bg-blue-50 rounded-lg border border-blue-200">
                            <div className="flex items-center gap-2 text-blue-700">
                              <Ticket className="h-4 w-4" />
                              <span className="text-xs font-semibold">
                                You booked {userBooking.seatsBooked} seat(s)
                              </span>
                            </div>
                          </div>
                        )}

                        {trip.description && (
                          <p className="text-sm text-gray-600 mb-4 line-clamp-2">{trip.description}</p>
                        )}

                        <div className="space-y-3 mb-4">
                          <div className="flex items-center gap-2 text-sm">
                            <MapPin className="h-4 w-4 text-green-600" />
                            <span className="text-gray-600 truncate">{trip.startLocation}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <Navigation className="h-4 w-4 text-red-600" />
                            <span className="text-gray-600 truncate">{trip.endLocation}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <Calendar className="h-4 w-4 text-blue-600" />
                            <span className="text-gray-600">{formatDate(trip.startDateTime)}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t mb-4">
                          <div>
                            <div className="text-2xl font-bold text-[#f97015]">
                              {/* PKR {trip.pricePerSeat.toLocaleString()} */}
                              ${trip.pricePerSeat.toFixed(2)}
                            </div>
                            <div className="text-xs text-gray-500">per seat</div>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center gap-1 text-sm">
                              <Users className="h-4 w-4 text-gray-400" />
                              <span className="font-semibold text-gray-900">{availableSeats}</span>
                            </div>
                            <div className="text-xs text-gray-500">seats left</div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Button
                            onClick={() => handleTripClick(trip)}
                            className="w-full bg-[#f97015] hover:bg-[#e8640f] text-white"
                          >
                            View Details & Book
                          </Button>
                          
                          {showCancel && (
                            <Button
                              variant="destructive"
                              onClick={() => handleCancelClick(trip)}
                              className="w-full"
                            >
                              <X className="h-4 w-4 mr-2" />
                              Cancel Booking
                            </Button>
                          )}
                        </div>

                        {availableSeats === 0 && (
                          <div className="mt-4 p-2 bg-yellow-50 rounded-lg text-center border border-yellow-200">
                            <span className="text-xs font-semibold text-yellow-700">
                              Shared trip full • Private booking available
                            </span>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
          </TabsContent>

          {/* Booked Trips Tab */}
          <TabsContent value="booked" className="mt-6">
            {bookedTrips.length === 0 ? (
              <Card className="shadow-lg border-0">
                <CardContent className="p-12 text-center">
                  <History className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">No Bookings Yet</h3>
                  <p className="text-gray-600 mb-4">
                    You haven't booked any trips yet. Start exploring available trips!
                  </p>
                  <Button
                    onClick={() => setActiveTab("available")}
                    className="bg-[#f97015] hover:bg-[#e8640f] text-white"
                  >
                    Browse Available Trips
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {bookedTrips.map((trip) => {
                  const userBooking = getUserBookingForTrip(trip._id)
                  const availableSeats = trip.totalSeats - trip.bookedSeats
                  const showCancel = canCancelTrip(trip)
                  
                  return (
                    <Card
                      key={trip._id}
                      className="shadow-lg hover:shadow-xl transition-all border-2 border-blue-100 overflow-hidden"
                    >
                      <div className="h-3 bg-gradient-to-r from-blue-500 to-blue-600"></div>
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <h3 
                            className="text-xl font-bold text-gray-900 flex-1 pr-2 cursor-pointer hover:text-[#f97015]"
                            onClick={() => handleTripClick(trip)}
                          >
                            {trip.tripName}
                          </h3>
                          <div className="flex flex-col gap-1 items-end">
                            <Badge className={`${getStatusColor(trip.status)} rounded-md shrink-0`}>
                              {trip.status}
                            </Badge>
                            {trip.isPrivate && (
                              <Badge className="bg-purple-100 text-purple-800 rounded-md text-xs">
                                Private
                              </Badge>
                            )}
                          </div>
                        </div>

                        {userBooking && (
                          <div className="mb-4 p-3 bg-blue-50 rounded-lg border-2 border-blue-200">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2 text-blue-900">
                                <Ticket className="h-4 w-4" />
                                <span className="text-sm font-bold">
                                  {userBooking.seatsBooked} Seat(s) Booked
                                </span>
                              </div>
                              <Badge className={getPaymentStatusColor(userBooking.paymentStatus)}>
                                {userBooking.paymentStatus}
                              </Badge>
                            </div>
                            <div className="text-xs text-blue-700">
                              {/* Total: PKR {(trip.pricePerSeat * userBooking.seatsBooked).toLocaleString()} */}
                              Total: ${ (trip.pricePerSeat * userBooking.seatsBooked).toFixed(2) }
                            </div>
                          </div>
                        )}

                        {trip.description && (
                          <p className="text-sm text-gray-600 mb-4 line-clamp-2">{trip.description}</p>
                        )}

                        <div className="space-y-3 mb-4">
                          <div className="flex items-center gap-2 text-sm">
                            <MapPin className="h-4 w-4 text-green-600" />
                            <span className="text-gray-600 truncate">{trip.startLocation}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <Navigation className="h-4 w-4 text-red-600" />
                            <span className="text-gray-600 truncate">{trip.endLocation}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <Calendar className="h-4 w-4 text-blue-600" />
                            <span className="text-gray-600">{formatDate(trip.startDateTime)}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t mb-4">
                          <div>
                            <div className="text-2xl font-bold text-[#f97015]">
                              {/* PKR {trip.pricePerSeat.toLocaleString()} */}
                              ${trip.pricePerSeat.toFixed(2)}
                            </div>
                            <div className="text-xs text-gray-500">per seat</div>
                          </div>
                          {!trip.isPrivate && (
                            <div className="text-right">
                              <div className="flex items-center gap-1 text-sm">
                                <Users className="h-4 w-4 text-gray-400" />
                                <span className="font-semibold text-gray-900">{availableSeats}</span>
                              </div>
                              <div className="text-xs text-gray-500">seats left</div>
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Button
                            onClick={() => handleTripClick(trip)}
                            variant="outline"
                            className="w-full"
                          >
                            View Details
                          </Button>
                          
                          {showCancel && (
                            <Button
                              variant="destructive"
                              onClick={() => handleCancelClick(trip)}
                              className="w-full"
                            >
                              <X className="h-4 w-4 mr-2" />
                              {trip.isPrivate ? 'Cancel Trip' : 'Cancel Seats'}
                            </Button>
                          )}
                        </div>

                        {!trip.isPrivate && availableSeats > 0 && (
                          <div className="mt-4 p-2 bg-green-50 rounded-lg text-center border border-green-200">
                            <span className="text-xs font-semibold text-green-700">
                              Book more seats available
                            </span>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Cancel Confirmation Dialog */}
      <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Booking</DialogTitle>
            <DialogDescription>
              {tripToCancel?.isPrivate
                ? 'Are you sure you want to cancel this private trip?'
                : 'Choose how many seats you want to cancel'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {tripToCancel && (
              <div className="p-4 bg-gray-50 rounded space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Trip:</span>
                  <span className="font-semibold">{tripToCancel.tripName}</span>
                </div>
                
                {/* Show seat selection ONLY for PUBLIC recreational trips */}
                {!tripToCancel.isPrivate && (() => {
                  const userBooking = getUserBookingForTrip(tripToCancel._id)
                  if (!userBooking) return null
                  
                  return (
                    <>
                      <div className="flex justify-between pt-2 border-t">
                        <span className="text-muted-foreground">Total Seats Booked:</span>
                        <span className="font-semibold">{userBooking.seatsBooked}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Price per Seat:</span>
                        <span className="font-semibold">
                          {/* {Math.round(tripToCancel.pricePerSeat)} PKR */}
                          ${tripToCancel.pricePerSeat.toFixed(2)}
                        </span>
                      </div>
                      
                      <div className="pt-3 space-y-2">
                        <Label htmlFor="seatsToCancel">Number of seats to cancel</Label>
                        <Input
                          id="seatsToCancel"
                          type="number"
                          min="1"
                          max={userBooking.seatsBooked}
                          value={seatsToCancel}
                          onChange={(e) => {
                            setSeatsToCancel(Number(e.target.value))
                            setSeatCancelError('')
                          }}
                          onBlur={validateSeatsToCancel}
                          className={seatCancelError ? 'border-red-500' : ''}
                        />
                        {seatCancelError && (
                          <p className="text-xs text-red-600">{seatCancelError}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {/* Estimated refund: {Math.round(tripToCancel.pricePerSeat * (seatsToCancel || 0))} PKR */}
                          Estimated refund: ${ (tripToCancel.pricePerSeat * (seatsToCancel || 0)).toFixed(2) }
                          (subject to cancellation policy)
                        </p>
                      </div>
                    </>
                  )
                })()}
                
                {/* Show total amount for PRIVATE trips */}
                {tripToCancel.isPrivate && (() => {
                  const userBooking = getUserBookingForTrip(tripToCancel._id)
                  if (!userBooking) return null
                  
                  return (
                    <div className="flex justify-between pt-2 border-t">
                      <span className="text-muted-foreground">Amount Paid:</span>
                      <span className="font-semibold">
                        {/* {tripToCancel.pricePerSeat * userBooking.seatsBooked} PKR */}
                        ${ (tripToCancel.pricePerSeat * userBooking.seatsBooked).toFixed(2) }
                      </span>
                    </div>
                  )
                })()}
              </div>
            )}
            
            {/* Refund policy */}
            {tripToCancel && (
              <div className="flex items-start gap-2 p-3 bg-amber-50 rounded text-sm text-amber-800">
                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium">Refund Policy</p>
                  <p className="text-xs mt-1">
                    {tripToCancel.isPrivate 
                      ? 'Refund amount depends on cancellation time. Processing fee may apply.'
                      : (() => {
                          const userBooking = getUserBookingForTrip(tripToCancel._id)
                          if (!userBooking) return ''
                          
                          if (seatsToCancel < userBooking.seatsBooked) {
                            return `Cancelling ${seatsToCancel} seat${seatsToCancel > 1 ? 's' : ''}. Remaining ${userBooking.seatsBooked - seatsToCancel} seat${(userBooking.seatsBooked - seatsToCancel) > 1 ? 's' : ''} will remain active.`
                          }
                          return 'Refund amount depends on cancellation time. Processing fee may apply.'
                        })()
                    }
                  </p>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowCancelDialog(false)
                setSeatCancelError('')
                setTripToCancel(null)
              }}
              disabled={cancelLoading}
            >
              Keep Booking
            </Button>
            <Button
              variant="destructive"
              onClick={confirmCancel}
              disabled={cancelLoading || (!tripToCancel?.isPrivate && !!seatCancelError)}
            >
              {cancelLoading ? 'Cancelling...' : 
                tripToCancel?.isPrivate 
                  ? 'Yes, Cancel Trip'
                  : (() => {
                      const userBooking = tripToCancel ? getUserBookingForTrip(tripToCancel._id) : null
                      if (!userBooking) return 'Yes, Cancel'
                      
                      if (seatsToCancel < userBooking.seatsBooked) {
                        return `Cancel ${seatsToCancel} Seat${seatsToCancel > 1 ? 's' : ''}`
                      }
                      return 'Yes, Cancel All'
                    })()
              }
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default TripPlanning



// "use client"

// import { useState, useEffect } from "react"
// import { useNavigate } from "react-router-dom"
// import axios from "axios"
// import {
//   Calendar,
//   MapPin,
//   Users,
//   DollarSign,
//   ArrowLeft,
//   Loader2,
//   AlertCircle,
//   CheckCircle,
//   Clock,
//   Navigation,
//   Info,
//   UserPlus,
//   Lock,
//   Ticket,
//   History,
// } from "lucide-react"
// import { Button } from "@/components/ui/button"
// import { Card, CardContent } from "@/components/ui/card"
// import { Badge } from "@/components/ui/badge"
// import { useToast } from "@/hooks/use-toast"
// import {
//   Tabs,
//   TabsContent,
//   TabsList,
//   TabsTrigger,
// } from "@/components/ui/tabs"

// // const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:5000"
// const BACKEND_URL = "http://localhost:5000"

// interface Trip {
//   _id: string
//   tripName: string
//   description?: string
//   startLocation: string
//   endLocation: string
//   startDateTime: string
//   endDateTime?: string
//   pricePerSeat: number
//   totalSeats: number
//   bookedSeats: number
//   status: "upcoming" | "ongoing" | "completed" | "cancelled"
//   distance?: string
//   duration?: string
//   startCoordinates?: { lat: number; lng: number }
//   endCoordinates?: { lat: number; lng: number }
//   isPrivate?: boolean
//   registeredUsers?: Array<{
//     customer: string
//     seatsBooked: number
//     paymentStatus: string
//   }>
// }

// interface UserBooking {
//   tripId: string
//   seatsBooked: number
//   paymentStatus: string
//   registeredAt: string
// }

// const TripPlanning = () => {
//   const [trips, setTrips] = useState<Trip[]>([])
//   const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null)
//   const [isLoading, setIsLoading] = useState(true)
//   const [isBooking, setIsBooking] = useState(false)
//   const [seatsToBook, setSeatsToBook] = useState(1)
//   const [bookingMode, setBookingMode] = useState<"shared" | "private">("shared")
//   const [privateGroupSize, setPrivateGroupSize] = useState(4)
//   const [userBookings, setUserBookings] = useState<Map<string, UserBooking>>(new Map())
//   const [activeTab, setActiveTab] = useState<"available" | "booked">("available")
//   const [bookedTrips, setBookedTrips] = useState<Trip[]>([])
//   const navigate = useNavigate()
//   const { toast } = useToast()

//   const getAuthToken = () => {
//     if (typeof window === "undefined") return null
//     return localStorage.getItem("token") || localStorage.getItem("authToken") || null
//   }

//   const getCurrentUserId = () => {
//     if (typeof window === "undefined") return null
//     const userStr = localStorage.getItem("user")
//     if (userStr) {
//       try {
//         const user = JSON.parse(userStr)
//         return user._id || user.id || null
//       } catch (e) {
//         return null
//       }
//     }
//     return null
//   }

//   useEffect(() => {
//     fetchTrips()
//     fetchUserBookings()
//   }, [])

//   const fetchTrips = async () => {
//     try {
//       setIsLoading(true)
//       const token = getAuthToken()

//       if (!token) {
//         toast({
//           title: "Authentication Required",
//           description: "Please log in to view trips",
//           variant: "destructive",
//         })
//         navigate("/login-phone-verification")
//         return
//       }

//       const response = await axios.get(`${BACKEND_URL}/api/recreationaltrips`, {
//         headers: { Authorization: `Bearer ${token}` },
//         params: { status: "upcoming" },
//       })

//       if (response.data.success) {
//         const allTrips = response.data.data || []
//         setTrips(allTrips)
//       }
//     } catch (error: any) {
//       console.error("Error fetching trips:", error)
//       toast({
//         title: "Error",
//         description: error.response?.data?.error || "Failed to load trips",
//         variant: "destructive",
//       })
//     } finally {
//       setIsLoading(false)
//     }
//   }

//   const fetchUserBookings = async () => {
//     try {
//       const token = getAuthToken()
//       if (!token) return

//       // Fetch user's booked trips
//       const response = await axios.get(`${BACKEND_URL}/api/recreationaltrips/my-trips`, {
//         headers: { Authorization: `Bearer ${token}` },
//       })

//       if (response.data.success) {
//         const { sharedTrips = [], privateTrips = [] } = response.data.data
//         const allBookedTrips = [...sharedTrips, ...privateTrips]
//         setBookedTrips(allBookedTrips)

//         // Create a map of user bookings for quick lookup
//         const userId = getCurrentUserId()
//         const bookingsMap = new Map<string, UserBooking>()

//         allBookedTrips.forEach((trip: Trip) => {
//           if (trip.registeredUsers) {
//             const userBooking = trip.registeredUsers.find(
//               (booking) => booking.customer === userId
//             )
//             if (userBooking) {
//               bookingsMap.set(trip._id, {
//                 tripId: trip._id,
//                 seatsBooked: userBooking.seatsBooked,
//                 paymentStatus: userBooking.paymentStatus,
//                 registeredAt: new Date().toISOString(),
//               })
//             }
//           }
//         })

//         setUserBookings(bookingsMap)
//       }
//     } catch (error: any) {
//       console.error("Error fetching user bookings:", error)
//       // Don't show error toast for this as it's a background fetch
//     }
//   }

//   const getUserBookingForTrip = (tripId: string): UserBooking | undefined => {
//     return userBookings.get(tripId)
//   }

//   const getTotalUserSeatsForTrip = (tripId: string): number => {
//     const booking = userBookings.get(tripId)
//     return booking?.seatsBooked || 0
//   }

//   const handleTripClick = (trip: Trip) => {
//     setSelectedTrip(trip)
//     setSeatsToBook(1)
//     setBookingMode("shared")
//     setPrivateGroupSize(4)
//   }

//   const handleBookTrip = async () => {
//     if (!selectedTrip) return

//     const totalUserSeats = getTotalUserSeatsForTrip(selectedTrip._id)

//     if (bookingMode === "shared") {
//       const availableSeats = selectedTrip.totalSeats - selectedTrip.bookedSeats
//       if (seatsToBook > availableSeats) {
//         toast({
//           title: "Not Enough Seats",
//           description: `Only ${availableSeats} seat(s) available`,
//           variant: "destructive",
//         })
//         return
//       }

//       // Production check: Warn if booking many seats relative to total
//       if (seatsToBook + totalUserSeats > selectedTrip.totalSeats * 0.5) {
//         const confirmBooking = window.confirm(
//           `You're about to book ${seatsToBook} seat(s). You already have ${totalUserSeats} seat(s) booked. Continue?`
//         )
//         if (!confirmBooking) return
//       }
//     }

//     try {
//       setIsBooking(true)
//       const token = getAuthToken()

//       if (!token) {
//         toast({
//           title: "Authentication Required",
//           description: "Please log in to book",
//           variant: "destructive",
//         })
//         navigate("/login-phone-verification")
//         return
//       }

//       if (bookingMode === "private") {
//         // Book a private/separate trip
//         const response = await axios.post(
//           `${BACKEND_URL}/api/recreationaltrips/book-private/${selectedTrip._id}`,
//           {
//             groupSize: privateGroupSize,
//             paymentMethod: "Card",
//           },
//           {
//             headers: { Authorization: `Bearer ${token}` },
//           }
//         )

//         if (response.data.clientSecret) {
//           const bookingId = response.data.bookingId || response.data.privateTripId
//           navigate(`/payment?bookingId=${bookingId}`, {
//             state: {
//               clientSecret: response.data.clientSecret,
//               tripId: response.data.privateTripId || selectedTrip._id,
//               tripName: `${selectedTrip.tripName} (Private)`,
//               seats: privateGroupSize,
//               amount: selectedTrip.pricePerSeat * privateGroupSize,
//               type: "recreational-trip-private",
//               isPrivate: true,
//               startLocation: selectedTrip.startLocation,
//               endLocation: selectedTrip.endLocation,
//               startDateTime: selectedTrip.startDateTime,
//             },
//           })

//           toast({
//             title: "Redirecting to Payment",
//             description: "Complete your payment to confirm the private trip",
//           })
//         }
//       } else {
//         // Book shared trip (allows multiple bookings from same user)
//         const response = await axios.post(
//           `${BACKEND_URL}/api/recreationaltrips/book/${selectedTrip._id}`,
//           {
//             seats: seatsToBook,
//             paymentMethod: "Card",
//           },
//           {
//             headers: { Authorization: `Bearer ${token}` },
//           }
//         )

//         if (response.data.clientSecret) {
//           const bookingId = response.data.bookingId || selectedTrip._id
//           navigate(`/payment?bookingId=${bookingId}`, {
//             state: {
//               clientSecret: response.data.clientSecret,
//               tripId: response.data.tripId || selectedTrip._id,
//               tripName: selectedTrip.tripName,
//               seats: seatsToBook,
//               amount: selectedTrip.pricePerSeat * seatsToBook,
//               type: "recreational-trip",
//               startLocation: selectedTrip.startLocation,
//               endLocation: selectedTrip.endLocation,
//               startDateTime: selectedTrip.startDateTime,
//             },
//           })

//           toast({
//             title: "Redirecting to Payment",
//             description: "Complete your payment to confirm your booking",
//           })
//         }
//       }
//     } catch (error: any) {
//       console.error("Error booking trip:", error)
//       toast({
//         title: "Booking Failed",
//         description: error.response?.data?.message || "Failed to create booking",
//         variant: "destructive",
//       })
//     } finally {
//       setIsBooking(false)
//     }
//   }

//   const formatDate = (dateString: string) => {
//     try {
//       const date = new Date(dateString)
//       if (isNaN(date.getTime())) return "Invalid date"
//       return date.toLocaleDateString("en-US", {
//         weekday: "short",
//         year: "numeric",
//         month: "short",
//         day: "numeric",
//       })
//     } catch (e) {
//       return "Invalid date"
//     }
//   }

//   const formatTime = (dateString: string) => {
//     try {
//       const date = new Date(dateString)
//       if (isNaN(date.getTime())) return "Invalid time"
//       return date.toLocaleTimeString("en-US", {
//         hour: "2-digit",
//         minute: "2-digit",
//       })
//     } catch (e) {
//       return "Invalid time"
//     }
//   }

//   const getStatusColor = (status: string) => {
//     switch (status) {
//       case "upcoming":
//         return "bg-blue-100 text-blue-800"
//       case "ongoing":
//         return "bg-orange-100 text-orange-800"
//       case "completed":
//         return "bg-green-100 text-green-800"
//       case "cancelled":
//         return "bg-red-100 text-red-800"
//       default:
//         return "bg-gray-100 text-gray-800"
//     }
//   }

//   const getPaymentStatusColor = (status: string) => {
//     switch (status) {
//       case "Paid":
//         return "bg-green-100 text-green-800"
//       case "Pending":
//         return "bg-yellow-100 text-yellow-800"
//       case "Refunded":
//         return "bg-purple-100 text-purple-800"
//       default:
//         return "bg-gray-100 text-gray-800"
//     }
//   }

//   if (isLoading) {
//     return (
//       <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
//         <div className="text-center">
//           <Loader2 className="h-12 w-12 animate-spin text-[#f97015] mx-auto mb-4" />
//           <p className="text-gray-600 font-medium">Loading trips...</p>
//         </div>
//       </div>
//     )
//   }

//   if (selectedTrip) {
//     const availableSeats = selectedTrip.totalSeats - selectedTrip.bookedSeats
//     const totalAmount = bookingMode === "private" 
//       ? selectedTrip.pricePerSeat * privateGroupSize
//       : selectedTrip.pricePerSeat * seatsToBook
//     const userBooking = getUserBookingForTrip(selectedTrip._id)
//     const totalUserSeats = getTotalUserSeatsForTrip(selectedTrip._id)

//     return (
//       <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
//         <div className="container mx-auto px-4 py-8 max-w-4xl">
//           {/* Header */}
//           <div className="flex items-center gap-4 mb-6">
//             <Button
//               variant="ghost"
//               size="icon"
//               onClick={() => setSelectedTrip(null)}
//               className="h-10 w-10"
//             >
//               <ArrowLeft className="h-5 w-5" />
//             </Button>
//             <h1 className="text-2xl font-bold text-gray-900">Trip Details</h1>
//           </div>

//           {/* User's Existing Booking Alert */}
//           {userBooking && (
//             <Card className="mb-6 border-2 border-blue-200 bg-blue-50">
//               <CardContent className="p-4">
//                 <div className="flex items-start gap-3">
//                   <Ticket className="h-5 w-5 text-blue-600 mt-0.5" />
//                   <div className="flex-1">
//                     <h4 className="font-semibold text-blue-900 mb-1">You have an existing booking</h4>
//                     <p className="text-sm text-blue-700">
//                       You've already booked <strong>{totalUserSeats} seat(s)</strong> for this trip.
//                       {userBooking.paymentStatus === "Paid" && " Payment confirmed ✓"}
//                       {userBooking.paymentStatus === "Pending" && " Payment pending"}
//                     </p>
//                     <p className="text-xs text-blue-600 mt-1">
//                       You can book additional seats if available.
//                     </p>
//                   </div>
//                   <Badge className={getPaymentStatusColor(userBooking.paymentStatus)}>
//                     {userBooking.paymentStatus}
//                   </Badge>
//                 </div>
//               </CardContent>
//             </Card>
//           )}

//           {/* Trip Details Card */}
//           <Card className="mb-6 shadow-lg border-0">
//             <CardContent className="p-6">
//               <div className="flex items-start justify-between mb-4">
//                 <div>
//                   <h2 className="text-2xl font-bold text-gray-900 mb-2">{selectedTrip.tripName}</h2>
//                   <div className="flex items-center gap-2">
//                     <Badge className={`${getStatusColor(selectedTrip.status)} rounded-md`}>
//                       {selectedTrip.status.charAt(0).toUpperCase() + selectedTrip.status.slice(1)}
//                     </Badge>
//                     {selectedTrip.isPrivate && (
//                       <Badge className="bg-purple-100 text-purple-800 rounded-md">
//                         <Lock className="h-3 w-3 mr-1" />
//                         Private
//                       </Badge>
//                     )}
//                   </div>
//                 </div>
//                 <div className="text-right">
//                   <div className="text-3xl font-bold text-[#f97015]">
//                     PKR {selectedTrip.pricePerSeat.toLocaleString()}
//                   </div>
//                   <div className="text-sm text-gray-500">per seat</div>
//                 </div>
//               </div>

//               {selectedTrip.description && (
//                 <p className="text-gray-600 mb-6 leading-relaxed">{selectedTrip.description}</p>
//               )}

//               {/* Route Information */}
//               <div className="space-y-4 mb-6">
//                 <div className="flex items-start gap-3 p-4 bg-green-50 rounded-xl border border-green-200">
//                   <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
//                     <MapPin className="h-5 w-5 text-white" />
//                   </div>
//                   <div className="flex-1">
//                     <div className="text-xs font-semibold text-green-700 mb-1">Starting Point</div>
//                     <div className="font-semibold text-gray-900">{selectedTrip.startLocation}</div>
//                   </div>
//                 </div>

//                 <div className="flex justify-center">
//                   <div className="w-0.5 h-8 bg-gray-300"></div>
//                 </div>

//                 <div className="flex items-start gap-3 p-4 bg-red-50 rounded-xl border border-red-200">
//                   <div className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
//                     <Navigation className="h-5 w-5 text-white" />
//                   </div>
//                   <div className="flex-1">
//                     <div className="text-xs font-semibold text-red-700 mb-1">Destination</div>
//                     <div className="font-semibold text-gray-900">{selectedTrip.endLocation}</div>
//                   </div>
//                 </div>
//               </div>

//               {/* Trip Info Grid */}
//               <div className="grid grid-cols-2 gap-4 mb-6">
//                 <div className="p-4 bg-gray-50 rounded-xl">
//                   <div className="flex items-center gap-2 text-gray-600 mb-1">
//                     <Calendar className="h-4 w-4" />
//                     <span className="text-xs font-semibold">Departure</span>
//                   </div>
//                   <div className="font-semibold text-gray-900">{formatDate(selectedTrip.startDateTime)}</div>
//                   <div className="text-sm text-gray-600">{formatTime(selectedTrip.startDateTime)}</div>
//                 </div>

//                 {selectedTrip.endDateTime && (
//                   <div className="p-4 bg-gray-50 rounded-xl">
//                     <div className="flex items-center gap-2 text-gray-600 mb-1">
//                       <Calendar className="h-4 w-4" />
//                       <span className="text-xs font-semibold">Return</span>
//                     </div>
//                     <div className="font-semibold text-gray-900">{formatDate(selectedTrip.endDateTime)}</div>
//                     <div className="text-sm text-gray-600">{formatTime(selectedTrip.endDateTime)}</div>
//                   </div>
//                 )}

//                 {selectedTrip.duration && (
//                   <div className="p-4 bg-gray-50 rounded-xl">
//                     <div className="flex items-center gap-2 text-gray-600 mb-1">
//                       <Clock className="h-4 w-4" />
//                       <span className="text-xs font-semibold">Duration</span>
//                     </div>
//                     <div className="font-semibold text-gray-900">{selectedTrip.duration}</div>
//                   </div>
//                 )}

//                 {selectedTrip.distance && (
//                   <div className="p-4 bg-gray-50 rounded-xl">
//                     <div className="flex items-center gap-2 text-gray-600 mb-1">
//                       <MapPin className="h-4 w-4" />
//                       <span className="text-xs font-semibold">Distance</span>
//                     </div>
//                     <div className="font-semibold text-gray-900">{selectedTrip.distance}</div>
//                   </div>
//                 )}
//               </div>

//               {/* Booking Mode Tabs */}
//               <Tabs value={bookingMode} onValueChange={(value) => setBookingMode(value as "shared" | "private")} className="w-full">
//                 <TabsList className="grid w-full grid-cols-2 mb-6">
//                   <TabsTrigger value="shared" className="flex items-center gap-2">
//                     <Users className="h-4 w-4" />
//                     Shared Trip
//                   </TabsTrigger>
//                   <TabsTrigger value="private" className="flex items-center gap-2">
//                     <Lock className="h-4 w-4" />
//                     Private Trip
//                   </TabsTrigger>
//                 </TabsList>

//                 <TabsContent value="shared" className="space-y-6">
//                   {/* Seats Information */}
//                   <div className="p-4 bg-blue-50 rounded-xl border-2 border-blue-200">
//                     <div className="flex items-center justify-between">
//                       <div className="flex items-center gap-2">
//                         <Users className="h-5 w-5 text-blue-600" />
//                         <span className="font-semibold text-blue-900">Available Seats</span>
//                       </div>
//                       <div className="text-right">
//                         <div className="text-2xl font-bold text-blue-900">{availableSeats}</div>
//                         <div className="text-xs text-blue-700">out of {selectedTrip.totalSeats}</div>
//                       </div>
//                     </div>
//                   </div>

//                   {/* Seat Selection */}
//                   {availableSeats > 0 && (
//                     <div className="space-y-4">
//                       <label className="block text-sm font-semibold text-gray-700">
//                         Number of Seats to Book
//                       </label>
//                       <div className="flex items-center gap-4">
//                         <Button
//                           variant="outline"
//                           size="icon"
//                           onClick={() => setSeatsToBook(Math.max(1, seatsToBook - 1))}
//                           disabled={seatsToBook <= 1}
//                           className="h-12 w-12"
//                         >
//                           -
//                         </Button>
//                         <div className="flex-1 text-center">
//                           <div className="text-3xl font-bold text-gray-900">{seatsToBook}</div>
//                           <div className="text-xs text-gray-500">seat(s)</div>
//                         </div>
//                         <Button
//                           variant="outline"
//                           size="icon"
//                           onClick={() => setSeatsToBook(Math.min(availableSeats, seatsToBook + 1))}
//                           disabled={seatsToBook >= availableSeats}
//                           className="h-12 w-12"
//                         >
//                           +
//                         </Button>
//                       </div>
//                       <div className="p-3 bg-gray-50 rounded-lg">
//                         <p className="text-sm text-gray-600 text-center">
//                           You'll share this trip with other travelers
//                           {totalUserSeats > 0 && ` (You currently have ${totalUserSeats} seat(s) booked)`}
//                         </p>
//                       </div>
//                     </div>
//                   )}
//                 </TabsContent>

//                 <TabsContent value="private" className="space-y-6">
//                   {/* Private Trip Info */}
//                   <div className="p-4 bg-purple-50 rounded-xl border-2 border-purple-200">
//                     <div className="flex items-start gap-3">
//                       <Lock className="h-5 w-5 text-purple-600 mt-0.5" />
//                       <div>
//                         <h4 className="font-semibold text-purple-900 mb-1">Private Trip</h4>
//                         <p className="text-sm text-purple-700">
//                           Book a dedicated trip just for your group. Same route, exclusive experience!
//                         </p>
//                       </div>
//                     </div>
//                   </div>

//                   {/* Group Size Selection */}
//                   <div className="space-y-4">
//                     <label className="block text-sm font-semibold text-gray-700">
//                       Group Size
//                     </label>
//                     <div className="flex items-center gap-4">
//                       <Button
//                         variant="outline"
//                         size="icon"
//                         onClick={() => setPrivateGroupSize(Math.max(1, privateGroupSize - 1))}
//                         disabled={privateGroupSize <= 1}
//                         className="h-12 w-12"
//                       >
//                         -
//                       </Button>
//                       <div className="flex-1 text-center">
//                         <div className="text-3xl font-bold text-gray-900">{privateGroupSize}</div>
//                         <div className="text-xs text-gray-500">people</div>
//                       </div>
//                       <Button
//                         variant="outline"
//                         size="icon"
//                         onClick={() => setPrivateGroupSize(privateGroupSize + 1)}
//                         className="h-12 w-12"
//                       >
//                         +
//                       </Button>
//                     </div>
//                     <div className="p-3 bg-gray-50 rounded-lg">
//                       <p className="text-sm text-gray-600 text-center">
//                         This trip will be exclusively for your group
//                       </p>
//                     </div>
//                   </div>

//                   {/* Benefits List */}
//                   <div className="space-y-2">
//                     <h4 className="text-sm font-semibold text-gray-700">Private Trip Benefits:</h4>
//                     <ul className="space-y-2">
//                       <li className="flex items-start gap-2 text-sm text-gray-600">
//                         <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
//                         <span>Exclusive trip just for your group</span>
//                       </li>
//                       <li className="flex items-start gap-2 text-sm text-gray-600">
//                         <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
//                         <span>Flexible scheduling options</span>
//                       </li>
//                       <li className="flex items-start gap-2 text-sm text-gray-600">
//                         <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
//                         <span>Privacy and comfort for your party</span>
//                       </li>
//                       <li className="flex items-start gap-2 text-sm text-gray-600">
//                         <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
//                         <span>Same great route and experience</span>
//                       </li>
//                     </ul>
//                   </div>
//                 </TabsContent>
//               </Tabs>
//             </CardContent>
//           </Card>

//           {/* Booking Summary & Action */}
//           {(bookingMode === "private" || availableSeats > 0) ? (
//             <Card className="shadow-lg border-0">
//               <CardContent className="p-6">
//                 <div className="space-y-4">
//                   <div className="flex items-center justify-between text-sm">
//                     <span className="text-gray-600">Price per seat</span>
//                     <span className="font-semibold">PKR {selectedTrip.pricePerSeat.toLocaleString()}</span>
//                   </div>
//                   <div className="flex items-center justify-between text-sm">
//                     <span className="text-gray-600">
//                       {bookingMode === "private" ? "Group size" : "Number of seats"}
//                     </span>
//                     <span className="font-semibold">
//                       × {bookingMode === "private" ? privateGroupSize : seatsToBook}
//                     </span>
//                   </div>
//                   {bookingMode === "private" && (
//                     <div className="p-3 bg-purple-50 rounded-lg">
//                       <div className="flex items-center gap-2 justify-center text-purple-700">
//                         <Lock className="h-4 w-4" />
//                         <span className="text-sm font-semibold">Private Trip Booking</span>
//                       </div>
//                     </div>
//                   )}
//                   <div className="border-t pt-4">
//                     <div className="flex items-center justify-between mb-4">
//                       <span className="text-lg font-bold text-gray-900">Total Amount</span>
//                       <span className="text-2xl font-bold text-[#f97015]">
//                         PKR {totalAmount.toLocaleString()}
//                       </span>
//                     </div>
//                     <Button
//                       onClick={handleBookTrip}
//                       disabled={isBooking}
//                       className="w-full bg-[#f97015] hover:bg-[#e8640f] text-white font-bold py-4 rounded-xl transition-all shadow-lg"
//                     >
//                       {isBooking ? (
//                         <span className="flex items-center justify-center gap-2">
//                           <Loader2 className="h-5 w-5 animate-spin" />
//                           Processing...
//                         </span>
//                       ) : (
//                         <span className="flex items-center justify-center gap-2">
//                           <DollarSign className="h-5 w-5" />
//                           {userBooking ? "Book Additional Seats" : "Proceed to Payment"}
//                         </span>
//                       )}
//                     </Button>
//                     <p className="text-xs text-center text-gray-500 mt-3">
//                       Secure payment • Instant confirmation
//                     </p>
//                   </div>
//                 </div>
//               </CardContent>
//             </Card>
//           ) : (
//             <Card className="shadow-lg border-0 bg-red-50 border-red-200">
//               <CardContent className="p-6">
//                 <div className="flex items-center gap-3 text-red-800 mb-4">
//                   <AlertCircle className="h-6 w-6" />
//                   <div>
//                     <div className="font-semibold">Shared Trip Fully Booked</div>
//                     <div className="text-sm">All seats have been reserved for the shared trip</div>
//                   </div>
//                 </div>
//                 <Button
//                   onClick={() => setBookingMode("private")}
//                   variant="outline"
//                   className="w-full border-purple-300 text-purple-700 hover:bg-purple-50"
//                 >
//                   <Lock className="h-4 w-4 mr-2" />
//                   Book as Private Trip Instead
//                 </Button>
//               </CardContent>
//             </Card>
//           )}
//         </div>
//       </div>
//     )
//   }

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
//       <div className="container mx-auto px-4 py-8">
//         {/* Header */}
//         <div className="flex items-center gap-4 mb-8">
//           <Button
//             variant="ghost"
//             size="icon"
//             onClick={() => navigate("/dashboard")}
//             className="h-10 w-10"
//           >
//             <ArrowLeft className="h-5 w-5" />
//           </Button>
//           <div>
//             <h1 className="text-3xl font-bold text-gray-900">Trip Planning</h1>
//             <p className="text-gray-600">Discover and book exciting recreational trips</p>
//           </div>
//         </div>

//         {/* Tabs for Available and Booked Trips */}
//         <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "available" | "booked")} className="w-full mb-6">
//           <TabsList className="grid w-full max-w-md grid-cols-2">
//             <TabsTrigger value="available" className="flex items-center gap-2">
//               <MapPin className="h-4 w-4" />
//               Available Trips ({trips.filter(t => !t.isPrivate).length})
//             </TabsTrigger>
//             <TabsTrigger value="booked" className="flex items-center gap-2">
//               <History className="h-4 w-4" />
//               My Bookings ({bookedTrips.length})
//             </TabsTrigger>
//           </TabsList>

//           {/* Available Trips Tab */}
//           <TabsContent value="available" className="mt-6">
//             {trips.filter(t => !t.isPrivate).length === 0 ? (
//               <Card className="shadow-lg border-0">
//                 <CardContent className="p-12 text-center">
//                   <Info className="h-16 w-16 text-gray-300 mx-auto mb-4" />
//                   <h3 className="text-xl font-semibold text-gray-900 mb-2">No Trips Available</h3>
//                   <p className="text-gray-600">
//                     There are no upcoming trips at the moment. Check back soon for new adventures!
//                   </p>
//                 </CardContent>
//               </Card>
//             ) : (
//               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//                 {trips.filter(t => !t.isPrivate).map((trip) => {
//                   const availableSeats = trip.totalSeats - trip.bookedSeats
//                   const userBooking = getUserBookingForTrip(trip._id)
//                   const hasBooking = !!userBooking
                  
//                   return (
//                     <Card
//                       key={trip._id}
//                       className="shadow-lg hover:shadow-xl transition-all cursor-pointer border-0 overflow-hidden"
//                       onClick={() => handleTripClick(trip)}
//                     >
//                       <div className={`h-3 ${hasBooking ? 'bg-gradient-to-r from-blue-500 to-blue-600' : 'bg-gradient-to-r from-[#f97015] to-[#e8640f]'}`}></div>
//                       <CardContent className="p-6">
//                         <div className="flex items-start justify-between mb-4">
//                           <h3 className="text-xl font-bold text-gray-900 flex-1 pr-2">{trip.tripName}</h3>
//                           <Badge className={`${getStatusColor(trip.status)} rounded-md shrink-0`}>
//                             {trip.status}
//                           </Badge>
//                         </div>

//                         {hasBooking && (
//                           <div className="mb-4 p-2 bg-blue-50 rounded-lg border border-blue-200">
//                             <div className="flex items-center gap-2 text-blue-700">
//                               <Ticket className="h-4 w-4" />
//                               <span className="text-xs font-semibold">
//                                 You booked {userBooking.seatsBooked} seat(s)
//                               </span>
//                             </div>
//                           </div>
//                         )}

//                         {trip.description && (
//                           <p className="text-sm text-gray-600 mb-4 line-clamp-2">{trip.description}</p>
//                         )}

//                         <div className="space-y-3 mb-4">
//                           <div className="flex items-center gap-2 text-sm">
//                             <MapPin className="h-4 w-4 text-green-600" />
//                             <span className="text-gray-600 truncate">{trip.startLocation}</span>
//                           </div>
//                           <div className="flex items-center gap-2 text-sm">
//                             <Navigation className="h-4 w-4 text-red-600" />
//                             <span className="text-gray-600 truncate">{trip.endLocation}</span>
//                           </div>
//                           <div className="flex items-center gap-2 text-sm">
//                             <Calendar className="h-4 w-4 text-blue-600" />
//                             <span className="text-gray-600">{formatDate(trip.startDateTime)}</span>
//                           </div>
//                         </div>

//                         <div className="flex items-center justify-between pt-4 border-t">
//                           <div>
//                             <div className="text-2xl font-bold text-[#f97015]">
//                               PKR {trip.pricePerSeat.toLocaleString()}
//                             </div>
//                             <div className="text-xs text-gray-500">per seat</div>
//                           </div>
//                           <div className="text-right">
//                             <div className="flex items-center gap-1 text-sm">
//                               <Users className="h-4 w-4 text-gray-400" />
//                               <span className="font-semibold text-gray-900">{availableSeats}</span>
//                             </div>
//                             <div className="text-xs text-gray-500">seats left</div>
//                           </div>
//                         </div>

//                         {availableSeats === 0 && (
//                           <div className="mt-4 p-2 bg-yellow-50 rounded-lg text-center border border-yellow-200">
//                             <span className="text-xs font-semibold text-yellow-700">
//                               Shared trip full • Private booking available
//                             </span>
//                           </div>
//                         )}
//                       </CardContent>
//                     </Card>
//                   )
//                 })}
//               </div>
//             )}
//           </TabsContent>

//           {/* Booked Trips Tab */}
//           <TabsContent value="booked" className="mt-6">
//             {bookedTrips.length === 0 ? (
//               <Card className="shadow-lg border-0">
//                 <CardContent className="p-12 text-center">
//                   <History className="h-16 w-16 text-gray-300 mx-auto mb-4" />
//                   <h3 className="text-xl font-semibold text-gray-900 mb-2">No Bookings Yet</h3>
//                   <p className="text-gray-600 mb-4">
//                     You haven't booked any trips yet. Start exploring available trips!
//                   </p>
//                   <Button
//                     onClick={() => setActiveTab("available")}
//                     className="bg-[#f97015] hover:bg-[#e8640f] text-white"
//                   >
//                     Browse Available Trips
//                   </Button>
//                 </CardContent>
//               </Card>
//             ) : (
//               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//                 {bookedTrips.map((trip) => {
//                   const userBooking = getUserBookingForTrip(trip._id)
//                   const availableSeats = trip.totalSeats - trip.bookedSeats
                  
//                   return (
//                     <Card
//                       key={trip._id}
//                       className="shadow-lg hover:shadow-xl transition-all cursor-pointer border-2 border-blue-100 overflow-hidden"
//                       onClick={() => handleTripClick(trip)}
//                     >
//                       <div className="h-3 bg-gradient-to-r from-blue-500 to-blue-600"></div>
//                       <CardContent className="p-6">
//                         <div className="flex items-start justify-between mb-4">
//                           <h3 className="text-xl font-bold text-gray-900 flex-1 pr-2">{trip.tripName}</h3>
//                           <div className="flex flex-col gap-1 items-end">
//                             <Badge className={`${getStatusColor(trip.status)} rounded-md shrink-0`}>
//                               {trip.status}
//                             </Badge>
//                             {trip.isPrivate && (
//                               <Badge className="bg-purple-100 text-purple-800 rounded-md text-xs">
//                                 Private
//                               </Badge>
//                             )}
//                           </div>
//                         </div>

//                         {userBooking && (
//                           <div className="mb-4 p-3 bg-blue-50 rounded-lg border-2 border-blue-200">
//                             <div className="flex items-center justify-between mb-2">
//                               <div className="flex items-center gap-2 text-blue-900">
//                                 <Ticket className="h-4 w-4" />
//                                 <span className="text-sm font-bold">
//                                   {userBooking.seatsBooked} Seat(s) Booked
//                                 </span>
//                               </div>
//                               <Badge className={getPaymentStatusColor(userBooking.paymentStatus)}>
//                                 {userBooking.paymentStatus}
//                               </Badge>
//                             </div>
//                             <div className="text-xs text-blue-700">
//                               Total: PKR {(trip.pricePerSeat * userBooking.seatsBooked).toLocaleString()}
//                             </div>
//                           </div>
//                         )}

//                         {trip.description && (
//                           <p className="text-sm text-gray-600 mb-4 line-clamp-2">{trip.description}</p>
//                         )}

//                         <div className="space-y-3 mb-4">
//                           <div className="flex items-center gap-2 text-sm">
//                             <MapPin className="h-4 w-4 text-green-600" />
//                             <span className="text-gray-600 truncate">{trip.startLocation}</span>
//                           </div>
//                           <div className="flex items-center gap-2 text-sm">
//                             <Navigation className="h-4 w-4 text-red-600" />
//                             <span className="text-gray-600 truncate">{trip.endLocation}</span>
//                           </div>
//                           <div className="flex items-center gap-2 text-sm">
//                             <Calendar className="h-4 w-4 text-blue-600" />
//                             <span className="text-gray-600">{formatDate(trip.startDateTime)}</span>
//                           </div>
//                         </div>

//                         <div className="flex items-center justify-between pt-4 border-t">
//                           <div>
//                             <div className="text-2xl font-bold text-[#f97015]">
//                               PKR {trip.pricePerSeat.toLocaleString()}
//                             </div>
//                             <div className="text-xs text-gray-500">per seat</div>
//                           </div>
//                           {!trip.isPrivate && (
//                             <div className="text-right">
//                               <div className="flex items-center gap-1 text-sm">
//                                 <Users className="h-4 w-4 text-gray-400" />
//                                 <span className="font-semibold text-gray-900">{availableSeats}</span>
//                               </div>
//                               <div className="text-xs text-gray-500">seats left</div>
//                             </div>
//                           )}
//                         </div>

//                         {!trip.isPrivate && availableSeats > 0 && (
//                           <div className="mt-4 p-2 bg-green-50 rounded-lg text-center border border-green-200">
//                             <span className="text-xs font-semibold text-green-700">
//                               Book more seats available
//                             </span>
//                           </div>
//                         )}
//                       </CardContent>
//                     </Card>
//                   )
//                 })}
//               </div>
//             )}
//           </TabsContent>
//         </Tabs>
//       </div>
//     </div>
//   )
// }

// export default TripPlanning