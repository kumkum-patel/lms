import express from "express";
import {
  login,
  registerStudent,
  registerFaculty,
  registerAdmin,
  registerAdmissionOfficer,
  registerLibrarian,
  getMe,
  forgotPassword,
  changePassword,
  previewRollNo,
} from "../controllers/authController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

// ── Public routes ─────────────────────────────────────────────
router.post("/login", login);
router.post("/forgot-password", forgotPassword);

// ── Roll number preview (admin only) ──────────────────────────
// GET /api/auth/preview-rollno?course=BCA&year=First Year
// Called by AddStudent form to show a live preview before saving.
router.get("/preview-rollno", protect, authorizeRoles("admin"), previewRollNo);

// ── Admin only — create new accounts ─────────────────────────
router.post("/register-student", protect, authorizeRoles("admin"), registerStudent);
router.post("/register-faculty", protect, authorizeRoles("admin"), registerFaculty);
router.post("/register-admin", protect, authorizeRoles("admin"), registerAdmin);
router.post("/register-admission-officer", protect, authorizeRoles("admin"), registerAdmissionOfficer);
router.post("/register-librarian", protect, authorizeRoles("admin"), registerLibrarian);

// ── Any logged-in user ────────────────────────────────────────
router.get("/me", protect, getMe);
router.put("/change-password", protect, changePassword);

export default router;