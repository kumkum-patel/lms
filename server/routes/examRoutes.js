import express from "express";
import examPdfRouter from "./examPdfRoutes.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import {
  createExam,
  getAllExams,
  getStudentExams,
  getExamById,
  getExamFull,
  submitExam,
  getExamSubmissions,
  getStudentResults,
  giveFeedback,
  deleteExam,
} from "../controllers/examController.js";

const router = express.Router();

// ─────────────────────────────────────────────────────────────
// Every route below was previously unauthenticated — the frontend
// (CreateExam.jsx, FacultyExams.jsx, StudentExams.jsx, AttemptExam.jsx)
// already sends an Authorization: Bearer <token> header on every
// call, so wiring up protect/authorizeRoles here is safe and doesn't
// require any frontend changes.
// ─────────────────────────────────────────────────────────────

router.use("/", examPdfRouter);  // adds POST /api/exam/parse-pdf

// ── Faculty / Admin ───────────────────────────────────────────
router.post("/create",                    protect, authorizeRoles("faculty", "admin"), createExam);
router.get("/all",                        protect, authorizeRoles("faculty", "admin"), getAllExams);           // ?subject=&course=
router.get("/:id/full",                   protect, authorizeRoles("faculty", "admin"), getExamFull);          // with correct answers
router.get("/:id/submissions",            protect, authorizeRoles("faculty", "admin"), getExamSubmissions);
router.put("/submission/:id/feedback",    protect, authorizeRoles("faculty", "admin"), giveFeedback);
router.delete("/:id",                     protect, authorizeRoles("faculty", "admin"), deleteExam);

// ── Student ───────────────────────────────────────────────────
router.get("/student/list",               protect, authorizeRoles("student"), getStudentExams);      // ?course=&year=
router.get("/student/:studentName/results", protect, authorizeRoles("student", "faculty", "admin"), getStudentResults);
router.get("/:id",                        protect, authorizeRoles("student"), getExamById);          // attempt — hides answers
router.post("/submit",                    protect, authorizeRoles("student"), submitExam);

export default router;
