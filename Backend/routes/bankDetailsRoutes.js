import express from "express";
import {
  updateDriverBankAccount,
  getDriverBankAccount,
  adminGetDriverBankAccount,
  adminClearDriverBankAccount,
} from "../controllers/bankDetailsController.js";
import authenticate from "../middlewares/authenticate.js";
import authorizeDriver from "../middlewares/authorizeDriver.js";
import authorizeAdmin from "../middlewares/authorizeAdmin.js";

const router = express.Router();

// 🚗 Driver routes
router.put("/driver/update", authenticate, authorizeDriver, updateDriverBankAccount);
router.get("/driver", authenticate, authorizeDriver, getDriverBankAccount);

// 👨‍💼 Admin routes
router.get("/admin/:driverId", authenticate, authorizeAdmin, adminGetDriverBankAccount);
router.delete("/admin/:driverId", authenticate, authorizeAdmin, adminClearDriverBankAccount);

export default router;
