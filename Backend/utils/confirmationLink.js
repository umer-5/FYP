import { createHash } from "node:crypto";

export const buildConfirmationLink = (bookingId, serviceType, frontendBaseUrl) => {
  const token = generateConfirmationToken(bookingId);
  return `${frontendBaseUrl}/confirm-booking/${bookingId}/${token}?serviceType=${serviceType}`;
};

export const generateConfirmationToken = (bookingId) => {
  return createHash('sha256')
    .update(`${bookingId}${process.env.BOOKING_CONFIRMATION_SECRET || 'your-secret-key'}`)
    .digest('hex')
    .substring(0, 16);
};
