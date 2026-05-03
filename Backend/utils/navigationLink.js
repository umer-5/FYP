/**
 * Build Google Maps navigation link for driver
 * @param {Object} params
 * @param {string} params.origin - Starting point
 * @param {string} params.destination - Ending point
 * @param {string[]} [params.via] - Optional intermediate waypoints
 * @returns {string} Google Maps navigation URL
 */
export function buildDriverNavigationLink({ origin, destination, via = [] }) {
  const start = encodeURIComponent(origin);
  const end = encodeURIComponent(destination);
  const waypoints = via.length ? `&waypoints=${encodeURIComponent(via.join('|'))}` : '';
  return `https://www.google.com/maps/dir/?api=1&origin=${start}&destination=${end}${waypoints}&travelmode=driving`;
}

export function buildCustomerTrackingLink({ frontendBaseUrl, bookingId }) {
  if (!frontendBaseUrl) return `/track/booking/${bookingId}`;
  return `${frontendBaseUrl.replace(/\/$/, '')}/customer-booking/${bookingId}`;
}

/**
 * Build payment link for customer
 * Data is fetched from database via getBookingDetails API
 * @param {Object} params
 * @param {string} [params.frontendBaseUrl] - Frontend base URL
 * @param {string} params.bookingId - Booking ID (only required parameter)
 * @returns {string} Payment page URL
 */
export function buildPaymentLink({ frontendBaseUrl, bookingId }) {
  if (!frontendBaseUrl) return `/payment?bookingId=${bookingId}`;
  
  const baseUrl = frontendBaseUrl.replace(/\/$/, '');
  return `${baseUrl}/payment?bookingId=${bookingId}`;
}
