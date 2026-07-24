import express from "express";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import { requireHOD } from "../middleware/hodAccessMiddleware.js";
import {
  listDepartments,
  createDepartment,
  updateDepartment,
  setDepartmentStatus,
} from "../controllers/hodDepartmentController.js";
import {
  listTeachersForAssignment,
  listHODAssignments,
  assignHOD,
  revokeDepartmentFromHOD,
  revokeAllHOD,
} from "../controllers/hodAssignController.js";
import { getMyDepartments, getHODDashboard, getHODProfile } from "../controllers/hodDashboardController.js";
import {
  getHODTeachers,
  getHODStudents,
  getHODClasses,
  getHODSubjects,
} from "../controllers/hodDataController.js";
import {
  getAttendanceReport,
  exportAttendanceReport,
  getResultsReport,
  exportResultsReport,
} from "../controllers/hodAttendanceResultsController.js";
import {
  getDepartmentReport,
  getTeacherReport,
  getStudentReport,
  getSemesterAnalysis,
  exportReport,
} from "../controllers/hodReportsController.js";
import { getHODNotifications } from "../controllers/hodNotificationsController.js";

const router = express.Router();

// ─────────────────────────────────────────────────────────────
// Super Admin routes (Stage 1+2)
// ─────────────────────────────────────────────────────────────

// ── Departments ─────────────────────────────────────────────
router.get("/departments", protect, authorizeRoles("admin"), listDepartments);
router.post("/departments", protect, authorizeRoles("admin"), createDepartment);
router.put("/departments/:id", protect, authorizeRoles("admin"), updateDepartment);
router.put("/departments/:id/status", protect, authorizeRoles("admin"), setDepartmentStatus);

// ── HOD Assignment ──────────────────────────────────────────
router.get("/eligible-teachers", protect, authorizeRoles("admin"), listTeachersForAssignment);
router.get("/assignments", protect, authorizeRoles("admin"), listHODAssignments);
router.post("/assign", protect, authorizeRoles("admin"), assignHOD);
router.post("/revoke", protect, authorizeRoles("admin"), revokeDepartmentFromHOD);
router.delete("/assign/:facultyId", protect, authorizeRoles("admin"), revokeAllHOD);

// ─────────────────────────────────────────────────────────────
// HOD-facing routes (Stage 3)
// authorizeRoles("faculty") first (any logged-in teacher), then
// requireHOD narrows it to teachers who actually hold HOD status
// and scopes req.hodDepartmentIds / req.hodDepartmentNames.
// ─────────────────────────────────────────────────────────────
router.get("/my-departments", protect, authorizeRoles("faculty"), requireHOD, getMyDepartments);
router.get("/profile", protect, authorizeRoles("faculty"), requireHOD, getHODProfile);
router.get("/dashboard", protect, authorizeRoles("faculty"), requireHOD, getHODDashboard);

// ─────────────────────────────────────────────────────────────
// HOD-facing data pages (Stage 4) — read-only: view/search/filter
// only. No delete, no edit-salary, no create routes exposed here,
// per the HOD module spec.
// ─────────────────────────────────────────────────────────────
router.get("/teachers", protect, authorizeRoles("faculty"), requireHOD, getHODTeachers);
router.get("/students", protect, authorizeRoles("faculty"), requireHOD, getHODStudents);
router.get("/classes", protect, authorizeRoles("faculty"), requireHOD, getHODClasses);
router.get("/subjects", protect, authorizeRoles("faculty"), requireHOD, getHODSubjects);

// ─────────────────────────────────────────────────────────────
// HOD Attendance & Results reporting (Stage 5)
// ─────────────────────────────────────────────────────────────
router.get("/attendance/report", protect, authorizeRoles("faculty"), requireHOD, getAttendanceReport);
router.get("/attendance/export", protect, authorizeRoles("faculty"), requireHOD, exportAttendanceReport);
router.get("/results/report", protect, authorizeRoles("faculty"), requireHOD, getResultsReport);
router.get("/results/export", protect, authorizeRoles("faculty"), requireHOD, exportResultsReport);

// ─────────────────────────────────────────────────────────────
// HOD Reports (Stage 6)
// ─────────────────────────────────────────────────────────────
router.get("/reports/department", protect, authorizeRoles("faculty"), requireHOD, getDepartmentReport);
router.get("/reports/teachers", protect, authorizeRoles("faculty"), requireHOD, getTeacherReport);
router.get("/reports/students", protect, authorizeRoles("faculty"), requireHOD, getStudentReport);
router.get("/reports/semester-analysis", protect, authorizeRoles("faculty"), requireHOD, getSemesterAnalysis);
router.get("/reports/export", protect, authorizeRoles("faculty"), requireHOD, exportReport);

// ─────────────────────────────────────────────────────────────
// HOD Notifications (Stage 6)
// ─────────────────────────────────────────────────────────────
router.get("/notifications", protect, authorizeRoles("faculty"), requireHOD, getHODNotifications);

export default router;