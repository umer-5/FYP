import axios from 'axios';

// const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const API_BASE_URL = 'http://localhost:5000/api'

export interface BookingDetails {
  bookingId: string;
  passengerName: string;
  passengerPhone: string;
  fare: number;
  pickupLocation: string;
  dropoffLocation: string;
  bookingDateTime: string;
  vehicleType: string;
  status: string;
  paymentStatus: string;
  tripType: string;
  via: string[];
}

export interface PaymentIntentResponse {
  clientSecret: string;
  message: string;
  fare: number;
}

export interface PaymentConfirmation {
  bookingId: string;
  paymentStatus: string;
  paidAt: string;
}

/**
 * Get booking details from database for payment page
 */
export const getBookingDetails = async (bookingId: string): Promise<BookingDetails> => {
  try {
    const response = await axios.get<BookingDetails>(
      `${API_BASE_URL}/payments/booking/${bookingId}`
    );
    return response.data;
  } catch (error) {
    console.error('Failed to fetch booking details:', error);
    throw new Error(
      axios.isAxiosError(error)
        ? error.response?.data?.message || 'Failed to fetch booking details'
        : 'An error occurred while fetching booking details'
    );
  }
};

/**
 * Create a Stripe Payment Intent for a booking
 */
export const createPaymentIntent = async (
  bookingId: string,
  fare: number,
  paymentStatus: string = 'unpaid'
): Promise<PaymentIntentResponse> => {
  try {
    const response = await axios.post<PaymentIntentResponse>(
      `${API_BASE_URL}/payments/${bookingId}`,
      { fare, paymentStatus }
    );
    return response.data;
  } catch (error) {
    console.error('Failed to create payment intent:', error);
    throw new Error(
      axios.isAxiosError(error)
        ? error.response?.data?.message || 'Failed to create payment'
        : 'An error occurred while creating payment'
    );
  }
};

/**
 * Confirm payment with Stripe
 */
export const confirmPayment = async (paymentMethodId: string, clientSecret: string) => {
  try {
    // This will be handled by Stripe Elements/Checkout
    // Frontend confirms the payment using Stripe.js
    return { success: true, clientSecret };
  } catch (error) {
    console.error('Payment confirmation failed:', error);
    throw error;
  }
};

/**
 * Get payment status for a booking
 */
export const getPaymentStatus = async (bookingId: string) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/payments/status/${bookingId}`);
    return response.data;
  } catch (error) {
    console.error('Failed to fetch payment status:', error);
    throw error;
  }
};
