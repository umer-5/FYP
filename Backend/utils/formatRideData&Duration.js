export const formatDuration = (durationInMinutes) => {
  if (!durationInMinutes || durationInMinutes === "N/A") return "N/A";
  
  // Convert to number if it's a string
  const duration = typeof durationInMinutes === 'string' ? parseFloat(durationInMinutes) : durationInMinutes;
  
  if (isNaN(duration)) return "N/A";
  
  const hours = Math.floor(duration / 60);
  const minutes = Math.round(duration % 60);
  
  if (hours === 0) {
    return `${minutes}m`;
  } else if (minutes === 0) {
    return `${hours}h`;
  } else {
    return `${hours}h ${minutes}m`;
  }
}

export const formatRideData = (ride, serviceType) => {
  const formatted = {
    id: ride._id,
    serviceType,
    status: ride.status,
    date: null,
    time: null,
    pickupTime: null, // ✅ ADDED: ISO datetime for frontend
    from: null,
    to: null,
    customer: null,
    customerPhone: null,
    distance: ride.distance ? `${ride.distance} km` : "N/A", // ✅ IMPROVED: Added unit
    duration: formatDuration(ride.duration || ride.estimatedDuration), // ✅ FIXED: Format duration
    fare: ride.payment?.amount ? `$${ride.payment.amount.toFixed(2)}` : "N/A",
    paymentStatus: ride.payment?.status || "Pending",
    paymentMethod: ride.payment?.method || "N/A",
    otpCode: ride.otpCode || null,
    navigationLink: ride.navigationLinkForDriver || null,
    trackingLink: ride.trackingLinkForCustomer || null,
  };

  switch (serviceType) {
    case "airport":
      formatted.pickupTime = ride.bookingDateTime; // ✅ ADDED
      formatted.date = ride.bookingDateTime ? new Date(ride.bookingDateTime).toLocaleDateString() : null;
      formatted.time = ride.bookingDateTime ? new Date(ride.bookingDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;
      formatted.from = ride.pickupLocation || "N/A";
      formatted.to = ride.dropoffLocation || "N/A";
      formatted.customer = ride.customer?.fullName || ride.passengerName || "N/A";
      formatted.customerPhone = ride.customer?.phoneNumber || ride.passengerPhone || "N/A";
      // ✅ ADDED: Generate navigation link if not present
      if (!formatted.navigationLink && ride.dropoffLocation) {
        formatted.navigationLink = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ride.dropoffLocation)}`;
      }
      break;

    case "cityToCity":
      formatted.pickupTime = ride.departureDateTime; // ✅ ADDED
      formatted.date = ride.departureDateTime ? new Date(ride.departureDateTime).toLocaleDateString() : null;
      formatted.time = ride.departureDateTime ? new Date(ride.departureDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;
      formatted.from = ride.originCity || "N/A";
      formatted.to = ride.destinationCity || "N/A";
      formatted.customer = ride.customer?.fullName || "N/A";
      formatted.customerPhone = ride.customer?.phoneNumber || "N/A";
      formatted.passengers = ride.passengers || 1;
      // ✅ ADDED: Generate navigation link if not present
      if (!formatted.navigationLink && ride.destinationCity) {
        formatted.navigationLink = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ride.destinationCity)}`;
      }
      break;

    case "rentACar":
      formatted.pickupTime = ride.pickupDateTime; // ✅ ADDED
      formatted.date = ride.pickupDateTime ? new Date(ride.pickupDateTime).toLocaleDateString() : null;
      formatted.time = ride.pickupDateTime ? new Date(ride.pickupDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;
      formatted.from = ride.pickupLocation || "N/A";
      formatted.to = ride.returnLocation || "N/A";
      formatted.customer = ride.customer?.fullName || "N/A";
      formatted.customerPhone = ride.customer?.phoneNumber || "N/A";
      formatted.returnDate = ride.returnDateTime ? new Date(ride.returnDateTime).toLocaleDateString() : null;
      // ✅ IMPROVED: Format rental duration if available
      if (ride.rentalDuration) {
        formatted.duration = formatDuration(ride.rentalDuration);
      }
      // ✅ ADDED: Generate navigation link if not present
      if (!formatted.navigationLink && ride.pickupLocation) {
        formatted.navigationLink = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ride.pickupLocation)}`;
      }
      break;

    case "recreational":
      formatted.pickupTime = ride.startDateTime; // ✅ ADDED
      formatted.date = ride.startDateTime ? new Date(ride.startDateTime).toLocaleDateString() : null;
      formatted.time = ride.startDateTime ? new Date(ride.startDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;
      formatted.from = ride.startLocation || "N/A";
      formatted.to = ride.endLocation || "N/A";
      formatted.tripName = ride.tripName || "N/A";
      formatted.totalSeats = ride.totalSeats || 0;
      formatted.bookedSeats = ride.bookedSeats || 0;
      formatted.passengers = ride.registeredUsers?.length || 0;
      // For recreational trips, customer info is an array
      formatted.customer = `${ride.registeredUsers?.length || 0} passengers`;
      formatted.customerPhone = "Multiple";
      // ✅ IMPROVED: Format trip duration if available
      if (ride.tripDuration) {
        formatted.duration = formatDuration(ride.tripDuration);
      }
      // ✅ ADDED: Generate navigation link if not present
      if (!formatted.navigationLink && ride.startLocation) {
        formatted.navigationLink = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ride.startLocation)}`;
      }
      break;
  }

  return formatted;
}

// Export both functions
// module.exports = { formatRideData, formatDuration };