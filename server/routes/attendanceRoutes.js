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

const router = express.Router();

// ── Faculty / Admin ───────────────────────────────────────────
router.post("/add",              addAttendance);
router.post("/bulk",             bulkAttendance);
router.get("/",                  getAllAttendance);       // ?date=&subject=
router.get("/class-analytics",   getClassAnalytics);     // ?subject=&date=
router.put("/update/:id",        updateAttendance);
router.delete("/delete/:id",     deleteAttendance);

// ── Student ───────────────────────────────────────────────────
router.get("/student/:id",       getStudentAttendance);
router.get("/analytics/:studentId", getStudentAnalytics);

export default router;
