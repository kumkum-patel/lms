import express from "express";
import {
  createEnquiry,
  getEnquiries,
  getEnquiryStats,
  getAdmissionAnalytics,
  getStaleEnquiries,
  getEnquiryById,
  updateEnquiry,
  updateEnquiryStatus,
  deleteEnquiry,
} from "../controllers/enquiryController.js";
import {
  logCommunication,
  getCommunications,
  getActivityLog,
} from "../controllers/admissionController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

// ── PUBLIC — landing page "Enroll Now" form ───────────────────
router.post("/", createEnquiry);

// ── ADMISSION_OFFICER / ADMIN only — management ───────────────
// NOTE: /stats, /analytics, /stale, /activity-log must be declared
// before /:id so Express doesn't treat these literal segments as
// an :id param.
router.get("/stats", protect, authorizeRoles("admission_officer", "admin"), getEnquiryStats);
router.get("/analytics", protect, authorizeRoles("admission_officer", "admin"), getAdmissionAnalytics);
router.get("/stale", protect, authorizeRoles("admission_officer", "admin"), getStaleEnquiries);
router.get("/activity-log", protect, authorizeRoles("admission_officer", "admin"), getActivityLog);
router.get("/", protect, authorizeRoles("admission_officer", "admin"), getEnquiries);
router.get("/:id", protect, authorizeRoles("admission_officer", "admin"), getEnquiryById);
router.put("/:id", protect, authorizeRoles("admission_officer", "admin"), updateEnquiry);
router.patch("/:id/status", protect, authorizeRoles("admission_officer", "admin"), updateEnquiryStatus);
router.delete("/:id", protect, authorizeRoles("admission_officer", "admin"), deleteEnquiry);

// ── Communication history (Phase 4) ───────────────────────────
router.post("/:id/communications", protect, authorizeRoles("admission_officer", "admin"), logCommunication);
router.get("/:id/communications", protect, authorizeRoles("admission_officer", "admin"), getCommunications);

export default router;

