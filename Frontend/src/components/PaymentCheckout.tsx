// import React, { useState, useEffect } from 'react';
// import {
//   CardElement,
//   useStripe,
//   useElements,
// } from '@stripe/react-stripe-js';
// import { Button } from '@/components/ui/button';
// import { Input } from '@/components/ui/input';
// import { Label } from '@/components/ui/label';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Loader2 } from 'lucide-react';
// import { useToast } from '@/hooks/use-toast';

// interface PaymentCheckoutProps {
//   bookingId: string;
//   fare: number;
//   passengerName: string;
//   onPaymentSuccess?: (paymentIntentId: string) => void;
//   onPaymentError?: (error: string) => void;
// }

// const cardElementOptions = {
//   style: {
//     base: {
//       fontSize: '16px',
//       color: '#424770',
//       '::placeholder': {
//         color: '#aab7c4',
//       },
//     },
//     invalid: {
//       color: '#9e2146',
//     },
//   },
// };

// export const PaymentCheckout: React.FC<PaymentCheckoutProps> = ({
//   bookingId,
//   fare,
//   passengerName,
//   onPaymentSuccess,
//   onPaymentError,
// }) => {
//   const stripe = useStripe();
//   const elements = useElements();
//   const { toast } = useToast();

//   const [loading, setLoading] = useState(false);
//   const [clientSecret, setClientSecret] = useState<string | null>(null);
//   const [email, setEmail] = useState('');
//   const [cardError, setCardError] = useState<string | null>(null);

//   // Fetch payment intent on component mount
//   useEffect(() => {
//     const initializePayment = async () => {
//       try {
//         // This would call your backend to create a payment intent
//         const response = await fetch(
//           `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/payments/${bookingId}`,
//           {
//             method: 'POST',
//             headers: {
//               'Content-Type': 'application/json',
//             },
//             body: JSON.stringify({
//               fare,
//               paymentStatus: 'unpaid',
//             }),
//           }
//         );

//         if (!response.ok) {
//           throw new Error('Failed to initialize payment');
//         }

//         const data = await response.json();
//         setClientSecret(data.clientSecret);
//       } catch (error) {
//         const errorMsg = error instanceof Error ? error.message : 'Failed to initialize payment';
//         toast({
//           title: 'Payment Initialization Failed',
//           description: errorMsg,
//           variant: 'destructive',
//         });
//         onPaymentError?.(errorMsg);
//       }
//     };

//     initializePayment();
//   }, [bookingId, fare, onPaymentError, toast]);

//   const handleCardChange = (event: any) => {
//     setCardError(event.error ? event.error.message : null);
//   };

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();

//     if (!stripe || !elements || !clientSecret) {
//       toast({
//         title: 'Error',
//         description: 'Payment system not ready',
//         variant: 'destructive',
//       });
//       return;
//     }

//     if (!email) {
//       toast({
//         title: 'Validation Error',
//         description: 'Please enter your email address',
//         variant: 'destructive',
//       });
//       return;
//     }

//     setLoading(true);

//     try {
//       const cardElement = elements.getElement(CardElement);

//       if (!cardElement) {
//         throw new Error('Card element not found');
//       }

//       // Confirm payment with card
//       const { paymentIntent, error } = await stripe.confirmCardPayment(clientSecret, {
//         payment_method: {
//           card: cardElement,
//           billing_details: {
//             name: passengerName,
//             email: email,
//           },
//         },
//       });

