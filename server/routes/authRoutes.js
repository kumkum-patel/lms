import express from "express";
import {
  login,
  registerStudent,
  registerFaculty,
  registerAdmin,
  getMe,
  forgotPassword,
  changePassword,
} from "../controllers/authController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

// ── Public routes ─────────────────────────────────────────────
router.post("/login",           login);
router.post("/forgot-password", forgotPassword);

// ── Admin only — create new accounts ─────────────────────────
router.post("/register-student", protect, authorizeRoles("admin"), registerStudent);
router.post("/register-faculty", protect, authorizeRoles("admin"), registerFaculty);
router.post("/register-admin",   protect, authorizeRoles("admin"), registerAdmin);

// ── Any logged-in user ────────────────────────────────────────
router.get("/me",              protect, getMe);
router.put("/change-password", protect, changePassword);

export default router;

