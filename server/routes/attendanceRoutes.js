console.log("🔥 Attendance Routes Loaded");

import express from "express";
import {
  addAttendance,
  bulkAttendance,
  getStudentAttendance,
  getStudentAnalytics,
  getAllAttendance,
  updateAttendance,
  deleteAttendance,
  getClassAnalytics,
} from "../controllers/attendanceController.js";
import { protect, authorizeRoles, verifyStudentAccess } from "../middleware/authMiddleware.js";

const router = express.Router();

// ── Faculty / Admin only — write access + class-wide views ─────
router.post("/add",              protect, authorizeRoles("faculty", "admin"), addAttendance);
router.post("/bulk",             protect, authorizeRoles("faculty", "admin"), bulkAttendance);
router.get("/",                  protect, authorizeRoles("faculty", "admin"), getAllAttendance);       // ?date=&subject=
router.get("/class-analytics",   protect, authorizeRoles("faculty", "admin"), getClassAnalytics);     // ?subject=&date=
router.put("/update/:id",        protect, authorizeRoles("faculty", "admin"), updateAttendance);
router.delete("/delete/:id",     protect, authorizeRoles("faculty", "admin"), deleteAttendance);

// ── Student / Parent / Faculty / Admin — per-student reads ──────
// verifyStudentAccess ensures a student only sees their own data and
// a parent only sees their own children's data; staff can see any.
router.get("/student/:id",          protect, verifyStudentAccess("id"), getStudentAttendance);
router.get("/analytics/:studentId", protect, verifyStudentAccess("studentId"), getStudentAnalytics);

export default router;

