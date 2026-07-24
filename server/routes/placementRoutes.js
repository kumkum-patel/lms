import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import { requireAtssAccess } from "../middleware/atssAccessMiddleware.js";
import {
  companyLogoUpload,
  placementSheetUpload,
  interviewResourceUpload,
  roadmapPdfUpload,
  companyNoticeUpload,
  resumePhotoUpload,
  trainingSessionUpload,
} from "../middleware/placementUpload.js";

import {
  getHiringPartners,
  getHiringPartnerById,
  createHiringPartner,
  updateHiringPartner,
  toggleHiringPartnerVisibility,
  reorderHiringPartners,
  deleteHiringPartner,
} from "../controllers/hiringPartnerController.js";

import {
  getPlacedStudents,
  getPlacedStudentById,
  createPlacedStudent,
  updatePlacedStudent,
  deletePlacedStudent,
} from "../controllers/placedStudentController.js";

import {
  getJobDrives,
  getJobDriveById,
  createJobDrive,
  updateJobDrive,
  deleteJobDrive,
  registerForJobDrive,
  getDriveRegistrations,
  getDriveSummary,
  updateRegistrationStatus,
  getMyRegistrations,
} from "../controllers/jobDriveController.js";

import {
  getDashboardSummary,
  getDepartmentWisePlacements,
  getCompanyWisePlacements,
  getPackageDistribution,
} from "../controllers/placementDashboardController.js";

import {
  getPlacementStatistics,
  uploadPlacementStatistics,
  deletePlacementStatisticsYear,
  downloadStatisticsTemplate,
} from "../controllers/placementStatisticsController.js";

import {
  getPlacementGrowth,
  uploadPlacementGrowth,
  deletePlacementGrowth,
  downloadPlacementGrowthFile,
} from "../controllers/placementGrowthController.js";

import {
  getPlacementNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllRead,
} from "../controllers/placementNotificationController.js";

import {
  getAtssRoster,
  toggleAtssStatus,
  bulkSetAtssStatus,
  getMyAtssStatus,
} from "../controllers/atssPortalController.js";

import {
  getInterviewResources,
  createInterviewResource,
  deleteInterviewResource,
} from "../controllers/interviewResourceController.js";

import { getRoadmaps, createRoadmap, deleteRoadmap, trackRoadmap } from "../controllers/careerRoadmapController.js";

import {
  getExternalDrives,
  createExternalDrive,
  updateExternalDrive,
  deleteExternalDrive,
} from "../controllers/externalJobDriveController.js";

import {
  getCompanyNotices,
  createCompanyNotice,
  deleteCompanyNotice,
} from "../controllers/companyNoticeController.js";

import { getMyResume, updateMyResume, downloadMyResume } from "../controllers/resumeController.js";

import {
  getTrainingSessions,
  createTrainingSession,
  updateTrainingSession,
  deleteTrainingSession,
  registerForTrainingSession,
} from "../controllers/trainingSessionController.js";

import {
  getQuizzes,
  getQuizForAttempt,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  submitQuizAttempt,
  getMyQuizResults,
} from "../controllers/placementQuizController.js";

const router = express.Router();

// TPO powers extend to admin/super_admin as well, per existing convention
// of admin having oversight of all modules.
const TPO_STAFF = ["tpo", "admin", "super_admin"];

// Combined uploader for Placed Student create/update — a single request can
// carry both the student photo and (optional) offer letter, each routed to
// its own folder based on field name.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const placedStudentDir = path.join(__dirname, "../uploads");
["placement-student-photos", "placement-offer-letters"].forEach((folder) => {
  const dir = path.join(placedStudentDir, folder);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});
const placedStudentStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = file.fieldname === "photo" ? "placement-student-photos" : "placement-offer-letters";
    cb(null, path.join(placedStudentDir, folder));
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, "_");
    cb(null, `${Date.now()}-${safeName}`);
  },
});
const placedStudentFieldsUpload = multer({ storage: placedStudentStorage }).fields([
  { name: "photo", maxCount: 1 },
  { name: "offerLetter", maxCount: 1 },
]);

// ─────────────────────────────────────────────────────────────
// DASHBOARD
// ─────────────────────────────────────────────────────────────
router.get("/dashboard/summary", protect, authorizeRoles(...TPO_STAFF), getDashboardSummary);
router.get("/dashboard/department-wise", protect, authorizeRoles(...TPO_STAFF), getDepartmentWisePlacements);
router.get("/dashboard/company-wise", protect, authorizeRoles(...TPO_STAFF), getCompanyWisePlacements);
router.get("/dashboard/package-distribution", protect, authorizeRoles(...TPO_STAFF), getPackageDistribution);

