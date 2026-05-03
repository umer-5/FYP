import jwt from "jsonwebtoken";
import Customer from "../models/customer.js";
import Driver from "../models/driver.js";
import { Admin } from "../models/admin.js";

/**
 * 🔒 Universal Authentication Middleware
 * Verifies JWT and attaches user (Driver, Customer, or Admin) to req.user
 */
const authenticate = async (req, res, next) => {
  try {
    const token = req.header("Authorization")?.replace("Bearer ", "");
    if (!token) {
      return res.status(401).json({ error: "Access denied. Token missing." });
    }

    // Decode and verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { id, role } = decoded;

    if (!["Driver", "Customer", "Admin"].includes(role)) {
      return res.status(400).json({ error: "Invalid role in token." });
    }

    let user = null;

    // 🎯 Role-based user lookup
    if (role === "Driver") {
      user = await Driver.findById(id);
    } else if (role === "Customer") {
      user = await Customer.findById(id);
    } else if (role === "Admin") {
      user = await Admin.findById(id);
      // ✅ Fallback: if Admin not found, reinitialize default admin
      if (!user) {
        user = await Admin.create({});
      }
    }

    if (!user) {
      return res.status(401).json({ error: "Invalid or deleted user." });
    }

    req.user = user;
    req.user.role = role;

    next();
  } catch (err) {
    console.error("🔒 Authentication error:", err.message);
    return res.status(401).json({ error: "Invalid or expired token." });
  }
};

export default authenticate;
