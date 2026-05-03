import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { PaymentCheckout } from '@/components/PaymentCheckout';
import { getBookingDetails } from '@/services/paymentService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle, Loader2, Shield, MapPin, Users, Calendar, Navigation, Lock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { appCenteredScreen, appPageBackground } from '@/lib/app-shell';

// Initialize Stripe
const stripePromise = loadStripe('pk_test_51RpNIkQnqCI8SH7keHE9ZOczpH14MH4T5rzS5jIC3pFuhlAXQclqz5F4mnIDFU8BMhng9gPjsSnks4blqk9wEPVP007YelsVZp');
// const stripePromise = loadStripe('pk_test_51Rp4U6HDBFIgZaHe9g0jPgIz8UToRkZVfxSGNeXFAEdrlXGaDOIzEHmwVTJdt6K0Jf9jRyumQMBBB36Sm6Xt1LWw00vXKD57fl');

interface BookingDetails {
  bookingId: string;
  fare: number;
  passengerName: string;
  passengerPhone: string;
  pickupLocation: string;
  dropoffLocation: string;
  status: string;
  bookingDateTime: string;
  vehicleType: string;
  tripType: string;
  via: string[];
}

interface RecreationalTripPayment {
  clientSecret: string;
  tripId: string;
  tripName: string;
  seats: number;
  amount: number;
  type: 'recreational-trip' | 'recreational-trip-private';
  isPrivate?: boolean;
  startLocation?: string;
  endLocation?: string;
  startDateTime?: string;
}

