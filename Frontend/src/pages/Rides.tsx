import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Calendar,
  MapPin,
  Edit,
  X,
  CheckCircle,
  Clock,
  AlertCircle,
  Car,
  Plane,
  Navigation,
  PartyPopper,
  Users
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/use-toast";
import {
  appCardSurface,
  appHeaderBar,
  appHeaderBarInner,
  appPageBackground,
  appPageBody,
} from "@/lib/app-shell";
import { SkyMoveLogoLoader } from "@/components/SkyMoveLogoLoader";

const serviceIcons = {
  airport: Plane,
  cityToCity: Navigation,
  rentACar: Car,
  recreationalTrip: PartyPopper
};

const serviceLabels = {
  airport: 'Airport Transfer',
  cityToCity: 'City-to-City',
  rentACar: 'Rent a Car',
  recreationalTrip: 'Recreational Trip'
};

export default function Rides() {
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selectedRide, setSelectedRide] = useState(null);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [refundInfo, setRefundInfo] = useState(null);
  const [seatsToCancel, setSeatsToCancel] = useState(1);
  const [seatCancelError, setSeatCancelError] = useState('');
  
  const navigate = useNavigate();
  const baseURL = import.meta.env.VITE_API_BASE || "http://localhost:5000";

  useEffect(() => {
    fetchRides();
  }, [filter]);

  const fetchRides = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      const response = await axios.get(`${baseURL}/api/rides`, {
        params: { status: filter },
        headers: { Authorization: `Bearer ${token}` }
      });

      setRides(response.data.rides || []);
    } catch (error) {
      console.error('Failed to fetch rides:', error);
      toast({
        title: "Error",
        description: "Failed to load your rides",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (ride) => {
    // Navigate to appropriate edit page based on service type with full booking data
    const editRoutes = {
      airport: '/airport-services',
      cityToCity: '/service/outstation',
      rentACar: '/service/rent-car',
      recreationalTrip: '/service/trip'
    };
    
    // Pass the full ride data to pre-fill the form
    navigate(editRoutes[ride.serviceType], { 
      state: { 
        editMode: true, 
        booking: ride,
        bookingId: ride._id 
      } 
    });
  };

  const handleCancelClick = (ride) => {
    setSelectedRide(ride);
    setRefundInfo(null);
    setSeatCancelError('');
    
    // For recreational trips, initialize seat cancellation
    if (ride.serviceType === 'recreationalTrip') {
      const totalSeats = ride.userBooking?.seatsBooked || 1;
      const isPublic = ride.isPublic;
      
      // For public trips, default to canceling all seats but allow partial
      // For private trips, always cancel all (no option to choose)
      setSeatsToCancel(totalSeats);
    }
    
    setShowCancelDialog(true);
  };

  const validateSeatsToCancel = () => {
    if (!selectedRide || selectedRide.serviceType !== 'recreationalTrip') {
      return true;
    }

    const totalSeats = selectedRide.userBooking?.seatsBooked || 1;
    const isPublic = selectedRide.isPublic;
    
    // For private trips, no validation needed (always cancel all)
    if (!isPublic) {
      return true;
    }
    
    if (!seatsToCancel || seatsToCancel < 1) {
      setSeatCancelError('Please enter at least 1 seat to cancel');
      return false;
    }
    
    if (seatsToCancel > totalSeats) {
      setSeatCancelError(`You can only cancel up to ${totalSeats} seat${totalSeats > 1 ? 's' : ''}`);
      return false;
    }
    
    if (!Number.isInteger(Number(seatsToCancel))) {
      setSeatCancelError('Please enter a whole number');
      return false;
    }
    
    setSeatCancelError('');
    return true;
  };

  const confirmCancel = async () => {
    if (!selectedRide) return;

    // Validate seats for public recreational trips
    if (selectedRide.serviceType === 'recreationalTrip' && selectedRide.isPublic) {
      if (!validateSeatsToCancel()) {
        return;
      }
    }

    try {
      setCancelLoading(true);
      const token = localStorage.getItem('token');

      const requestData = {
        serviceType: selectedRide.serviceType
      };

      // Add seats to cancel for public recreational trips
      if (selectedRide.serviceType === 'recreationalTrip' && selectedRide.isPublic) {
        requestData.seatsToCancel = parseInt(seatsToCancel);
      }

      const response = await axios.delete(
        `${baseURL}/api/rides/${selectedRide._id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          data: requestData
        }
      );

      setRefundInfo(response.data.refundInfo);
      
      // Different messages based on service type and partial cancellation
      if (selectedRide.serviceType === 'recreationalTrip') {
        const totalSeats = selectedRide.userBooking?.seatsBooked || 1;
        const isPublic = selectedRide.isPublic;
        const isPartialCancel = isPublic && seatsToCancel < totalSeats;
        
        if (isPartialCancel) {
          toast({
            title: "Seats Cancelled",
            description: response.data.refundInfo.refundAmount > 0 
              // ? `${seatsToCancel} seat${seatsToCancel > 1 ? 's' : ''} cancelled. Refund of ${response.data.refundInfo.refundAmount} PKR will be processed within 5-7 business days.`
              ? `${seatsToCancel} seat${seatsToCancel > 1 ? 's' : ''} cancelled. Refund of $ ${response.data.refundInfo.refundAmount} has been initiated.`
              : `${seatsToCancel} seat${seatsToCancel > 1 ? 's' : ''} cancelled. ${response.data.refundInfo.reason}`,
          });
        } else {
          toast({
            title: "Booking Cancelled",
            description: response.data.refundInfo.refundAmount > 0 
              // ? `Refund of ${response.data.refundInfo.refundAmount} PKR will be processed within 5-7 business days.`
              ? `Refund of $ ${response.data.refundInfo.refundAmount} has been initiated.`
              : response.data.refundInfo.reason,
          });
        }
      } else {
        // For other services, just confirm cancellation
        toast({
          title: "Booking Cancelled",
          description: "Your booking has been cancelled successfully.",
        });
      }

      setShowCancelDialog(false);
      fetchRides();
      
    } catch (error) {
      console.error('Cancel error:', error);
      toast({
        title: "Cancellation Failed",
        description: error.response?.data?.error || "Failed to cancel booking",
        variant: "destructive"
      });
    } finally {
      setCancelLoading(false);
    }
  };

  const handleConfirm = async (ride) => {
    try {
      const token = localStorage.getItem('token');

      await axios.post(
        `${baseURL}/api/rides/${ride._id}/confirm`,
        { serviceType: ride.serviceType },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast({
        title: "Booking Confirmed",
        description: "Your booking has been confirmed successfully",
      });

      fetchRides();
      
    } catch (error) {
      console.error('Confirm error:', error);
      toast({
        title: "Confirmation Failed",
        description: error.response?.data?.error || "Failed to confirm booking",
        variant: "destructive"
      });
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      estimated: { variant: "secondary", label: "Estimated", color: "bg-blue-100 text-blue-800" },
      confirmed: { variant: "default", label: "Confirmed", color: "bg-green-100 text-green-800" },
      'driver-assigned': { variant: "default", label: "Driver Assigned", color: "bg-indigo-100 text-indigo-800" },
      'in-progress': { variant: "default", label: "In Progress", color: "bg-purple-100 text-purple-800" },
      completed: { variant: "outline", label: "Completed", color: "bg-gray-100 text-gray-800" },
      cancelled: { variant: "destructive", label: "Cancelled", color: "bg-red-100 text-red-800" },
      Pending: { variant: "secondary", label: "Payment Pending", color: "bg-yellow-100 text-yellow-800" },
      Paid: { variant: "default", label: "Paid", color: "bg-green-100 text-green-800" },
      Refunded: { variant: "outline", label: "Refunded", color: "bg-gray-100 text-gray-600" }
    };

    const config = statusConfig[status] || { variant: "outline", label: status, color: "bg-gray-100 text-gray-800" };
    return (
      <Badge variant={config.variant} className={config.color}>
        {config.label}
      </Badge>
    );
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

    const RideCard = ({ ride }) => {
    const ServiceIcon = serviceIcons[ride.serviceType];
    
    const isCancelled = ride.status === 'cancelled';
    const isRecreationalTrip = ride.serviceType === 'recreationalTrip';
    const recPaymentStatus = ride.userBooking?.paymentStatus;
    const isPublicTrip = ride.isPublic;
    
    // Determine which status to display
    let displayStatus = ride.status;
    if (isRecreationalTrip && recPaymentStatus) {
        if (isCancelled) {
        displayStatus = 'cancelled';
        } else if (recPaymentStatus === 'Refunded') {
        displayStatus = 'Refunded';
        } else {
        displayStatus = recPaymentStatus;
        }
    }
    
    const seatCount = isRecreationalTrip ? ride.userBooking?.seatsBooked || 1 : null;
    
    // For recreational trips: NEVER show edit button
    // For other services: use backend flag
    const showEditButton = !isRecreationalTrip && ride.canEdit;
    const showCancelButton = ride.canCancel;
    const showConfirmButton = ride.canConfirm;
    
    return (
        <Card className={`${appCardSurface} transition-shadow hover:shadow-md`}>
        <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
                <ServiceIcon className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">
                {serviceLabels[ride.serviceType]}
                </CardTitle>
            </div>
            <div className="flex gap-2 items-center">
                {getStatusBadge(displayStatus)}
                {isRecreationalTrip && isPublicTrip && (
                <Badge variant="outline" className="bg-purple-50 text-purple-700">
                    Public
                </Badge>
                )}
                {isRecreationalTrip && !isPublicTrip && (
                <Badge variant="outline" className="bg-indigo-50 text-indigo-700">
                    Private
                </Badge>
                )}
            </div>
            </div>
        </CardHeader>
        <CardContent className="space-y-4">
            {/* Location Info */}
            <div className="space-y-2">
            <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 mt-1 text-green-600" />
                <div className="flex-1">
                <p className="text-sm font-medium">Pickup</p>
                <p className="text-sm text-muted-foreground">
                    {ride.pickupLocation || ride.startLocation || ride.originCity || 'N/A'}
                </p>
                </div>
            </div>
            {(ride.dropoffLocation || ride.endLocation || ride.destinationCity) && (
                <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 mt-1 text-red-600" />
                <div className="flex-1">
                    <p className="text-sm font-medium">Dropoff</p>
                    <p className="text-sm text-muted-foreground">
                    {ride.dropoffLocation || ride.endLocation || ride.destinationCity}
                    </p>
                </div>
                </div>
            )}
            </div>

            {/* Time Info */}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            {formatDate(ride.pickupTime)}
            </div>

            {/* Vehicle/Trip Info */}
            {ride.vehicleType && (
            <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Vehicle Type:</span>
                <span className="font-medium">{ride.vehicleType}</span>
            </div>
            )}

            {ride.passengerCount && !isRecreationalTrip && (
            <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Passengers:</span>
                <span className="font-medium">{ride.passengerCount}</span>
            </div>
            )}

            {/* Seat count for recreational trips */}
            {isRecreationalTrip && seatCount && (
            <div className="flex items-center gap-2 p-2 bg-blue-50 rounded text-sm">
                <Users className="h-4 w-4 text-blue-600" />
                <span className="text-blue-800">
                <span className="font-semibold">{seatCount}</span> {seatCount === 1 ? 'seat' : 'seats'} booked
                </span>
            </div>
            )}

            {/* Payment Info */}
            <div className="flex items-center justify-between pt-2 border-t">
            <span className="text-sm font-medium">Total Fare</span>
            <span className="text-lg font-bold">
                {/* {ride.payment?.amount || ride.userBooking?.paidAmount || 0} PKR */}
                ${ride.payment?.amount || ride.userBooking?.paidAmount || 0}
            </span>
            </div>

            {/* Action Buttons */}
            {(showConfirmButton || showEditButton || showCancelButton) && (
            <>
                <div className="flex gap-2 pt-2">
                {showConfirmButton && (
                    <Button
                    size="sm"
                    onClick={() => handleConfirm(ride)}
                    className="flex-1"
                    >
                    <CheckCircle className="h-4 w-4 mr-1" />
                    Confirm
                    </Button>
                )}
                
                {showEditButton && (
                    <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleEdit(ride)}
                    className="flex-1"
                    >
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                    </Button>
                )}
                
                {showCancelButton && (
                    <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleCancelClick(ride)}
                    className="w-full"
                    >
                    <X className="h-4 w-4 mr-1" />
                    {isRecreationalTrip && isPublicTrip ? 'Cancel Seats' : 'Cancel'}
                    </Button>
                )}
                </div>

                {/* Show edit warning only for non-recreational trips */}
                {showEditButton && !isRecreationalTrip && (
                <div className="flex items-start gap-2 p-2 bg-amber-50 rounded text-xs text-amber-800">
                    <Clock className="h-3 w-3 mt-0.5" />
                    <span>You can edit or cancel this booking until 35 minutes before pickup</span>
                </div>
                )}

                {/* Show prepaid notice for recreational trips */}
                {isRecreationalTrip && showCancelButton && (
                <div className="flex items-start gap-2 p-2 bg-blue-50 rounded text-xs text-blue-800">
                    <AlertCircle className="h-3 w-3 mt-0.5" />
                    <span>
                    {isPublicTrip 
                        ? 'This is a prepaid trip. You can cancel individual seats or your entire booking.'
                        : 'This is a prepaid private trip. Cancellation will apply to your entire booking.'}
                    </span>
                </div>
                )}
            </>
            )}

            {/* Status indicator for rides */}
            {!['estimated', 'cancelled', 'pending'].includes(ride.status) && !isRecreationalTrip && (
            <div className="flex items-start gap-2 p-2 bg-green-50 rounded text-xs text-green-800">
                <CheckCircle className="h-3 w-3 mt-0.5" />
                <span>
                {ride.status === 'confirmed' && 'Your booking is confirmed. Driver will be assigned soon.'}
                {ride.status === 'driver-assigned' && 'Driver has been assigned to your booking.'}
                {ride.status === 'in-progress' && 'Your ride is currently in progress.'}
                {ride.status === 'completed' && 'This ride has been completed.'}
                </span>
            </div>
            )}

            {/* Recreational trip status */}
            {isRecreationalTrip && !isCancelled && recPaymentStatus === 'Paid' && (
            <div className="flex items-start gap-2 p-2 bg-green-50 rounded text-xs text-green-800">
                <CheckCircle className="h-3 w-3 mt-0.5" />
                <span>
                Your trip is confirmed and paid. 
                {isPublicTrip && ` You have ${seatCount} seat${seatCount > 1 ? 's' : ''} booked.`}
                </span>
            </div>
            )}

            {/* Cancelled status indicator */}
            {isCancelled && (
            <div className="flex items-start gap-2 p-2 bg-red-50 rounded text-xs text-red-800">
                <AlertCircle className="h-3 w-3 mt-0.5" />
                <span>This booking has been cancelled</span>
            </div>
            )}

            {/* Note/Additional Info - only for non-recreational trips */}
            {(ride.noteForDriver || ride.note) && !isCancelled && !isRecreationalTrip && (
            <div className="p-2 bg-blue-50 rounded text-xs text-blue-800">
                <p className="font-medium">Note:</p>
                <p>{ride.noteForDriver || ride.note}</p>
            </div>
            )}
        </CardContent>
        </Card>
    );
    };

  return (
    <div className={appPageBackground}>
      <header className={appHeaderBar}>
        <div className={`${appHeaderBarInner} justify-between gap-y-3`}>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">My Rides</h1>
            <p className="text-sm text-gray-500">View and manage your bookings</p>
          </div>
          <Button variant="outline" className="shrink-0 border-gray-200" onClick={() => navigate("/dashboard")}>
            Back to Dashboard
          </Button>
        </div>
      </header>

      <div className={appPageBody}>
      <Tabs value={filter} onValueChange={setFilter} className="mb-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="all">All Rides</TabsTrigger>
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="past">Past</TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <SkyMoveLogoLoader variant="full" message="Loading your rides…" />
        </div>
      ) : rides.length === 0 ? (
        <Card className={appCardSurface}>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg text-muted-foreground">No rides found</p>
            <Button className="mt-4" onClick={() => navigate('/dashboard')}>
              Book a Ride
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rides.map((ride) => (
            <RideCard key={ride._id} ride={ride} />
          ))}
        </div>
      )}

      {/* Cancel Confirmation Dialog */}
      <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Booking</DialogTitle>
            <DialogDescription>
              {selectedRide?.serviceType === 'recreationalTrip' && selectedRide?.isPublic
                ? 'Choose how many seats you want to cancel'
                : 'Are you sure you want to cancel this booking?'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {selectedRide && (
              <div className="p-4 bg-gray-50 rounded space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Booking ID:</span>
                  <span className="font-mono text-xs">{selectedRide._id.slice(-8)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Service:</span>
                  <span>{serviceLabels[selectedRide.serviceType]}</span>
                </div>
                
                {/* Show seat selection ONLY for PUBLIC recreational trips */}
                {selectedRide.serviceType === 'recreationalTrip' && selectedRide.isPublic && (
                  <>
                    <div className="flex justify-between pt-2 border-t">
                      <span className="text-muted-foreground">Total Seats Booked:</span>
                      <span className="font-semibold">{selectedRide.userBooking?.seatsBooked || 1}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Price per Seat:</span>
                      <span className="font-semibold">
                        {/* {Math.round((selectedRide.userBooking?.paidAmount || 0) / (selectedRide.userBooking?.seatsBooked || 1))} PKR */}
                        ${Math.round((selectedRide.userBooking?.paidAmount || 0) / (selectedRide.userBooking?.seatsBooked || 1))}
                      </span>
                    </div>
                    
                    <div className="pt-3 space-y-2">
                      <Label htmlFor="seatsToCancel">Number of seats to cancel</Label>
                      <Input
                        id="seatsToCancel"
                        type="number"
                        min="1"
                        max={selectedRide.userBooking?.seatsBooked || 1}
                        value={seatsToCancel}
                        onChange={(e) => {
                          setSeatsToCancel(e.target.value);
                          setSeatCancelError('');
                        }}
                        onBlur={validateSeatsToCancel}
                        className={seatCancelError ? 'border-red-500' : ''}
                      />
                      {seatCancelError && (
                        <p className="text-xs text-red-600">{seatCancelError}</p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {/* Estimated refund: {Math.round(((selectedRide.userBooking?.paidAmount || 0) / (selectedRide.userBooking?.seatsBooked || 1)) * (seatsToCancel || 0))} PKR */}
                        Estimated refund: ${Math.round(((selectedRide.userBooking?.paidAmount || 0) / (selectedRide.userBooking?.seatsBooked || 1)) * (seatsToCancel || 0))}
                        (subject to cancellation policy)
                      </p>
                    </div>
                  </>
                )}
                
                {/* Show total amount for PRIVATE recreational trips or non-recreational services */}
                {(selectedRide.serviceType === 'recreationalTrip' && !selectedRide.isPublic) && (
                  <div className="flex justify-between pt-2 border-t">
                    <span className="text-muted-foreground">Amount Paid:</span>
                    <span className="font-semibold">
                      {/* {selectedRide.userBooking?.paidAmount || 0} PKR */}
                      ${selectedRide.userBooking?.paidAmount || 0}
                    </span>
                  </div>
                )}
                
                {selectedRide.serviceType !== 'recreationalTrip' && (
                  <div className="flex justify-between pt-2 border-t">
                    <span className="text-muted-foreground">Amount:</span>
                    <span className="font-semibold">
                      {/* {selectedRide.payment?.amount || 0} PKR */}
                      ${selectedRide.payment?.amount || 0}
                    </span>
                  </div>
                )}
              </div>
            )}
            
            {/* Only show refund policy for recreational trips (prepaid) */}
            {selectedRide?.serviceType === 'recreationalTrip' && (
              <div className="flex items-start gap-2 p-3 bg-amber-50 rounded text-sm text-amber-800">
                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium">Refund Policy</p>
                  <p className="text-xs mt-1">
                    {selectedRide.isPublic && seatsToCancel < (selectedRide.userBooking?.seatsBooked || 1)
                      ? `Cancelling ${seatsToCancel} seat${seatsToCancel > 1 ? 's' : ''}. Remaining ${(selectedRide.userBooking?.seatsBooked || 1) - seatsToCancel} seat${((selectedRide.userBooking?.seatsBooked || 1) - seatsToCancel) > 1 ? 's' : ''} will remain active.`
                      : 'Refund amount depends on cancellation time. Processing fee may apply.'}
                  </p>
                </div>
              </div>
            )}
            
            {/* For other services, show different message */}
            {selectedRide?.serviceType !== 'recreationalTrip' && (
              <div className="flex items-start gap-2 p-3 bg-blue-50 rounded text-sm text-blue-800">
                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium">Cancellation Notice</p>
                  <p className="text-xs mt-1">
                    This booking will be cancelled. No payment has been processed yet for this service.
                  </p>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowCancelDialog(false);
                setSeatCancelError('');
              }}
              disabled={cancelLoading}
            >
              Keep Booking
            </Button>
            <Button
              variant="destructive"
              onClick={confirmCancel}
              disabled={cancelLoading || (selectedRide?.serviceType === 'recreationalTrip' && selectedRide?.isPublic && !!seatCancelError)}
            >
              {cancelLoading ? 'Cancelling...' : 
                selectedRide?.serviceType === 'recreationalTrip' && selectedRide?.isPublic && seatsToCancel < (selectedRide.userBooking?.seatsBooked || 1)
                  ? `Cancel ${seatsToCancel} Seat${seatsToCancel > 1 ? 's' : ''}`
                  : 'Yes, Cancel'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}


// import { useState, useEffect } from 'react';
// import { useNavigate } from 'react-router-dom';
// import axios from 'axios';
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import { Button } from "@/components/ui/button";
// import { Badge } from "@/components/ui/badge";
// import {
//   Calendar,
//   MapPin,
//   Edit,
//   X,
//   CheckCircle,
//   Clock,
//   AlertCircle,
//   Car,
//   Plane,
//   Navigation,
//   PartyPopper
// } from 'lucide-react';
// import {
//   Dialog,
//   DialogContent,
//   DialogHeader,
//   DialogTitle,
//   DialogFooter,
// } from "@/components/ui/dialog";
// import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
// import { toast } from "@/components/ui/use-toast";

// const serviceIcons = {
//   airport: Plane,
//   cityToCity: Navigation,
//   rentACar: Car,
//   recreationalTrip: PartyPopper
// };

// const serviceLabels = {
//   airport: 'Airport Transfer',
//   cityToCity: 'City-to-City',
//   rentACar: 'Rent a Car',
//   recreationalTrip: 'Recreational Trip'
// };

// export default function Rides() {
//   const [rides, setRides] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [filter, setFilter] = useState('all');
//   const [selectedRide, setSelectedRide] = useState(null);
//   const [showCancelDialog, setShowCancelDialog] = useState(false);
//   const [cancelLoading, setCancelLoading] = useState(false);
//   const [refundInfo, setRefundInfo] = useState(null);
  
//   const navigate = useNavigate();
//   const baseURL = import.meta.env.VITE_API_BASE || "http://localhost:5000";

//   useEffect(() => {
//     fetchRides();
//   }, [filter]);

//   const fetchRides = async () => {
//     try {
//       setLoading(true);
//       const token = localStorage.getItem('token');
      
//       const response = await axios.get(`${baseURL}/api/rides`, {
//         params: { status: filter },
//         headers: { Authorization: `Bearer ${token}` }
//       });

//       setRides(response.data.rides || []);
//     } catch (error) {
//       console.error('Failed to fetch rides:', error);
//       toast({
//         title: "Error",
//         description: "Failed to load your rides",
//         variant: "destructive"
//       });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleEdit = (ride) => {
//     // Navigate to appropriate edit page based on service type with full booking data
//     const editRoutes = {
//       airport: '/airport-services',
//       cityToCity: '/service/outstation',
//       rentACar: '/service/rent-car',
//       recreationalTrip: '/service/trip'
//     };
    
//     // Pass the full ride data to pre-fill the form
//     navigate(editRoutes[ride.serviceType], { 
//       state: { 
//         editMode: true, 
//         booking: ride,
//         bookingId: ride._id 
//       } 
//     });
//   };

//   const handleCancelClick = (ride) => {
//     setSelectedRide(ride);
//     setRefundInfo(null);
//     setShowCancelDialog(true);
//   };

//   const confirmCancel = async () => {
//     if (!selectedRide) return;

//     try {
//       setCancelLoading(true);
//       const token = localStorage.getItem('token');

//       const response = await axios.delete(
//         `${baseURL}/api/rides/${selectedRide._id}`,
//         {
//           headers: { Authorization: `Bearer ${token}` },
//           data: { serviceType: selectedRide.serviceType }
//         }
//       );

//       setRefundInfo(response.data.refundInfo);
      
//       toast({
//         title: "Booking Cancelled",
//         description: response.data.refundInfo.refundAmount > 0 
//           ? `Refund of ${response.data.refundInfo.refundAmount} PKR will be processed within 5-7 business days.`
//           : response.data.refundInfo.reason,
//       });

//       setShowCancelDialog(false);
//       fetchRides();
      
//     } catch (error) {
//       console.error('Cancel error:', error);
//       toast({
//         title: "Cancellation Failed",
//         description: error.response?.data?.error || "Failed to cancel booking",
//         variant: "destructive"
//       });
//     } finally {
//       setCancelLoading(false);
//     }
//   };

//   const handleConfirm = async (ride) => {
//     try {
//       const token = localStorage.getItem('token');

//       await axios.post(
//         `${baseURL}/api/rides/${ride._id}/confirm`,
//         { serviceType: ride.serviceType },
//         { headers: { Authorization: `Bearer ${token}` } }
//       );

//       toast({
//         title: "Booking Confirmed",
//         description: "Your booking has been confirmed successfully",
//       });

//       fetchRides();
      
//     } catch (error) {
//       console.error('Confirm error:', error);
//       toast({
//         title: "Confirmation Failed",
//         description: error.response?.data?.error || "Failed to confirm booking",
//         variant: "destructive"
//       });
//     }
//   };

//   const getStatusBadge = (status) => {
//     const statusConfig = {
//       estimated: { variant: "secondary", label: "Estimated", color: "bg-blue-100 text-blue-800" },
//       confirmed: { variant: "default", label: "Confirmed", color: "bg-green-100 text-green-800" },
//       'driver-assigned': { variant: "default", label: "Driver Assigned", color: "bg-indigo-100 text-indigo-800" },
//       'in-progress': { variant: "default", label: "In Progress", color: "bg-purple-100 text-purple-800" },
//       completed: { variant: "outline", label: "Completed", color: "bg-gray-100 text-gray-800" },
//       cancelled: { variant: "destructive", label: "Cancelled", color: "bg-red-100 text-red-800" },
//       Pending: { variant: "secondary", label: "Payment Pending", color: "bg-yellow-100 text-yellow-800" },
//       Paid: { variant: "default", label: "Paid", color: "bg-green-100 text-green-800" }
//     };

//     const config = statusConfig[status] || { variant: "outline", label: status, color: "bg-gray-100 text-gray-800" };
//     return (
//       <Badge variant={config.variant} className={config.color}>
//         {config.label}
//       </Badge>
//     );
//   };

//   const formatDate = (date) => {
//     return new Date(date).toLocaleString('en-US', {
//       month: 'short',
//       day: 'numeric',
//       year: 'numeric',
//       hour: '2-digit',
//       minute: '2-digit'
//     });
//   };

//   const RideCard = ({ ride }) => {
//     const ServiceIcon = serviceIcons[ride.serviceType];
    
//     // For recreational trips, check if it's already paid
//     const isRecreationalPaid = ride.serviceType === 'recreationalTrip' && 
//                                ride.userBooking?.paymentStatus === 'Paid';
    
//     // Don't show confirm button for recreational trips that are already paid
//     const shouldShowConfirm = ride.canConfirm && !isRecreationalPaid;
    
//     return (
//       <Card className="hover:shadow-md transition-shadow">
//         <CardHeader className="pb-3">
//           <div className="flex items-start justify-between">
//             <div className="flex items-center gap-2">
//               <ServiceIcon className="h-5 w-5 text-primary" />
//               <CardTitle className="text-lg">
//                 {serviceLabels[ride.serviceType]}
//               </CardTitle>
//             </div>
//             {getStatusBadge(ride.userBooking?.paymentStatus || ride.status)}
//           </div>
//         </CardHeader>
//         <CardContent className="space-y-4">
//           {/* Location Info */}
//           <div className="space-y-2">
//             <div className="flex items-start gap-2">
//               <MapPin className="h-4 w-4 mt-1 text-green-600" />
//               <div className="flex-1">
//                 <p className="text-sm font-medium">Pickup</p>
//                 <p className="text-sm text-muted-foreground">
//                   {ride.pickupLocation || ride.startLocation || ride.originCity || 'N/A'}
//                 </p>
//               </div>
//             </div>
//             {(ride.dropoffLocation || ride.endLocation || ride.destinationCity) && (
//               <div className="flex items-start gap-2">
//                 <MapPin className="h-4 w-4 mt-1 text-red-600" />
//                 <div className="flex-1">
//                   <p className="text-sm font-medium">Dropoff</p>
//                   <p className="text-sm text-muted-foreground">
//                     {ride.dropoffLocation || ride.endLocation || ride.destinationCity}
//                   </p>
//                 </div>
//               </div>
//             )}
//           </div>

//           {/* Time Info */}
//           <div className="flex items-center gap-2 text-sm text-muted-foreground">
//             <Calendar className="h-4 w-4" />
//             {formatDate(ride.pickupTime)}
//           </div>

//           {/* Vehicle/Trip Info */}
//           {ride.vehicleType && (
//             <div className="flex items-center justify-between text-sm">
//               <span className="text-muted-foreground">Vehicle Type:</span>
//               <span className="font-medium">{ride.vehicleType}</span>
//             </div>
//           )}

//           {ride.passengerCount && (
//             <div className="flex items-center justify-between text-sm">
//               <span className="text-muted-foreground">Passengers:</span>
//               <span className="font-medium">{ride.passengerCount}</span>
//             </div>
//           )}

//           {/* Payment Info */}
//           <div className="flex items-center justify-between pt-2 border-t">
//             <span className="text-sm font-medium">Total Fare</span>
//             <span className="text-lg font-bold">
//               {ride.payment?.amount || ride.userBooking?.paidAmount || 0} PKR
//             </span>
//           </div>

//           {/* Action Buttons */}
//           <div className="flex gap-2 pt-2">
//             {shouldShowConfirm && (
//               <Button
//                 size="sm"
//                 onClick={() => handleConfirm(ride)}
//                 className="flex-1"
//               >
//                 <CheckCircle className="h-4 w-4 mr-1" />
//                 Confirm
//               </Button>
//             )}
            
//             {ride.canEdit && (
//               <Button
//                 size="sm"
//                 variant="outline"
//                 onClick={() => handleEdit(ride)}
//                 className="flex-1"
//               >
//                 <Edit className="h-4 w-4 mr-1" />
//                 Edit
//               </Button>
//             )}
            
//             {ride.canCancel && (
//               <Button
//                 size="sm"
//                 variant="destructive"
//                 onClick={() => handleCancelClick(ride)}
//                 className="flex-1"
//               >
//                 <X className="h-4 w-4 mr-1" />
//                 Cancel
//               </Button>
//             )}
//           </div>

//           {/* Edit Time Warning */}
//           {ride.canEdit && (
//             <div className="flex items-start gap-2 p-2 bg-amber-50 rounded text-xs text-amber-800">
//               <Clock className="h-3 w-3 mt-0.5" />
//               <span>You can edit this booking until 35 minutes before pickup</span>
//             </div>
//           )}

//           {/* Note/Additional Info */}
//           {(ride.noteForDriver || ride.note) && (
//             <div className="p-2 bg-blue-50 rounded text-xs text-blue-800">
//               <p className="font-medium">Note:</p>
//               <p>{ride.noteForDriver || ride.note}</p>
//             </div>
//           )}
//         </CardContent>
//       </Card>
//     );
//   };

//   return (
//     <div className="container mx-auto px-4 py-8 max-w-6xl">
//       <div className="flex items-center justify-between mb-6">
//         <h1 className="text-3xl font-bold">My Rides</h1>
//         <Button variant="outline" onClick={() => navigate('/dashboard')}>
//           Back to Dashboard
//         </Button>
//       </div>

//       <Tabs value={filter} onValueChange={setFilter} className="mb-6">
//         <TabsList className="grid w-full grid-cols-3">
//           <TabsTrigger value="all">All Rides</TabsTrigger>
//           <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
//           <TabsTrigger value="past">Past</TabsTrigger>
//         </TabsList>
//       </Tabs>

//       {loading ? (
//         <div className="flex items-center justify-center py-12">
//           <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
//         </div>
//       ) : rides.length === 0 ? (
//         <Card>
//           <CardContent className="flex flex-col items-center justify-center py-12">
//             <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
//             <p className="text-lg text-muted-foreground">No rides found</p>
//             <Button className="mt-4" onClick={() => navigate('/dashboard')}>
//               Book a Ride
//             </Button>
//           </CardContent>
//         </Card>
//       ) : (
//         <div className="grid gap-4 md:grid-cols-2">
//           {rides.map((ride) => (
//             <RideCard key={ride._id} ride={ride} />
//           ))}
//         </div>
//       )}

//       {/* Cancel Confirmation Dialog */}
//       <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
//         <DialogContent>
//           <DialogHeader>
//             <DialogTitle>Cancel Booking</DialogTitle>
//           </DialogHeader>
//           <div className="space-y-4 py-4">
//             <p>Are you sure you want to cancel this booking?</p>
//             {selectedRide && (
//               <div className="p-4 bg-gray-50 rounded space-y-2 text-sm">
//                 <div className="flex justify-between">
//                   <span className="text-muted-foreground">Booking ID:</span>
//                   <span className="font-mono">{selectedRide._id}</span>
//                 </div>
//                 <div className="flex justify-between">
//                   <span className="text-muted-foreground">Service:</span>
//                   <span>{serviceLabels[selectedRide.serviceType]}</span>
//                 </div>
//                 <div className="flex justify-between">
//                   <span className="text-muted-foreground">Amount Paid:</span>
//                   <span className="font-semibold">
//                     {selectedRide.payment?.amount || selectedRide.userBooking?.paidAmount || 0} PKR
//                   </span>
//                 </div>
//               </div>
//             )}
//             <div className="flex items-start gap-2 p-3 bg-amber-50 rounded text-sm text-amber-800">
//               <AlertCircle className="h-4 w-4 mt-0.5" />
//               <div>
//                 <p className="font-medium">Refund Policy</p>
//                 <p className="text-xs mt-1">
//                   Refund amount depends on cancellation time. Processing fee may apply.
//                   You will see the exact refund amount after cancellation.
//                 </p>
//               </div>
//             </div>
//           </div>
//           <DialogFooter>
//             <Button
//               variant="outline"
//               onClick={() => setShowCancelDialog(false)}
//               disabled={cancelLoading}
//             >
//               Keep Booking
//             </Button>
//             <Button
//               variant="destructive"
//               onClick={confirmCancel}
//               disabled={cancelLoading}
//             >
//               {cancelLoading ? 'Cancelling...' : 'Yes, Cancel'}
//             </Button>
//           </DialogFooter>
//         </DialogContent>
//       </Dialog>
//     </div>
//   );
// }