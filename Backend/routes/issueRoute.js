import express from "express";
import authenticate from "../middlewares/authenticate.js";
import authorizeAdmin from "../middlewares/authorizeAdmin.js";
import { 
  createIssue,
  getMyIssues,
  getAllIssues,
  updateIssue,
  deleteIssue,
  resolveIssue
} from "../controllers/issueController.js";

const router = express.Router();

// Driver/Passenger creates an issue
router.post("/", authenticate, createIssue);

// Driver/Passenger views their own issues (passenger cannot see vehicle issues)
router.get("/my", authenticate, getMyIssues);

// Admin routes
router.get("/", authenticate, authorizeAdmin, getAllIssues);
router.put("/:id", authenticate, authorizeAdmin, updateIssue);
router.delete("/:id", authenticate, authorizeAdmin, deleteIssue);
router.put("/resolve/:id", authenticate, authorizeAdmin, resolveIssue);

export default router;
