import { Schema, model } from 'mongoose';

const customerSchema = new Schema({
    fullName: {
        type: String,
        required: true,
        trim: true
    },

    phoneNumber: {
        type: String,
        required: true,
        unique: true
    },

    isPhoneVerified: {
        type: Boolean,
        default: false
    },

    phoneVerificationOTP: {
        type: String
    },

    otpExpiry: {
        type: Date
    },

    password: {
        type: String,
        // required: true
    },

    role: {
        type: String,
        enum: ['Customer', 'Driver', 'Admin'],
        default: 'Customer'
    },
  
    twoFactorEnabled: {
        type: Boolean,
        default: false
    },
    
    twoFactorSecret: {
        type: String
    },

    twoFactorExpires: { 
        type: Date 
    },

    resetToken: { 
        type: String 
    },
    
    resetTokenExpiry: { 
        type: Date 
    },

    picture: {
        type: String,
    },

    savedLocations: [{
        name: { 
            type: String 
        },
        address: { 
            type: String 
        },
        latitude: { 
            type: Number 
        },
        longitude: { 
            type: Number 
        }
    }],

    bookingTemplates: [{
        label: { type: String, required: true, trim: true },
        serviceType: {
            type: String,
            enum: ['airport', 'city-to-city', 'rent-a-car', 'recreational-trip'],
            required: true
        },
        pickupLocation: { type: String, trim: true },
        dropoffLocation: { type: String, trim: true },
        vehicleType: { type: String, trim: true },
        /** Optional template snapshot (airport) */
        passengerName: { type: String, trim: true },
        passengerPhone: { type: String, trim: true },
        /** Optional template snapshot (city-to-city) */
        passengers: { type: Number, min: 0 },
        paymentMethod: { type: String, enum: ['Cash', 'Card', 'Online'], default: 'Online' },
        note: { type: String, default: '' },
        /** Arbitrary snapshot fields per service (dates, coords, trip ids, etc.) */
        extraFields: { type: Schema.Types.Mixed, default: undefined },
        createdAt: { type: Date, default: Date.now }
    }],

    rideHistory: [{
        type: Schema.Types.ObjectId,
        ref: 'Ride'
    }],

    createdAt: {
        type: Date,
        default: Date.now
    }
});

export default model('Customer', customerSchema);