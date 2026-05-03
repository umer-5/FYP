import mongoose from "mongoose";
import bcrypt from "bcryptjs";

/**
 * 🧩 Admin Schema
 * Since signup is disabled, only one record will exist.
 * The account is initialized (if not found) on server startup.
 */
const adminSchema = new mongoose.Schema({
  name: {
    type: String,
    default: "System Admin",
  },
  email: {
    type: String,
    required: true,
    unique: true,
    default: "admin@skymove.com",
  },
  phone: {
    type: String,
    required: true,
    unique: true,
    default: "+923001234567",
  },
  password: {
    type: String,
    required: true,
    default: bcrypt.hashSync("Admin@123", 10),
  },
  role: {
    type: String,
    enum: ["Admin"],
    default: "Admin",
  },

  // 🛠 Profile & Settings
  notificationPreference: {
    type: String,
    enum: ["email", "phone"],
    default: "email",
  },

  // 📨 Contact Update Handling
  contactUpdateRequested: {
    type: Boolean,
    default: false,
  },
  pendingContact: {
    newEmail: { type: String, default: null },
    newPhone: { type: String, default: null },
  },

  stripeAccountId: {
    type: String,
    default: null,
  },
  stripeAccountEmail: {
    type: String,
    default: null,
  },
  stripeAccountLinked: {
    type: Boolean,
    default: false,
  },
  
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

/**
 * 🔐 Helper methods for password validation and hashing
 */
adminSchema.methods.comparePassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

adminSchema.methods.hashPassword = async function (newPassword) {
  this.password = await bcrypt.hash(newPassword, 10);
  return this.password;
};

export const Admin = mongoose.model("Admin", adminSchema);

/**
 * 🔢 Admin OTP Schema
 * For login verification, password resets, and contact updates
 */
const adminOTPSchema = new mongoose.Schema({
  identifier: {
    type: String, // email or phone
    required: true,
    index: true,
  },
  otp: {
    type: String,
    required: true,
  },
  purpose: {
    type: String,
    enum: ["passwordReset", "contactUpdate", "login", "general"],
    default: "general",
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 300, // 5 minutes expiry
  },
});

adminOTPSchema.statics.verifyOTP = async function (identifier, otp) {
  const record = await this.findOne({ identifier, otp });
  return !!record;
};

export const AdminOTP = mongoose.model("AdminOTP", adminOTPSchema);
