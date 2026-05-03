import express from "express";
import {
  createReassignmentRequest,
  listReassignmentRequests,
  updateReassignmentRequest,
} from "../controllers/reassignmentRequestController.js";
import authenticate from "../middlewares/authenticate.js";
import authorizeAdmin from "../middlewares/authorizeAdmin.js";
import authorizeDriver from "../middlewares/authorizeDriver.js";

const router = express.Router();

// ── Driver routes ───────────────────────────────────────────────────────────
router.post("/", authenticate, authorizeDriver, createReassignmentRequest);

// ── Admin routes ─────────────────────────────────────────────────────────────
router.get("/admin", authenticate, authorizeAdmin, listReassignmentRequests);
router.put("/admin/:requestId", authenticate, authorizeAdmin, updateReassignmentRequest);

export default router;