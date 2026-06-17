import express from "express";
import upload from "../middleware/upload.js";
import {
  createAssignment,
  getAllAssignments,
  deleteAssignment,
  submitAssignment,
  getAllSubmissions,
  getSubmissionHistory,
  getStudentSubmissions,
  giveFeedback,
} from "../controllers/assignmentController.js";

const router = express.Router();

// ── Assignment routes ─────────────────────────────────────────
router.post("/",        upload.single("questionPdf"), createAssignment);
router.get("/",         getAllAssignments);
router.delete("/:id",   deleteAssignment);

// ── Submission routes ─────────────────────────────────────────
router.post("/submissions",                               upload.single("answerPdf"), submitAssignment);
router.get("/submissions",                                getAllSubmissions);
router.get("/submissions/student/:studentName",           getStudentSubmissions);
router.get("/submissions/history/:assignmentId/:studentName", getSubmissionHistory);
router.put("/submissions/:id/feedback",                   giveFeedback);

export default router;