// Recreational Trip Payment Form Component
const RecreationalTripCheckoutForm = ({ 
  tripDetails, 
  onSuccess, 
  onError 
}: { 
  tripDetails: RecreationalTripPayment;
  onSuccess: () => void;
  onError: (error: string) => void;
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/payment-success`,
        },
        redirect: "if_required",
      });

      if (error) {
        onError(error.message || "An error occurred during payment");
      } else if (paymentIntent && paymentIntent.status === "succeeded") {
        onSuccess();
      }
    } catch (err: any) {
      console.error("Payment error:", err);
      onError("An unexpected error occurred. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader className="border-b">
        <CardTitle>Payment Details</CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <PaymentElement />
          <Button
            type="submit"
            disabled={!stripe || isProcessing}
            className="w-full bg-[#f97015] hover:bg-[#e8640f] text-white font-bold py-4 rounded-xl"
          >
            {isProcessing ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin" />
                Processing...
              </span>
            ) : (
              // `Pay PKR ${tripDetails.amount.toLocaleString()}`
              `Pay $ ${tripDetails.amount.toFixed(2)}`
            )}
          </Button>
        </form>
        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-gray-500">
          <Shield className="h-4 w-4" />
          <span>Your payment information is secure and encrypted</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default function PaymentPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [bookingDetails, setBookingDetails] = useState<BookingDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bookingId = searchParams.get('bookingId');
  
  // Check if this is a recreational trip payment from location state
  const tripPaymentData = location.state as RecreationalTripPayment | null;
  const isRecreationalTrip = tripPaymentData?.type === 'recreational-trip' || tripPaymentData?.type === 'recreational-trip-private';

  // Fetch booking details from database (for regular bookings)
  useEffect(() => {
    // Skip fetching if this is a recreational trip payment
    if (isRecreationalTrip) {
      setLoading(false);
      return;
    }

    const fetchBookingDetails = async () => {
      try {
        setLoading(true);
        setError(null);

        if (!bookingId) {
          throw new Error('Booking ID is required');
        }

        // Fetch booking details from backend API
        const details = await getBookingDetails(bookingId);

        setBookingDetails({
          bookingId: details.bookingId,
          fare: details.fare,
          passengerName: details.passengerName,
          passengerPhone: details.passengerPhone,
          pickupLocation: details.pickupLocation,
          dropoffLocation: details.dropoffLocation,
          status: details.status,
          bookingDateTime: details.bookingDateTime,
          vehicleType: details.vehicleType,
          tripType: details.tripType,
          via: details.via || [],
        });

        setLoading(false);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to load booking details';
        setError(errorMessage);
        toast({
          title: 'Error Loading Booking',
          description: errorMessage,
          variant: 'destructive',
        });
        setLoading(false);
      }
    };

    fetchBookingDetails();
  }, [bookingId, isRecreationalTrip, toast]);

  const handlePaymentSuccess = (paymentIntentId?: string) => {
    setPaymentSuccess(true);
    
    const successMessage = isRecreationalTrip 
      ? 'Your recreational trip has been booked successfully'
      : 'Your ride payment has been processed';
    
    toast({
      title: 'Payment Successful',
      description: successMessage,
    });

    // Redirect after 3 seconds
    setTimeout(() => {
      navigate('/dashboard');
    }, 3000);
  };

  const handlePaymentError = (error: string) => {
    toast({
      title: 'Payment Failed',
      description: error,
      variant: 'destructive',
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className={appCenteredScreen}>
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex justify-center">
              <Loader2 className="h-12 w-12 animate-spin text-[#f97015]" />
            </div>
            <p className="text-center mt-4 text-gray-600">Loading payment details...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isRecreationalTrip && (error || !bookingDetails)) {
    return (
      <div className={`${appCenteredScreen} px-4`}>
        <Card className="w-full max-w-md border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-700">
              <AlertCircle className="h-5 w-5" />
              Invalid Payment Link
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-red-700">
              {error || 'The payment link appears to be invalid or expired. Please try again or contact support.'}
            </p>
            <Button
              onClick={() => navigate('/dashboard')}
              className="w-full"
            >
              Return to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Success screen for recreational trips
  if (paymentSuccess && isRecreationalTrip && tripPaymentData) {
    return (
      <div className={`${appCenteredScreen} px-4`}>
        <Card className="w-full max-w-md border-green-200 bg-green-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-700">
              <CheckCircle className="h-5 w-5" />
              Booking Confirmed!
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {tripPaymentData.isPrivate && (
              <div className="flex items-center justify-center gap-2 bg-purple-100 text-purple-700 rounded-lg p-2 text-sm">
                <Lock className="h-4 w-4" />
                <span className="font-semibold">Private Trip</span>
              </div>
            )}
            <div className="text-center">
              <p className="text-2xl font-bold text-green-700 mb-2">
                {/* PKR {tripPaymentData.amount.toLocaleString()} */}
                $ {tripPaymentData.amount.toFixed(2)}
              </p>
              <p className="text-green-700">Payment processed successfully</p>
            </div>
            <div className="bg-white p-4 rounded border border-green-200 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Trip:</span>
                <span className="text-right">{tripPaymentData.tripName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold">Seats:</span>
                <span>{tripPaymentData.seats}</span>
              </div>
              {tripPaymentData.startLocation && (
                <div>
                  <span className="font-semibold">From:</span>
                  <p className="text-gray-600 text-xs mt-1">{tripPaymentData.startLocation}</p>
                </div>
              )}
              {tripPaymentData.endLocation && (
                <div>
                  <span className="font-semibold">To:</span>
                  <p className="text-gray-600 text-xs mt-1">{tripPaymentData.endLocation}</p>
                </div>
              )}
              {tripPaymentData.startDateTime && (
                <div>
                  <span className="font-semibold">Departure:</span>
                  <p className="text-gray-600 text-xs mt-1">{formatDate(tripPaymentData.startDateTime)}</p>
                </div>
              )}
            </div>
            <p className="text-sm text-gray-600 text-center">
              Redirecting to dashboard in a few seconds...
            </p>
            <Button
              onClick={() => navigate('/dashboard')}
              className="w-full bg-[#f97015] hover:bg-[#e8640f]"
            >
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Success screen for regular bookings
  if (paymentSuccess && bookingDetails) {
    return (
      <div className={`${appCenteredScreen} px-4`}>
        <Card className="w-full max-w-md border-green-200 bg-green-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-700">
              <CheckCircle className="h-5 w-5" />
              Payment Successful
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-green-700 mb-2">
                ${(bookingDetails.fare / 100).toFixed(2)}
              </p>
              <p className="text-green-700">Payment processed successfully</p>
            </div>
            <div className="bg-white p-3 rounded border border-green-200 space-y-2 text-sm">
              <p>
                <span className="font-semibold">Booking ID:</span>{' '}
                {bookingDetails.bookingId}
              </p>
              <p>
                <span className="font-semibold">Passenger:</span>{' '}
                {bookingDetails.passengerName}
              </p>
              <p>
                <span className="font-semibold">From:</span>{' '}
                {bookingDetails.pickupLocation}
              </p>
              <p>
                <span className="font-semibold">To:</span>{' '}
                {bookingDetails.dropoffLocation}
              </p>
              <p>
                <span className="font-semibold">Vehicle:</span>{' '}
                {bookingDetails.vehicleType}
              </p>
            </div>
            <p className="text-sm text-gray-600 text-center">
              Redirecting to dashboard in a few seconds...
            </p>
            <Button
              onClick={() => navigate('/dashboard')}
              className="w-full"
            >
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Recreational Trip Payment Form
  if (isRecreationalTrip && tripPaymentData) {
    const appearance = {
      theme: "stripe" as const,
      variables: {
        colorPrimary: "#f97015",
      },
    };

    return (
      <div className={`${appPageBackground} p-4 py-8`}>
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Complete Payment</h1>
            <p className="text-gray-600">
              Secure payment for your {tripPaymentData.isPrivate ? 'private' : 'shared'} recreational trip
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Trip Summary */}
            <Card className="shadow-lg border-0">
              <CardHeader className={`border-b ${tripPaymentData.isPrivate ? 'bg-gradient-to-r from-purple-50 to-white' : 'bg-gradient-to-r from-orange-50 to-white'}`}>
                <CardTitle className="flex items-center gap-2">
                  {tripPaymentData.isPrivate ? (
                    <>
                      <Lock className="h-5 w-5 text-purple-600" />
                      Private Trip Summary
                    </>
                  ) : (
                    <>
                      <Shield className="h-5 w-5 text-[#f97015]" />
                      Trip Summary
                    </>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                {tripPaymentData.isPrivate && (
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-sm text-purple-700">
                    <div className="flex items-center gap-2 mb-1">
                      <Lock className="h-4 w-4" />
                      <span className="font-semibold">Private Trip</span>
                    </div>
                    <p className="text-xs">This trip is exclusively for your group</p>
                  </div>
                )}
                
                <div>
                  <p className="text-sm text-gray-500 mb-1">Trip Name</p>
                  <p className="font-semibold text-lg">{tripPaymentData.tripName}</p>
                </div>
                
                {tripPaymentData.startLocation && (
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-green-600 mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-gray-500">From</p>
                      <p className="text-sm">{tripPaymentData.startLocation}</p>
                    </div>
                  </div>
                )}
                
                {tripPaymentData.endLocation && (
                  <div className="flex items-start gap-2">
                    <Navigation className="h-4 w-4 text-red-600 mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-gray-500">To</p>
                      <p className="text-sm">{tripPaymentData.endLocation}</p>
                    </div>
                  </div>
                )}
                
                {tripPaymentData.startDateTime && (
                  <div className="flex items-start gap-2">
                    <Calendar className="h-4 w-4 text-blue-600 mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-gray-500">Departure</p>
                      <p className="text-sm">{formatDate(tripPaymentData.startDateTime)}</p>
                    </div>
                  </div>
                )}
                
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-purple-600" />
                  <div>
                    <p className="text-sm text-gray-500">
                      {tripPaymentData.isPrivate ? 'Group Size' : 'Number of Seats'}
                    </p>
                    <p className="text-sm font-semibold">{tripPaymentData.seats}</p>
                  </div>
                </div>
                
                <div className="border-t pt-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600 font-semibold">Total Amount:</span>
                    <span className="text-2xl font-bold text-[#f97015]">
                      {/* PKR {tripPaymentData.amount.toLocaleString()} */}
                      ${tripPaymentData.amount.toFixed(2)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Payment Form */}
            <div className="flex items-start">
              <Elements 
                stripe={stripePromise} 
                options={{ 
                  clientSecret: tripPaymentData.clientSecret, 
                  appearance 
                }}
              >
                <RecreationalTripCheckoutForm
                  tripDetails={tripPaymentData}
                  onSuccess={handlePaymentSuccess}
                  onError={handlePaymentError}
                />
              </Elements>
            </div>
          </div>

          {/* Info Banner */}
          <div className="mt-8 rounded-lg border border-orange-200 bg-orange-50/80 p-4 text-center text-sm text-orange-900">
            <p>
              💡 <strong>Tip:</strong> Keep this browser window open during payment processing
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Regular Booking Payment Form
  if (bookingDetails) {
    return (
      <div className={`${appPageBackground} p-4 py-8`}>
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Complete Payment</h1>
            <p className="text-gray-600">Secure payment for your ride booking</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Booking Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Ride Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Passenger Name</p>
                  <p className="font-semibold text-lg">{bookingDetails.passengerName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">Booking Reference</p>
                  <p className="font-mono text-sm bg-gray-100 p-2 rounded">
                    {bookingDetails.bookingId}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">Vehicle Type</p>
                  <p className="text-sm">{bookingDetails.vehicleType}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">From</p>
                  <p className="text-sm">{bookingDetails.pickupLocation}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">To</p>
                  <p className="text-sm">{bookingDetails.dropoffLocation}</p>
                </div>
                {bookingDetails.via && bookingDetails.via.length > 0 && (
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Via</p>
                    <p className="text-sm">{bookingDetails.via.join(', ')}</p>
                  </div>
                )}
                <div className="border-t pt-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600 font-semibold">Total Fare:</span>
                    <span className="text-2xl font-bold text-[#f97015]">
                      ${(bookingDetails.fare / 100).toFixed(2)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Payment Form */}
            <div className="flex items-center">
              <Elements stripe={stripePromise}>
                <PaymentCheckout
                  bookingId={bookingDetails.bookingId}
                  fare={bookingDetails.fare}
                  passengerName={bookingDetails.passengerName}
                  onPaymentSuccess={handlePaymentSuccess}
                  onPaymentError={handlePaymentError}
                />
              </Elements>
            </div>
          </div>

          {/* Info Banner */}
          <div className="mt-8 rounded-lg border border-orange-200 bg-orange-50/80 p-4 text-center text-sm text-orange-900">
            <p>
              💡 <strong>Tip:</strong> Keep this browser window open during payment processing
            </p>
          </div>
        </div>
      </div>
    );
  }

  return null;
}







// import React, { useEffect, useState } from 'react';
// import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
// import { loadStripe } from '@stripe/stripe-js';
// import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
// import { PaymentCheckout } from '@/components/PaymentCheckout';
// import { getBookingDetails } from '@/services/paymentService';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Button } from '@/components/ui/button';
// import { AlertCircle, CheckCircle, Loader2, Shield, MapPin, Users, Calendar, Navigation } from 'lucide-react';
// import { useToast } from '@/hooks/use-toast';

// // Initialize Stripe
// const stripePromise = loadStripe('pk_test_51Rp4U6HDBFIgZaHe9g0jPgIz8UToRkZVfxSGNeXFAEdrlXGaDOIzEHmwVTJdt6K0Jf9jRyumQMBBB36Sm6Xt1LWw00vXKD57fl');

// interface BookingDetails {
//   bookingId: string;
//   fare: number;
//   passengerName: string;
//   passengerPhone: string;
//   pickupLocation: string;
//   dropoffLocation: string;
//   status: string;
//   bookingDateTime: string;
//   vehicleType: string;
//   tripType: string;
//   via: string[];
// }

// interface RecreationalTripPayment {
//   clientSecret: string;
//   tripId: string;
//   tripName: string;
//   seats: number;
//   amount: number;
//   type: 'recreational-trip';
//   startLocation?: string;
//   endLocation?: string;
//   startDateTime?: string;
// }

// // Recreational Trip Payment Form Component
// const RecreationalTripCheckoutForm = ({ 
//   tripDetails, 
//   onSuccess, 
//   onError 
// }: { 
//   tripDetails: RecreationalTripPayment;
//   onSuccess: () => void;
//   onError: (error: string) => void;
// }) => {
//   const stripe = useStripe();
//   const elements = useElements();
//   const [isProcessing, setIsProcessing] = useState(false);

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();

//     if (!stripe || !elements) {
//       return;
//     }

//     setIsProcessing(true);

//     try {
//       const { error, paymentIntent } = await stripe.confirmPayment({
//         elements,
//         confirmParams: {
//           return_url: `${window.location.origin}/payment-success`,
//         },
//         redirect: "if_required",
//       });

//       if (error) {
//         onError(error.message || "An error occurred during payment");
//       } else if (paymentIntent && paymentIntent.status === "succeeded") {
//         onSuccess();
//       }
//     } catch (err: any) {
//       console.error("Payment error:", err);
//       onError("An unexpected error occurred. Please try again.");
//     } finally {
//       setIsProcessing(false);
//     }
//   };

//   return (
//     <Card className="w-full">
//       <CardHeader className="border-b">
//         <CardTitle>Payment Details</CardTitle>
//       </CardHeader>
//       <CardContent className="p-6">
//         <form onSubmit={handleSubmit} className="space-y-6">
//           <PaymentElement />
//           <Button
//             type="submit"
//             disabled={!stripe || isProcessing}
//             className="w-full bg-[#f97015] hover:bg-[#e8640f] text-white font-bold py-4 rounded-xl"
//           >
//             {isProcessing ? (
//               <span className="flex items-center justify-center gap-2">
//                 <Loader2 className="h-5 w-5 animate-spin" />
//                 Processing...
//               </span>
//             ) : (
//               `Pay PKR ${tripDetails.amount.toLocaleString()}`
//             )}
//           </Button>
//         </form>
//         <div className="mt-6 flex items-center justify-center gap-2 text-xs text-gray-500">
//           <Shield className="h-4 w-4" />
//           <span>Your payment information is secure and encrypted</span>
//         </div>
//       </CardContent>
//     </Card>
//   );
// };

// export default function PaymentPage() {
//   const [searchParams] = useSearchParams();
//   const location = useLocation();
//   const navigate = useNavigate();
//   const { toast } = useToast();

//   const [bookingDetails, setBookingDetails] = useState<BookingDetails | null>(null);
//   const [loading, setLoading] = useState(true);
//   const [paymentSuccess, setPaymentSuccess] = useState(false);
//   const [error, setError] = useState<string | null>(null);

//   const bookingId = searchParams.get('bookingId');
  
//   // Check if this is a recreational trip payment from location state
//   const tripPaymentData = location.state as RecreationalTripPayment | null;
//   const isRecreationalTrip = tripPaymentData?.type === 'recreational-trip';

//   // Fetch booking details from database (for regular bookings)
//   useEffect(() => {
//     // Skip fetching if this is a recreational trip payment
//     if (isRecreationalTrip) {
//       setLoading(false);
//       return;
//     }

//     const fetchBookingDetails = async () => {
//       try {
//         setLoading(true);
//         setError(null);

//         if (!bookingId) {
//           throw new Error('Booking ID is required');
//         }

//         // Fetch booking details from backend API
//         const details = await getBookingDetails(bookingId);

//         setBookingDetails({
//           bookingId: details.bookingId,
//           fare: details.fare,
//           passengerName: details.passengerName,
//           passengerPhone: details.passengerPhone,
//           pickupLocation: details.pickupLocation,
//           dropoffLocation: details.dropoffLocation,
//           status: details.status,
//           bookingDateTime: details.bookingDateTime,
//           vehicleType: details.vehicleType,
//           tripType: details.tripType,
//           via: details.via || [],
//         });

//         setLoading(false);
//       } catch (err) {
//         const errorMessage = err instanceof Error ? err.message : 'Failed to load booking details';
//         setError(errorMessage);
//         toast({
//           title: 'Error Loading Booking',
//           description: errorMessage,
//           variant: 'destructive',
//         });
//         setLoading(false);
//       }
//     };

//     fetchBookingDetails();
//   }, [bookingId, isRecreationalTrip, toast]);

//   const handlePaymentSuccess = (paymentIntentId?: string) => {
//     setPaymentSuccess(true);
    
//     const successMessage = isRecreationalTrip 
//       ? 'Your recreational trip has been booked successfully'
//       : 'Your ride payment has been processed';
    
//     toast({
//       title: 'Payment Successful',
//       description: successMessage,
//     });

//     // Redirect after 3 seconds
//     setTimeout(() => {
//       navigate('/dashboard');
//     }, 3000);
//   };

//   const handlePaymentError = (error: string) => {
//     toast({
//       title: 'Payment Failed',
//       description: error,
//       variant: 'destructive',
//     });
//   };

//   const formatDate = (dateString: string) => {
//     const date = new Date(dateString);
//     return date.toLocaleDateString('en-US', {
//       weekday: 'short',
//       year: 'numeric',
//       month: 'short',
//       day: 'numeric',
//       hour: '2-digit',
//       minute: '2-digit',
//     });
//   };

//   if (loading) {
//     return (
//       <div className={appCenteredScreen}>
//         <Card className="w-full max-w-md">
//           <CardContent className="pt-6">
//             <div className="flex justify-center">
//               <Loader2 className="h-12 w-12 animate-spin text-[#f97015]" />
//             </div>
//             <p className="text-center mt-4 text-gray-600">Loading payment details...</p>
//           </CardContent>
//         </Card>
//       </div>
//     );
//   }

//   if (!isRecreationalTrip && (error || !bookingDetails)) {
//     return (
//       <div className={`${appCenteredScreen} px-4`}>
//         <Card className="w-full max-w-md border-red-200 bg-red-50">
//           <CardHeader>
//             <CardTitle className="flex items-center gap-2 text-red-700">
//               <AlertCircle className="h-5 w-5" />
//               Invalid Payment Link
//             </CardTitle>
//           </CardHeader>
//           <CardContent className="space-y-4">
//             <p className="text-red-700">
//               {error || 'The payment link appears to be invalid or expired. Please try again or contact support.'}
//             </p>
//             <Button
//               onClick={() => navigate('/dashboard')}
//               className="w-full"
//             >
//               Return to Dashboard
//             </Button>
//           </CardContent>
//         </Card>
//       </div>
//     );
//   }

//   // Success screen for recreational trips
//   if (paymentSuccess && isRecreationalTrip && tripPaymentData) {
//     return (
//       <div className={`${appCenteredScreen} px-4`}>
//         <Card className="w-full max-w-md border-green-200 bg-green-50">
//           <CardHeader>
//             <CardTitle className="flex items-center gap-2 text-green-700">
//               <CheckCircle className="h-5 w-5" />
//               Booking Confirmed!
//             </CardTitle>
//           </CardHeader>
//           <CardContent className="space-y-4">
//             <div className="text-center">
//               <p className="text-2xl font-bold text-green-700 mb-2">
//                 PKR {tripPaymentData.amount.toLocaleString()}
//               </p>
//               <p className="text-green-700">Payment processed successfully</p>
//             </div>
//             <div className="bg-white p-4 rounded border border-green-200 space-y-3 text-sm">
//               <div className="flex items-center justify-between">
//                 <span className="font-semibold">Trip:</span>
//                 <span className="text-right">{tripPaymentData.tripName}</span>
//               </div>
//               <div className="flex items-center justify-between">
//                 <span className="font-semibold">Seats:</span>
//                 <span>{tripPaymentData.seats}</span>
//               </div>
//               {tripPaymentData.startLocation && (
//                 <div>
//                   <span className="font-semibold">From:</span>
//                   <p className="text-gray-600 text-xs mt-1">{tripPaymentData.startLocation}</p>
//                 </div>
//               )}
//               {tripPaymentData.endLocation && (
//                 <div>
//                   <span className="font-semibold">To:</span>
//                   <p className="text-gray-600 text-xs mt-1">{tripPaymentData.endLocation}</p>
//                 </div>
//               )}
//               {tripPaymentData.startDateTime && (
//                 <div>
//                   <span className="font-semibold">Departure:</span>
//                   <p className="text-gray-600 text-xs mt-1">{formatDate(tripPaymentData.startDateTime)}</p>
//                 </div>
//               )}
//             </div>
//             <p className="text-sm text-gray-600 text-center">
//               Redirecting to dashboard in a few seconds...
//             </p>
//             <Button
//               onClick={() => navigate('/dashboard')}
//               className="w-full bg-[#f97015] hover:bg-[#e8640f]"
//             >
//               Go to Dashboard
//             </Button>
//           </CardContent>
//         </Card>
//       </div>
//     );
//   }

//   // Success screen for regular bookings
//   if (paymentSuccess && bookingDetails) {
//     return (
//       <div className={`${appCenteredScreen} px-4`}>
//         <Card className="w-full max-w-md border-green-200 bg-green-50">
//           <CardHeader>
//             <CardTitle className="flex items-center gap-2 text-green-700">
//               <CheckCircle className="h-5 w-5" />
//               Payment Successful
//             </CardTitle>
//           </CardHeader>
//           <CardContent className="space-y-4">
//             <div className="text-center">
//               <p className="text-2xl font-bold text-green-700 mb-2">
//                 ${(bookingDetails.fare / 100).toFixed(2)}
//               </p>
//               <p className="text-green-700">Payment processed successfully</p>
//             </div>
//             <div className="bg-white p-3 rounded border border-green-200 space-y-2 text-sm">
//               <p>
//                 <span className="font-semibold">Booking ID:</span>{' '}
//                 {bookingDetails.bookingId}
//               </p>
//               <p>
//                 <span className="font-semibold">Passenger:</span>{' '}
//                 {bookingDetails.passengerName}
//               </p>
//               <p>
//                 <span className="font-semibold">From:</span>{' '}
//                 {bookingDetails.pickupLocation}
//               </p>
//               <p>
//                 <span className="font-semibold">To:</span>{' '}
//                 {bookingDetails.dropoffLocation}
//               </p>
//               <p>
//                 <span className="font-semibold">Vehicle:</span>{' '}
//                 {bookingDetails.vehicleType}
//               </p>
//             </div>
//             <p className="text-sm text-gray-600 text-center">
//               Redirecting to dashboard in a few seconds...
//             </p>
//             <Button
//               onClick={() => navigate('/dashboard')}
//               className="w-full"
//             >
//               Go to Dashboard
//             </Button>
//           </CardContent>
//         </Card>
//       </div>
//     );
//   }

//   // Recreational Trip Payment Form
//   if (isRecreationalTrip && tripPaymentData) {
//     const appearance = {
//       theme: "stripe" as const,
//       variables: {
//         colorPrimary: "#f97015",
//       },
//     };

//     return (
//       <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 py-8">
//         <div className="max-w-4xl mx-auto">
//           {/* Header */}
//           <div className="text-center mb-8">
//             <h1 className="text-3xl font-bold text-gray-900 mb-2">Complete Payment</h1>
//             <p className="text-gray-600">Secure payment for your recreational trip</p>
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//             {/* Trip Summary */}
//             <Card className="shadow-lg border-0">
//               <CardHeader className="border-b bg-gradient-to-r from-orange-50 to-white">
//                 <CardTitle className="flex items-center gap-2">
//                   <Shield className="h-5 w-5 text-[#f97015]" />
//                   Trip Summary
//                 </CardTitle>
//               </CardHeader>
//               <CardContent className="p-6 space-y-4">
//                 <div>
//                   <p className="text-sm text-gray-500 mb-1">Trip Name</p>
//                   <p className="font-semibold text-lg">{tripPaymentData.tripName}</p>
//                 </div>
                
//                 {tripPaymentData.startLocation && (
//                   <div className="flex items-start gap-2">
//                     <MapPin className="h-4 w-4 text-green-600 mt-1 flex-shrink-0" />
//                     <div>
//                       <p className="text-sm text-gray-500">From</p>
//                       <p className="text-sm">{tripPaymentData.startLocation}</p>
//                     </div>
//                   </div>
//                 )}
                
//                 {tripPaymentData.endLocation && (
//                   <div className="flex items-start gap-2">
//                     <Navigation className="h-4 w-4 text-red-600 mt-1 flex-shrink-0" />
//                     <div>
//                       <p className="text-sm text-gray-500">To</p>
//                       <p className="text-sm">{tripPaymentData.endLocation}</p>
//                     </div>
//                   </div>
//                 )}
                
//                 {tripPaymentData.startDateTime && (
//                   <div className="flex items-start gap-2">
//                     <Calendar className="h-4 w-4 text-blue-600 mt-1 flex-shrink-0" />
//                     <div>
//                       <p className="text-sm text-gray-500">Departure</p>
//                       <p className="text-sm">{formatDate(tripPaymentData.startDateTime)}</p>
//                     </div>
//                   </div>
//                 )}
                
//                 <div className="flex items-center gap-2">
//                   <Users className="h-4 w-4 text-purple-600" />
//                   <div>
//                     <p className="text-sm text-gray-500">Number of Seats</p>
//                     <p className="text-sm font-semibold">{tripPaymentData.seats}</p>
//                   </div>
//                 </div>
                
//                 <div className="border-t pt-4">
//                   <div className="flex justify-between items-center">
//                     <span className="text-gray-600 font-semibold">Total Amount:</span>
//                     <span className="text-2xl font-bold text-[#f97015]">
//                       PKR {tripPaymentData.amount.toLocaleString()}
//                     </span>
//                   </div>
//                 </div>
//               </CardContent>
//             </Card>

//             {/* Payment Form */}
//             <div className="flex items-start">
//               <Elements 
//                 stripe={stripePromise} 
//                 options={{ 
//                   clientSecret: tripPaymentData.clientSecret, 
//                   appearance 
//                 }}
//               >
//                 <RecreationalTripCheckoutForm
//                   tripDetails={tripPaymentData}
//                   onSuccess={handlePaymentSuccess}
//                   onError={handlePaymentError}
//                 />
//               </Elements>
//             </div>
//           </div>

//           {/* Info Banner */}
//           <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4 text-center text-sm text-blue-700">
//             <p>
//               💡 <strong>Tip:</strong> Keep this browser window open during payment processing
//             </p>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   // Regular Booking Payment Form
//   if (bookingDetails) {
//     return (
//       <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 py-8">
//         <div className="max-w-2xl mx-auto">
//           {/* Header */}
//           <div className="text-center mb-8">
//             <h1 className="text-3xl font-bold text-gray-900 mb-2">Complete Payment</h1>
//             <p className="text-gray-600">Secure payment for your ride booking</p>
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//             {/* Booking Summary */}
//             <Card>
//               <CardHeader>
//                 <CardTitle>Ride Details</CardTitle>
//               </CardHeader>
//               <CardContent className="space-y-4">
//                 <div>
//                   <p className="text-sm text-gray-500 mb-1">Passenger Name</p>
//                   <p className="font-semibold text-lg">{bookingDetails.passengerName}</p>
//                 </div>
//                 <div>
//                   <p className="text-sm text-gray-500 mb-1">Booking Reference</p>
//                   <p className="font-mono text-sm bg-gray-100 p-2 rounded">
//                     {bookingDetails.bookingId}
//                   </p>
//                 </div>
//                 <div>
//                   <p className="text-sm text-gray-500 mb-1">Vehicle Type</p>
//                   <p className="text-sm">{bookingDetails.vehicleType}</p>
//                 </div>
//                 <div>
//                   <p className="text-sm text-gray-500 mb-1">From</p>
//                   <p className="text-sm">{bookingDetails.pickupLocation}</p>
//                 </div>
//                 <div>
//                   <p className="text-sm text-gray-500 mb-1">To</p>
//                   <p className="text-sm">{bookingDetails.dropoffLocation}</p>
//                 </div>
//                 {bookingDetails.via && bookingDetails.via.length > 0 && (
//                   <div>
//                     <p className="text-sm text-gray-500 mb-1">Via</p>
//                     <p className="text-sm">{bookingDetails.via.join(', ')}</p>
//                   </div>
//                 )}
//                 <div className="border-t pt-4">
//                   <div className="flex justify-between items-center">
//                     <span className="text-gray-600 font-semibold">Total Fare:</span>
//                     <span className="text-2xl font-bold text-indigo-600">
//                       ${(bookingDetails.fare / 100).toFixed(2)}
//                     </span>
//                   </div>
//                 </div>
//               </CardContent>
//             </Card>

//             {/* Payment Form */}
//             <div className="flex items-center">
//               <Elements stripe={stripePromise}>
//                 <PaymentCheckout
//                   bookingId={bookingDetails.bookingId}
//                   fare={bookingDetails.fare}
//                   passengerName={bookingDetails.passengerName}
//                   onPaymentSuccess={handlePaymentSuccess}
//                   onPaymentError={handlePaymentError}
//                 />
//               </Elements>
//             </div>
//           </div>

//           {/* Info Banner */}
//           <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4 text-center text-sm text-blue-700">
//             <p>
//               💡 <strong>Tip:</strong> Keep this browser window open during payment processing
//             </p>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   return null;
// }