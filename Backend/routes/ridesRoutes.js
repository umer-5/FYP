import express from "express";
import authenticate from "../middlewares/authenticate.js";
import {
  getAllUserRides,
  updateRide,
  cancelRide,
  confirmRide,
  getMyRides
} from "../controllers/ridesController.js";

const router = express.Router();

router.get("/", authenticate, getAllUserRides);
router.put("/:rideId", authenticate, updateRide);
router.delete("/:rideId", authenticate, cancelRide);
router.post("/:rideId/confirm", authenticate, confirmRide);


router.get("/my", authenticate, getMyRides);

export default router;