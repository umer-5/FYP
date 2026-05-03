import Issue from "../models/issue.js";
import { Admin } from "../models/admin.js";
import sendEmail from "../utils/sendEmail.js";
import sendSMS from "../utils/sendSMS.js";

/**
 * 📌 Create a new issue
 */
export const createIssue = async (req, res) => {
  try {
    const {
      issueType,
      serviceType,
      // rideId,
      serviceTypeRef,
      vehicleId,
      subject,
      incidentType,
      description,
    } = req.body;

    // const reporterType = req.user.role.toLowerCase();
    const reporterType = req.user.role;
    const reporterId = req.user._id;

    let { rideId } = req.body;

    // Validation: passengers cannot report vehicle issues
    if (reporterType === "passenger" && serviceType === "vehicle") {
      return res.status(403).json({ error: "Passengers cannot report vehicle issues." });
    }

    if (serviceType === "Vehicle" || serviceType === "vehicle") {
      rideId = null; // Ensure rideId is null for vehicle issues
    }

    const newIssue = new Issue({
      issueType,
      reporterType,
      reporterId,
      serviceType,
      rideId,
      serviceTypeRef,
      vehicleId,
      subject,
      incidentType,
      description,
    });

    await newIssue.save();

    // Notify admin
    const admin = await Admin.findOne();
    if (admin?.email) {
      await sendEmail(
        admin.email,
        `New ${issueType} Issue Created`,
        `A new ${issueType} issue has been created by ${reporterType}.\n\nDescription: ${description}`
      );
    }

    res.status(201).json({ success: true, data: newIssue });
  } catch (err) {
    console.error("Error creating issue:", err);
    res.status(500).json({ error: "Failed to create issue." });
  }
};

/**
 * 📌 Get issues for the logged-in user (driver/passenger)
 * Excludes vehicle issues for passengers
 */
export const getMyIssues = async (req, res) => {
  try {
    const query = { reporterId: req.user._id };
    if (req.user.role === "Customer") {
      query.serviceType = { $ne: "vehicle" }; // exclude vehicle issues for passengers
    }

    const issues = await Issue.find(query)
      .populate("vehicleId", "make model plateNumber")
      .populate("rideId");

    res.json({ success: true, data: issues });
  } catch (err) {
    console.error("Error fetching my issues:", err);
    res.status(500).json({ error: "Failed to fetch issues." });
  }
};

/**
 * 📌 Admin: Get all issues, with optional filtering
 * Can filter ride vs vehicle issues
 */
// export const getAllIssues = async (req, res) => {
//   try {
//     const filters = {};
//     if (req.query.status) filters.status = req.query.status;
//     if (req.query.serviceType) filters.serviceType = req.query.serviceType;

//     const issues = await Issue.find(filters)
//       .populate("reporterId", "name phone email")
//       .populate("vehicleId", "make model plateNumber")
//       .populate("rideId");

//     res.json({ success: true, data: issues });
//   } catch (err) {
//     console.error("Error fetching issues:", err);
//     res.status(500).json({ error: "Failed to fetch issues." });
//   }
// };
// controllers/issueController.js - Enhanced version
export const getAllIssues = async (req, res) => {
  try {
    const filters = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.query.serviceType) filters.serviceType = req.query.serviceType;
    if (req.query.reporterType) filters.reporterType = req.query.reporterType;

    const issues = await Issue.find(filters)
      .populate({
        path: "reporterId",
        select: "fullName name phone email"
      })
      .populate({
        path: "vehicleId",
        select: "make model year licensePlate"
      })
      .populate({
        path: "rideId"
      })
      .sort({ createdAt: -1 });

    res.json({ success: true, data: issues });
  } catch (err) {
    console.error("Error fetching issues:", err);
    res.status(500).json({ error: "Failed to fetch issues." });
  }
};

/**
 * 📌 Admin: Update an issue
 */
export const updateIssue = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const issue = await Issue.findById(id);
    if (!issue) return res.status(404).json({ error: "Issue not found." });

    Object.assign(issue, updates);
    await issue.save();

    // Notify reporter via SMS if adminResponse updated
    if (updates.adminResponse && issue.reporterId?.phone) {
      await sendSMS(
        issue.reporterId.phone,
        `Your issue has been updated by admin. Response: ${updates.adminResponse}`
      );
    }

    res.json({ success: true, data: issue });
  } catch (err) {
    console.error("Error updating issue:", err);
    res.status(500).json({ error: "Failed to update issue." });
  }
};

/**
 * 📌 Admin: Delete an issue
 */
export const deleteIssue = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Issue.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ error: "Issue not found." });

    res.json({ success: true, message: "Issue deleted successfully." });
  } catch (err) {
    console.error("Error deleting issue:", err);
    res.status(500).json({ error: "Failed to delete issue." });
  }
};

/**
 * 📌 Admin: Resolve an issue
 */
export const resolveIssue = async (req, res) => {
  try {
    const { id } = req.params;

    const issue = await Issue.findById(id);
    if (!issue) return res.status(404).json({ error: "Issue not found." });

    issue.status = "resolved";
    await issue.save();

    // Notify reporter via SMS
    if (issue.reporterId?.phone) {
      await sendSMS(issue.reporterId.phone, `Your issue has been resolved by admin.`);
    }

    res.json({ success: true, data: issue });
  } catch (err) {
    console.error("Error resolving issue:", err);
    res.status(500).json({ error: "Failed to resolve issue." });
  }
};