// ─────────────────────────────────────────────────────────────
// HIRING PARTNERS
// GET is open to any authenticated user (students see the public slideshow);
// mutations are TPO/admin only.
// ─────────────────────────────────────────────────────────────
router.get("/hiring-partners", getHiringPartners);
router.get("/hiring-partners/:id", getHiringPartnerById);
router.post("/hiring-partners", protect, authorizeRoles(...TPO_STAFF), companyLogoUpload.single("logo"), createHiringPartner);
router.put("/hiring-partners/:id", protect, authorizeRoles(...TPO_STAFF), companyLogoUpload.single("logo"), updateHiringPartner);
router.patch("/hiring-partners/reorder", protect, authorizeRoles(...TPO_STAFF), reorderHiringPartners);
router.patch("/hiring-partners/:id/toggle-visibility", protect, authorizeRoles(...TPO_STAFF), toggleHiringPartnerVisibility);
router.delete("/hiring-partners/:id", protect, authorizeRoles(...TPO_STAFF), deleteHiringPartner);

// ─────────────────────────────────────────────────────────────
// PLACED STUDENTS
// ─────────────────────────────────────────────────────────────
router.get("/placed-students", protect, getPlacedStudents);
router.get("/placed-students/:id", protect, getPlacedStudentById);
router.post("/placed-students", protect, authorizeRoles(...TPO_STAFF), placedStudentFieldsUpload, createPlacedStudent);
router.put("/placed-students/:id", protect, authorizeRoles(...TPO_STAFF), placedStudentFieldsUpload, updatePlacedStudent);
router.delete("/placed-students/:id", protect, authorizeRoles(...TPO_STAFF), deletePlacedStudent);

// ─────────────────────────────────────────────────────────────
// JOB DRIVES
// ─────────────────────────────────────────────────────────────
router.get("/job-drives", protect, getJobDrives);
router.get("/job-drives/my-registrations", protect, authorizeRoles("student"), getMyRegistrations);
router.get("/job-drives/:id", protect, getJobDriveById);
router.post("/job-drives", protect, authorizeRoles(...TPO_STAFF), createJobDrive);
router.put("/job-drives/:id", protect, authorizeRoles(...TPO_STAFF), updateJobDrive);
router.delete("/job-drives/:id", protect, authorizeRoles(...TPO_STAFF), deleteJobDrive);

router.post("/job-drives/:id/register", protect, authorizeRoles("student"), registerForJobDrive);
router.get("/job-drives/:id/registrations", protect, authorizeRoles(...TPO_STAFF), getDriveRegistrations);
router.get("/job-drives/:id/summary", protect, authorizeRoles(...TPO_STAFF), getDriveSummary);
router.patch("/job-drives/registrations/:regId", protect, authorizeRoles(...TPO_STAFF), updateRegistrationStatus);

// ─────────────────────────────────────────────────────────────
// NOTIFICATIONS
// ─────────────────────────────────────────────────────────────
router.get("/notifications", protect, getPlacementNotifications);
router.get("/notifications/unread-count", protect, getUnreadCount);
router.patch("/notifications/mark-all-read", protect, markAllRead);
router.patch("/notifications/:id/read", protect, markNotificationRead);

// ─────────────────────────────────────────────────────────────
// PLACEMENT STATISTICS (Excel-driven, TPO only)
// ─────────────────────────────────────────────────────────────
router.get("/statistics", getPlacementStatistics);
router.get("/statistics/template", protect, authorizeRoles(...TPO_STAFF), downloadStatisticsTemplate);
router.post(
  "/statistics/upload",
  protect,
  authorizeRoles(...TPO_STAFF),
  placementSheetUpload.single("file"),
  uploadPlacementStatistics
);
router.delete("/statistics/:year", protect, authorizeRoles(...TPO_STAFF), deletePlacementStatisticsYear);

// ─────────────────────────────────────────────────────────────
// PLACEMENT GROWTH (Excel/CSV-driven, TPO only, singleton dataset)
// ─────────────────────────────────────────────────────────────
router.get("/growth", getPlacementGrowth);
router.get("/growth/download", protect, authorizeRoles(...TPO_STAFF), downloadPlacementGrowthFile);
router.post(
  "/growth/upload",
  protect,
  authorizeRoles(...TPO_STAFF),
  placementSheetUpload.single("file"),
  uploadPlacementGrowth
);
router.delete("/growth", protect, authorizeRoles(...TPO_STAFF), deletePlacementGrowth);

// ─────────────────────────────────────────────────────────────
// ATSS PORTAL (access management — TPO/admin only, except my-status)
// ─────────────────────────────────────────────────────────────
router.get("/atss/my-status", protect, authorizeRoles("student"), getMyAtssStatus);
router.get("/atss/students", protect, authorizeRoles(...TPO_STAFF), getAtssRoster);
router.patch("/atss/students/:id/toggle", protect, authorizeRoles(...TPO_STAFF), toggleAtssStatus);
router.post("/atss/students/bulk", protect, authorizeRoles(...TPO_STAFF), bulkSetAtssStatus);

