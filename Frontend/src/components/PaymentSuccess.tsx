// PaymentSuccess.tsx - Add this component to handle post-payment flow

"use client"

import { useState, useEffect } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import axios from "axios"
import { CheckCircle, AlertCircle } from "lucide-react"
import { SkyMoveLogoLoader } from "@/components/SkyMoveLogoLoader"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:5000"
const MAX_RETRY_ATTEMPTS = 10 // Retry for up to 20 seconds (2s intervals)

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [status, setStatus] = useState<'checking' | 'success' | 'pending' | 'error'>('checking')
  const [retryCount, setRetryCount] = useState(0)
  const [tripDetails, setTripDetails] = useState<any>(null)

  const tripId = searchParams.get('tripId')
  const paymentIntentId = searchParams.get('payment_intent')

  useEffect(() => {
    if (tripId && paymentIntentId) {
      checkPaymentStatus()
    } else {
      setStatus('error')
    }
  }, [tripId, paymentIntentId, retryCount])

  const checkPaymentStatus = async () => {
    try {
      const token = localStorage.getItem("token") || localStorage.getItem("authToken")
      
      if (!token) {
        navigate("/login-phone-verification")
        return
      }

      // Fetch the trip details
      const response = await axios.get(
        `${BACKEND_URL}/api/recreationaltrips/${tripId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )

      if (response.data.success) {
        const trip = response.data.trip
        const userId = getCurrentUserId()
        
        // Find the user's booking with this payment intent
        const userBooking = trip.registeredUsers?.find(
          (booking: any) => 
            booking.customer.toString() === userId?.toString() &&
            booking.paymentIntentId === paymentIntentId
        )

        if (userBooking) {
          console.log("Found booking:", userBooking)
          console.log("Payment status:", userBooking.paymentStatus)
          
          if (userBooking.paymentStatus === "Paid") {
            // Payment confirmed!
            setTripDetails(trip)
            setStatus('success')
          } else if (userBooking.paymentStatus === "Pending") {
            // Still pending - retry if we haven't exceeded max attempts
            if (retryCount < MAX_RETRY_ATTEMPTS) {
              setTimeout(() => {
                setRetryCount(prev => prev + 1)
              }, 2000) // Wait 2 seconds before retry
            } else {
              // Max retries reached - show pending status
              setTripDetails(trip)
              setStatus('pending')
            }
          } else {
            // Other status (Refunded, Failed, etc.)
            setStatus('error')
          }
        } else {
          console.error("Booking not found for payment intent:", paymentIntentId)
          setStatus('error')
        }
      }
    } catch (error: any) {
      console.error("Error checking payment status:", error)
      
      // Retry on error if we haven't exceeded max attempts
      if (retryCount < MAX_RETRY_ATTEMPTS) {
        setTimeout(() => {
          setRetryCount(prev => prev + 1)
        }, 2000)
      } else {
        setStatus('error')
      }
    }
  }

  const getCurrentUserId = () => {
    const userStr = localStorage.getItem("user")
    if (userStr) {
      try {
        const user = JSON.parse(userStr)
        return user._id || user.id
      } catch (e) {
        return null
      }
    }
    return null
  }

  if (status === 'checking') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <SkyMoveLogoLoader variant="full" className="mb-2" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Confirming Payment
            </h2>
            <p className="text-gray-600 mb-4">
              Please wait while we confirm your booking...
            </p>
            <div className="text-sm text-gray-500">
              Attempt {retryCount + 1} of {MAX_RETRY_ATTEMPTS}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (status === 'success') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="h-10 w-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Booking Confirmed!
            </h2>
            <p className="text-gray-600 mb-6">
              Your trip has been successfully booked.
            </p>
            {tripDetails && (
              <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
                <div className="text-sm space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Trip:</span>
                    <span className="font-semibold">{tripDetails.tripName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">From:</span>
                    <span className="font-semibold">{tripDetails.startLocation}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">To:</span>
                    <span className="font-semibold">{tripDetails.endLocation}</span>
                  </div>
                </div>
              </div>
            )}
            <Button
              onClick={() => navigate("/trip-planning")}
              className="w-full bg-[#f97015] hover:bg-[#e8640f]"
            >
              View My Bookings
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (status === 'pending') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="h-10 w-10 text-yellow-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Payment Processing
            </h2>
            <p className="text-gray-600 mb-6">
              Your payment is being processed. This usually takes a few moments.
              You can check your booking status in "My Bookings".
            </p>
            <div className="space-y-3">
              <Button
                onClick={() => navigate("/trip-planning")}
                className="w-full bg-[#f97015] hover:bg-[#e8640f]"
              >
                Go to My Bookings
              </Button>
              <Button
                onClick={() => {
                  setRetryCount(0)
                  setStatus('checking')
                }}
                variant="outline"
                className="w-full"
              >
                Check Again
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
      <Card className="max-w-md w-full">
        <CardContent className="p-8 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="h-10 w-10 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Something Went Wrong
          </h2>
          <p className="text-gray-600 mb-6">
            We couldn't verify your payment. Please contact support if you were charged.
          </p>
          <div className="space-y-3">
            <Button
              onClick={() => navigate("/trip-planning")}
              className="w-full bg-[#f97015] hover:bg-[#e8640f]"
            >
              Back to Trips
            </Button>
            <Button
              onClick={() => {
                setRetryCount(0)
                setStatus('checking')
              }}
              variant="outline"
              className="w-full"
            >
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default PaymentSuccess
//not used