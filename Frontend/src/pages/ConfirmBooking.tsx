// import { useEffect, useState } from 'react';
// import { useParams, useSearchParams } from 'react-router-dom';
// import axios from 'axios';
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import { Button } from "@/components/ui/button";
// import { CheckCircle, XCircle, Loader2 } from 'lucide-react';

// export default function ConfirmBooking() {
//   const { bookingId, token } = useParams();
//   const [searchParams] = useSearchParams();
//   const serviceType = searchParams.get('serviceType');
  
//   const [loading, setLoading] = useState(true);
//   const [confirmed, setConfirmed] = useState(false);
//   const [error, setError] = useState(null);
//   const [booking, setBooking] = useState(null);

//   const baseURL = import.meta.env.VITE_API_BASE || "http://localhost:5000";

//   useEffect(() => {
//     confirmBooking();
//   }, []);

//   const confirmBooking = async () => {
//     try {
//       setLoading(true);
//       setError(null);

//       // Call the confirmation endpoint
//       const response = await axios.get(
//         `${baseURL}/api/confirmation/confirm/${bookingId}/${token}?serviceType=${serviceType}`
//       );

//       if (response.data.success) {
//         setConfirmed(true);
//         setBooking(response.data.booking);
//       } else {
//         setError(response.data.message || 'Failed to confirm booking');
//       }
//     } catch (err) {
//       console.error('Confirmation error:', err);
//       setError(err.response?.data?.error || 'Failed to confirm booking');
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
//       <Card className="max-w-md w-full">
//         <CardHeader>
//           <CardTitle className="text-center">
//             {loading ? 'Confirming Booking...' : confirmed ? 'Booking Confirmed!' : 'Confirmation Failed'}
//           </CardTitle>
//         </CardHeader>
//         <CardContent>
//           {loading && (
//             <div className="flex flex-col items-center gap-4">
//               <Loader2 className="w-12 h-12 animate-spin text-blue-600" />
//               <p className="text-gray-600">Please wait while we confirm your booking...</p>
//             </div>
//           )}

//           {!loading && confirmed && (
//             <div className="flex flex-col items-center gap-4">
//               <CheckCircle className="w-16 h-16 text-green-600" />
//               <div className="text-center space-y-2">
//                 <h3 className="text-xl font-bold text-gray-900">Booking Confirmed!</h3>
//                 <p className="text-gray-600">
//                   Your booking has been successfully confirmed.
//                 </p>
//                 {booking && (
//                   <div className="mt-4 p-4 bg-gray-100 rounded space-y-2 text-left">
//                     <div className="flex justify-between">
//                       <span className="text-gray-600">Booking ID:</span>
//                       <span className="font-mono text-sm">{booking._id}</span>
//                     </div>
//                     <div className="flex justify-between">
//                       <span className="text-gray-600">Status:</span>
//                       <span className="font-semibold text-green-600">Confirmed</span>
//                     </div>
//                     <div className="flex justify-between">
//                       <span className="text-gray-600">Fare:</span>
//                       <span className="font-semibold">{booking.payment?.amount} PKR</span>
//                     </div>
//                   </div>
//                 )}
//                 <p className="text-sm text-gray-500 mt-4">
//                   We will assign a driver shortly and notify you via SMS.
//                 </p>
//               </div>
//             </div>
//           )}

//           {!loading && error && (
//             <div className="flex flex-col items-center gap-4">
//               <XCircle className="w-16 h-16 text-red-600" />
//               <div className="text-center space-y-2">
//                 <h3 className="text-xl font-bold text-gray-900">Confirmation Failed</h3>
//                 <p className="text-red-600">{error}</p>
//                 <p className="text-sm text-gray-500 mt-4">
//                   Please contact support if this issue persists.
//                 </p>
//               </div>
//             </div>
//           )}

//           {!loading && (
//             <div className="mt-6 flex gap-2">
//               <Button
//                 className="flex-1"
//                 onClick={() => window.location.href = '/'}
//               >
//                 Go to Home
//               </Button>
//               {confirmed && (
//                 <Button
//                   variant="outline"
//                   className="flex-1"
//                   onClick={() => window.location.href = '/my-bookings'}
//                 >
//                   View Bookings
//                 </Button>
//               )}
//             </div>
//           )}
//         </CardContent>
//       </Card>
//     </div>
//   );
// }




import { useEffect, useState } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, Loader2, Edit, X, MapPin, Calendar, AlertCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/use-toast";
import { appCardSurface, appCenteredScreen } from "@/lib/app-shell";