//       if (error) {
//         setCardError(error.message || 'Payment failed');
//         toast({
//           title: 'Payment Failed',
//           description: error.message || 'An error occurred during payment',
//           variant: 'destructive',
//         });
//         onPaymentError?.(error.message || 'Payment failed');
//       } else if (paymentIntent && paymentIntent.status === 'succeeded') {
//         toast({
//           title: 'Payment Successful',
//           description: `Payment of $${(fare / 100).toFixed(2)} completed successfully`,
//         });
//         onPaymentSuccess?.(paymentIntent.id);
//       } else if (paymentIntent && paymentIntent.status === 'requires_action') {
//         // Handle 3D Secure or other authentication
//         toast({
//           title: 'Additional Authentication Required',
//           description: 'Please complete the authentication in the popup window',
//         });
//       }
//     } catch (err) {
//       const errorMsg = err instanceof Error ? err.message : 'Payment processing failed';
//       setCardError(errorMsg);
//       toast({
//         title: 'Error',
//         description: errorMsg,
//         variant: 'destructive',
//       });
//       onPaymentError?.(errorMsg);
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <Card className="w-full max-w-md mx-auto">
//       <CardHeader>
//         <CardTitle>Payment Details</CardTitle>
//       </CardHeader>
//       <CardContent>
//         <form onSubmit={handleSubmit} className="space-y-6">
//           {/* Payment Amount Summary */}
//           <div className="bg-gray-50 p-4 rounded-lg">
//             <div className="flex justify-between mb-2">
//               <span className="text-gray-600">Passenger Name:</span>
//               <span className="font-medium">{passengerName}</span>
//             </div>
//             <div className="flex justify-between mb-2">
//               <span className="text-gray-600">Booking ID:</span>
//               <span className="font-mono text-sm">{bookingId.slice(-6)}</span>
//             </div>
//             <div className="border-t pt-2 flex justify-between">
//               <span className="font-semibold">Total Amount:</span>
//               <span className="font-bold text-lg text-green-600">
//                 ${(fare / 100).toFixed(2)}
//               </span>
//             </div>
//           </div>

//           {/* Email Input */}
//           <div className="space-y-2">
//             <Label htmlFor="email">Email Address</Label>
//             <Input
//               id="email"
//               type="email"
//               placeholder="your.email@example.com"
//               value={email}
//               onChange={(e) => setEmail(e.target.value)}
//               required
//               disabled={loading}
//             />
//           </div>

//           {/* Card Element */}
//           <div className="space-y-2">
//             <Label>Card Information</Label>
//             <div className="border border-gray-300 rounded-md p-3 bg-white">
//               <CardElement
//                 options={cardElementOptions}
//                 onChange={handleCardChange}
//               />
//             </div>
//             {cardError && (
//               <p className="text-red-500 text-sm">{cardError}</p>
//             )}
//           </div>

//           {/* Submit Button */}
//           <Button
//             type="submit"
//             disabled={loading || !stripe || !clientSecret}
//             className="w-full"
//           >
//             {loading ? (
//               <>
//                 <Loader2 className="mr-2 h-4 w-4 animate-spin" />
//                 Processing Payment...
//               </>
//             ) : (
//               `Pay $${(fare / 100).toFixed(2)}`
//             )}
//           </Button>

//           {/* Security Notice */}
//           <p className="text-xs text-gray-500 text-center">
//             🔒 Your payment is secure and encrypted by Stripe
//           </p>
//         </form>
//       </CardContent>
//     </Card>
//   );
// };

import React, { useState, useEffect } from 'react';
import {
  CardElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SkyMoveLogoMark } from '@/components/SkyMoveLogoLoader';
import { useToast } from '@/hooks/use-toast';

interface PaymentCheckoutProps {
  bookingId: string;
  fare: number;
  passengerName: string;
  onPaymentSuccess?: (paymentIntentId: string) => void;
  onPaymentError?: (error: string) => void;
}

const cardElementOptions = {
  style: {
    base: {
      fontSize: '16px',
      color: '#424770',
      '::placeholder': {
        color: '#aab7c4',
      },
    },
    invalid: {
      color: '#9e2146',
    },
  },
};

