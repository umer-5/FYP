import React from 'react';
import { useParams } from 'react-router-dom';
import CustomerTracking from '@/components/TrackCustomerBooking';
import { Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { appCenteredScreen } from '@/lib/app-shell';

export default function TrackBooking() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();

  if (!bookingId) {
    return (
      <div className={`${appCenteredScreen} px-4`}>
        <div className="w-full max-w-md rounded-2xl border border-gray-200/80 border-t-4 border-t-red-500 bg-white p-8 text-center shadow-xl">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Invalid Tracking Link</h2>
          <p className="text-gray-600 mb-6">Please check your tracking link and try again.</p>
          <Button 
            onClick={() => navigate('/')}
            className="w-full bg-[#f97015] hover:bg-[#e8640f]"
          >
            Go to Home
          </Button>
        </div>
      </div>
    );
  }

  return <CustomerTracking bookingId={bookingId} />;
}