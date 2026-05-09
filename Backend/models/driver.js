import { Schema, model } from "mongoose";

const bankAccountSchema = new Schema({
  accountHolderName: { 
    type: String, 
    required: false 
  },
  bankName: { 
    type: String, 
    required: false 
  },
  accountNumber: { 
    type: String, 
    required: false 
  },
  iban: { 
    type: String, 
    required: false 
  },
  swiftCode: { 
    type: String, 
    required: false 
  },
});

const documentSchema = new Schema({
  type: {
    type: String,
    // enum: ['license', 'insurance', 'registration', 'id_card', 'other'],
    enum: ['license', 'insurance', 'registration', 'other', 'id_card'],
    required: true,
  },
  url: {
    type: String,
    required: true,
  },
  expiryDate: {
    type: Date,
    required: true,
  },
  isApproved: {
    type: Boolean,
    default: false,
  },
  rejectionReason: {
    type: String,
  },
});

const driverSchema = new Schema({
  fullName: {
    type: String,
    required: true,
  },
  phoneNumber: {
    type: String,
    unique: true,
    required: true,
  },
  email: {
    type: String,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
  },
  resetToken: {
    type: String,
  },
  resetTokenExpiry: {
    type: Date,
  },
  isPhoneVerified: {
    type: Boolean,
    default: false,
  },
  phoneVerificationOTP: {
  type: String
},
otpExpiry: {
  type: Date
},
  isActive: {
    type: Boolean,
    default: true,
  },
  isApproved: {
    type: Boolean,
    default: false,
  },
  rejectionReason: {
    type: String,
  },
  isSuspended: {
    type: Boolean,
    default: false,
  },
  suspensionReason: {
    type: String,
  },
  picture: {
    url: { type: String },
    public_id: { type: String },
    isApproved: { type: Boolean },
    rejectionReason: { type: String },
  },
  twoFactorEnabled: {
    type: Boolean,
    default: false,
  },
  complianceStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'suspended'],
    default: 'pending',
  },
  vehicle: {
    type: Schema.Types.ObjectId,
    ref: 'Vehicle',
  },
  vehicleAssignedAt: {
    type: Date,
  },

  licenseNumber: {
    type: String,
  },
  licenseExpiry: {
    type: Date,
  },

  documents: {
    type: [documentSchema],
    default: [],
  },

  bankAccount: {
    type: bankAccountSchema,
    default: null,
  },
  // stripeCustomerId: {
  //   type: String,
  // },
  // stripeAccountId: {
  //   type: String,
  // },

  role: {
    type: String,
    default: "Driver",
  },
}, { timestamps: true });

export default model("Driver", driverSchema);