export default function ConfirmBooking() {
  const { bookingId, token } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const serviceType = searchParams.get('serviceType');
  
  const [loading, setLoading] = useState(true);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState(null);
  const [booking, setBooking] = useState(null);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);

  const baseURL = import.meta.env.VITE_API_BASE || "http://localhost:5000";

  useEffect(() => {
    confirmBooking();
  }, []);

  const confirmBooking = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await axios.get(
        `${baseURL}/api/confirmation/confirm/${bookingId}/${token}?serviceType=${serviceType}`
      );

      if (response.data.success) {
        setConfirmed(true);
        setBooking(response.data.booking);
      } else {
        setError(response.data.message || 'Failed to confirm booking');
      }
    } catch (err) {
      console.error('Confirmation error:', err);
      setError(err.response?.data?.error || 'Failed to confirm booking');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    const authToken = localStorage.getItem('token');
    if (!authToken) {
      toast({
        title: "Authentication Required",
        description: "Please log in to edit your booking",
        variant: "destructive"
      });
      navigate('/login-phone-verification', { 
        state: { 
          returnUrl: `/confirm-booking/${bookingId}/${token}?serviceType=${serviceType}` 
        } 
      });
      return;
    }
    
    // Navigate to rides page where user can edit
    navigate('/rides');
  };

  const handleCancelClick = () => {
    const authToken = localStorage.getItem('token');
    if (!authToken) {
      toast({
        title: "Authentication Required",
        description: "Please log in to cancel your booking",
        variant: "destructive"
      });
      navigate('/login-phone-verification', { 
        state: { 
          returnUrl: `/confirm-booking/${bookingId}/${token}?serviceType=${serviceType}` 
        } 
      });
      return;
    }
    setShowCancelDialog(true);
  };

  const confirmCancel = async () => {
    const authToken = localStorage.getItem('token');
    if (!authToken) {
      toast({
        title: "Authentication Required",
        description: "Please log in to cancel your booking",
        variant: "destructive"
      });
      navigate('/login-phone-verification');
      return;
    }

    try {
      setCancelLoading(true);
      
      const response = await axios.delete(
        `${baseURL}/api/rides/${bookingId}`,
        {
          headers: { Authorization: `Bearer ${authToken}` },
          data: { serviceType }
        }
      );

      toast({
        title: "Booking Cancelled",
        description: response.data.refundInfo.refundAmount > 0 
          // ? `Refund of ${response.data.refundInfo.refundAmount} PKR will be processed within 5-7 business days.`
          ? `Refund of $ ${response.data.refundInfo.refundAmount} has been initiated.`
          : response.data.refundInfo.reason,
      });

      setShowCancelDialog(false);
      
      // Navigate to rides page after successful cancellation
      setTimeout(() => {
        navigate('/rides');
      }, 2000);
      
    } catch (err) {
      console.error('Cancel error:', err);
      toast({
        title: "Cancellation Failed",
        description: err.response?.data?.error || "Failed to cancel booking",
        variant: "destructive"
      });
    } finally {
      setCancelLoading(false);
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getServiceLabel = (type) => {
    const labels = {
      'airport': 'Airport Transfer',
      'city-to-city': 'City-to-City',
      'cityToCity': 'City-to-City',
      'rentACar': 'Rent a Car',
      'rent-car': 'Rent a Car',
      'recreationalTrip': 'Recreational Trip',
      'trip': 'Recreational Trip'
    };
    return labels[type] || type;
  };

  return (
    <div className={`${appCenteredScreen} px-4`}>
      <Card className={`w-full max-w-md ${appCardSurface}`}>
        <CardHeader>
          <CardTitle className="text-center">
            {loading ? 'Processing...' : confirmed ? 'Booking Confirmed!' : 'Confirmation Failed'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading && (
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="h-12 w-12 animate-spin text-[#f97015]" aria-hidden />
              <p className="text-gray-600">Please wait while we confirm your booking...</p>
            </div>
          )}

          {!loading && confirmed && booking && (
            <div className="space-y-4">
              <div className="flex flex-col items-center gap-4">
                <CheckCircle className="w-16 h-16 text-green-600" />
                <h3 className="text-xl font-bold text-gray-900">Success!</h3>
                <p className="text-center text-gray-600">
                  Your booking has been confirmed successfully
                </p>
              </div>

              <div className="space-y-3 p-4 bg-gray-100 rounded">
                <div className="flex justify-between items-start">
                  <span className="text-gray-600 text-sm">Booking ID:</span>
                  <span className="font-mono text-xs bg-white px-2 py-1 rounded">
                    {booking._id}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-600 text-sm">Service:</span>
                  <span className="font-medium text-sm">{getServiceLabel(serviceType)}</span>
                </div>
                
                {(booking.pickupLocation || booking.originCity || booking.startLocation) && (
                  <div className="flex items-start gap-2 pt-2 border-t">
                    <MapPin className="h-4 w-4 mt-1 text-green-600 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-gray-500">Pickup Location</p>
                      <p className="text-sm font-medium">
                        {booking.pickupLocation || booking.originCity || booking.startLocation}
                      </p>
                    </div>
                  </div>
                )}

                {(booking.dropoffLocation || booking.destinationCity || booking.endLocation) && (
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 mt-1 text-red-600 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-gray-500">Dropoff Location</p>
                      <p className="text-sm font-medium">
                        {booking.dropoffLocation || booking.destinationCity || booking.endLocation}
                      </p>
                    </div>
                  </div>
                )}

                {(booking.bookingDateTime || booking.departureDateTime || booking.pickupDateTime || booking.startDateTime) && (
                  <div className="flex items-start gap-2 pt-2 border-t">
                    <Calendar className="h-4 w-4 mt-1 text-blue-600 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-gray-500">Pickup Time</p>
                      <p className="text-sm font-medium">
                        {formatDate(
                          booking.bookingDateTime || 
                          booking.departureDateTime || 
                          booking.pickupDateTime || 
                          booking.startDateTime
                        )}
                      </p>
                    </div>
                  </div>
                )}

                {booking.vehicleType && (
                  <div className="flex justify-between">
                    <span className="text-gray-600 text-sm">Vehicle Type:</span>
                    <span className="font-medium text-sm">{booking.vehicleType}</span>
                  </div>
                )}

                {booking.payment?.amount && (
                  <div className="flex justify-between pt-2 border-t">
                    <span className="text-gray-600 font-medium">Total Fare:</span>
                    <span className="font-bold text-lg text-green-600">
                      {/* {booking.payment.amount} PKR */}
                      {/* The following line of code is not tested */}
                      {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(booking.payment.amount)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span className="text-gray-600 text-sm">Status:</span>
                  <span className="font-semibold text-green-600 text-sm">Confirmed</span>
                </div>
              </div>

              <div className="flex items-start gap-2 p-3 bg-blue-50 rounded text-sm text-blue-800">
                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <p>
                  We will assign a driver shortly and notify you via SMS. You can track your booking in the "My Rides" section.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={handleEdit}
                >
                  <Edit className="h-4 w-4 mr-1" />
                  View/Edit
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={handleCancelClick}
                >
                  <X className="h-4 w-4 mr-1" />
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {!loading && error && (
            <div className="flex flex-col items-center gap-4">
              <XCircle className="w-16 h-16 text-red-600" />
              <div className="text-center space-y-2">
                <h3 className="text-xl font-bold text-gray-900">Confirmation Failed</h3>
                <p className="text-red-600 text-sm">{error}</p>
                <p className="text-gray-500 text-xs mt-2">
                  This link may have expired or the booking may have already been confirmed.
                </p>
              </div>
            </div>
          )}

          {!loading && (
            <div className="mt-6 space-y-2">
              <Button
                className="w-full"
                onClick={() => navigate('/rides')}
              >
                View My Rides
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => navigate('/dashboard')}
              >
                Back to Dashboard
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Cancel Confirmation Dialog */}
      <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Booking</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p>Are you sure you want to cancel this booking?</p>
            {booking && (
              <div className="p-4 bg-gray-50 rounded space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Service:</span>
                  <span>{getServiceLabel(serviceType)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Amount Paid:</span>
                  {/* <span className="font-semibold">{booking.payment?.amount || 0} PKR</span> */}
                  {/* The following line of code is not tested */}
                  <span className="font-semibold">
                    {booking.payment?.amount ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(booking.payment.amount) : '$0.00'}
                  </span>
                </div>
              </div>
            )}
            <div className="flex items-start gap-2 p-3 bg-amber-50 rounded text-sm text-amber-800">
              <AlertCircle className="h-4 w-4 mt-0.5" />
              <div>
                <p className="font-medium">Refund Policy</p>
                <p className="text-xs mt-1">
                  Refund amount depends on cancellation time. You will see the exact refund amount after cancellation.
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCancelDialog(false)}
              disabled={cancelLoading}
            >
              Keep Booking
            </Button>
            <Button
              variant="destructive"
              onClick={confirmCancel}
              disabled={cancelLoading}
            >
              {cancelLoading ? 'Cancelling...' : 'Yes, Cancel'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}