// ─────────────────────────────────────────────────────────────
// INTERVIEW PREPARATION (ATSS-only view; TPO/admin manage)
// ─────────────────────────────────────────────────────────────
router.get("/interview-resources", protect, requireAtssAccess, getInterviewResources);
router.post(
  "/interview-resources",
  protect,
  authorizeRoles(...TPO_STAFF),
  interviewResourceUpload.single("file"),
  createInterviewResource
);
router.delete("/interview-resources/:id", protect, authorizeRoles(...TPO_STAFF), deleteInterviewResource);

// ─────────────────────────────────────────────────────────────
// CAREER ROADMAPS (ATSS-only view; TPO/admin manage)
// ─────────────────────────────────────────────────────────────
router.get("/roadmaps", protect, requireAtssAccess, getRoadmaps);
router.post("/roadmaps", protect, authorizeRoles(...TPO_STAFF), roadmapPdfUpload.single("file"), createRoadmap);
router.delete("/roadmaps/:id", protect, authorizeRoles(...TPO_STAFF), deleteRoadmap);
router.post("/roadmaps/:id/track", protect, authorizeRoles("student"), requireAtssAccess, trackRoadmap);

// ─────────────────────────────────────────────────────────────
// EXTERNAL JOB DRIVES (visible to ALL students, not ATSS-gated)
// ─────────────────────────────────────────────────────────────
router.get("/external-drives", protect, getExternalDrives);
router.post("/external-drives", protect, authorizeRoles(...TPO_STAFF), createExternalDrive);
router.put("/external-drives/:id", protect, authorizeRoles(...TPO_STAFF), updateExternalDrive);
router.delete("/external-drives/:id", protect, authorizeRoles(...TPO_STAFF), deleteExternalDrive);

// ─────────────────────────────────────────────────────────────
// COMPANY NOTICES (visible to ALL students, not ATSS-gated)
// ─────────────────────────────────────────────────────────────
router.get("/company-notices", protect, getCompanyNotices);
router.post(
  "/company-notices",
  protect,
  authorizeRoles(...TPO_STAFF),
  companyNoticeUpload.single("attachment"),
  createCompanyNotice
);
router.delete("/company-notices/:id", protect, authorizeRoles(...TPO_STAFF), deleteCompanyNotice);

// ─────────────────────────────────────────────────────────────
// RESUME BUILDER (ATSS-only, one resume per student)
// ─────────────────────────────────────────────────────────────
router.get("/resume", protect, authorizeRoles("student"), requireAtssAccess, getMyResume);
router.put(
  "/resume",
  protect,
  authorizeRoles("student"),
  requireAtssAccess,
  resumePhotoUpload.single("photo"),
  updateMyResume
);
router.get("/resume/download", protect, authorizeRoles("student"), requireAtssAccess, downloadMyResume);

// ─────────────────────────────────────────────────────────────
// TRAINING SESSIONS (visibility-filtered; TPO/admin manage)
// ─────────────────────────────────────────────────────────────
router.get("/training-sessions", protect, getTrainingSessions);
router.post(
  "/training-sessions",
  protect,
  authorizeRoles(...TPO_STAFF),
  trainingSessionUpload.single("attachment"),
  createTrainingSession
);
router.put(
  "/training-sessions/:id",
  protect,
  authorizeRoles(...TPO_STAFF),
  trainingSessionUpload.single("attachment"),
  updateTrainingSession
);
router.delete("/training-sessions/:id", protect, authorizeRoles(...TPO_STAFF), deleteTrainingSession);
router.post("/training-sessions/:id/register", protect, authorizeRoles("student"), registerForTrainingSession);

// ─────────────────────────────────────────────────────────────
// QUIZZES (ATSS-only for students; TPO/admin manage)
// ─────────────────────────────────────────────────────────────
router.get("/quizzes", protect, requireAtssAccess, getQuizzes);
router.get("/quizzes/my-results", protect, authorizeRoles("student"), requireAtssAccess, getMyQuizResults);
router.get("/quizzes/:id/attempt", protect, authorizeRoles("student"), requireAtssAccess, getQuizForAttempt);
router.post("/quizzes", protect, authorizeRoles(...TPO_STAFF), createQuiz);
router.put("/quizzes/:id", protect, authorizeRoles(...TPO_STAFF), updateQuiz);
router.delete("/quizzes/:id", protect, authorizeRoles(...TPO_STAFF), deleteQuiz);
router.post("/quizzes/:id/submit", protect, authorizeRoles("student"), requireAtssAccess, submitQuizAttempt);

export default router;
