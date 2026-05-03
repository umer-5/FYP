import express from "express";
import authenticate from "../middlewares/authenticate.js";
import authorizeAdmin from "../middlewares/authorizeAdmin.js";
import {
  getRideFareConfig,
  setRideFareConfig,
  getRentFareConfig,
  setRentFareConfig,
} from "../controllers/fareController.js";

const router = express.Router();

/* ---------- Ride Fare ---------- */
// router.get("/", authenticate, getRideFareConfig);
router.get("/", getRideFareConfig);
router.put("/", authenticate, authorizeAdmin, setRideFareConfig);

/* ---------- Rent A Car Fare ---------- */
router.get("/rent", authenticate, getRentFareConfig);
router.put("/rent", authenticate, authorizeAdmin, setRentFareConfig);

export default router;