export const PaymentCheckout: React.FC<PaymentCheckoutProps> = ({
  bookingId,
  fare,
  passengerName,
  onPaymentSuccess,
  onPaymentError,
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [cardError, setCardError] = useState<string | null>(null);

  // Fetch payment intent on component mount
  useEffect(() => {
    const initializePayment = async () => {
      try {
        console.log("🔄 Initializing regular booking payment");
        console.log("   Booking ID:", bookingId);
        console.log("   Fare:", fare);

        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
        
        const response = await fetch(
          `${API_URL}/api/payments/${bookingId}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              fare,
              paymentStatus: 'unpaid',
            }),
          }
        );

        if (!response.ok) {
          throw new Error('Failed to initialize payment');
        }

        const data = await response.json();
        
        console.log("✅ Payment initialized successfully");
        console.log("   Client Secret:", data.clientSecret?.substring(0, 20) + "...");
        
        setClientSecret(data.clientSecret);
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Failed to initialize payment';
        console.error("❌ Payment initialization failed:", errorMsg);
        toast({
          title: 'Payment Initialization Failed',
          description: errorMsg,
          variant: 'destructive',
        });
        onPaymentError?.(errorMsg);
      }
    };

    initializePayment();
  }, [bookingId, fare, onPaymentError, toast]);

  const handleCardChange = (event: any) => {
    setCardError(event.error ? event.error.message : null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements || !clientSecret) {
      toast({
        title: 'Error',
        description: 'Payment system not ready',
        variant: 'destructive',
      });
      return;
    }

    if (!email) {
      toast({
        title: 'Validation Error',
        description: 'Please enter your email address',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      const cardElement = elements.getElement(CardElement);

      if (!cardElement) {
        throw new Error('Card element not found');
      }

      console.log("💳 Confirming regular booking payment...");
      console.log("   Using client secret:", clientSecret.substring(0, 20) + "...");

      // Confirm payment with card
      const { paymentIntent, error } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
          billing_details: {
            name: passengerName,
            email: email,
          },
        },
      });

      if (error) {
        console.error("❌ Payment failed:", error.message);
        setCardError(error.message || 'Payment failed');
        toast({
          title: 'Payment Failed',
          description: error.message || 'An error occurred during payment',
          variant: 'destructive',
        });
        onPaymentError?.(error.message || 'Payment failed');
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        console.log("✅ Payment succeeded!");
        console.log("   Payment Intent ID:", paymentIntent.id);
        toast({
          title: 'Payment Successful',
          description: `Payment of $${(fare / 100).toFixed(2)} completed successfully`,
        });
        onPaymentSuccess?.(paymentIntent.id);
      } else if (paymentIntent && paymentIntent.status === 'requires_action') {
        toast({
          title: 'Additional Authentication Required',
          description: 'Please complete the authentication in the popup window',
        });
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Payment processing failed';
      console.error("❌ Payment error:", errorMsg);
      setCardError(errorMsg);
      toast({
        title: 'Error',
        description: errorMsg,
        variant: 'destructive',
      });
      onPaymentError?.(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Payment Details</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Payment Amount Summary */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex justify-between mb-2">
              <span className="text-gray-600">Passenger Name:</span>
              <span className="font-medium">{passengerName}</span>
            </div>
            <div className="flex justify-between mb-2">
              <span className="text-gray-600">Booking ID:</span>
              <span className="font-mono text-sm">{bookingId.slice(-6)}</span>
            </div>
            <div className="border-t pt-2 flex justify-between">
              <span className="font-semibold">Total Amount:</span>
              <span className="font-bold text-lg text-green-600">
                ${(fare / 100).toFixed(2)}
              </span>
            </div>
          </div>

          {/* Email Input */}
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="your.email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          {/* Card Element */}
          <div className="space-y-2">
            <Label>Card Information</Label>
            <div className="border border-gray-300 rounded-md p-3 bg-white">
              <CardElement
                options={cardElementOptions}
                onChange={handleCardChange}
              />
            </div>
            {cardError && (
              <p className="text-red-500 text-sm">{cardError}</p>
            )}
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={loading || !stripe || !clientSecret}
            className="w-full"
          >
            {loading ? (
              <>
                <SkyMoveLogoMark variant="micro" className="mr-2" />
                Processing Payment...
              </>
            ) : (
              `Pay $${(fare / 100).toFixed(2)}`
            )}
          </Button>

          {/* Security Notice */}
          <p className="text-xs text-gray-500 text-center">
            🔒 Your payment is secure and encrypted by Stripe
          </p>
        </form>
      </CardContent>
    </Card>
  );
};