import express from "express";
import examPdfRouter from "./examPdfRoutes.js";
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

router.use("/", examPdfRouter);  // adds POST /api/exam/parse-pdf
// ── Faculty / Admin ───────────────────────────────────────────
router.post("/create",                    createExam);
router.get("/all",                        getAllExams);           // ?subject=&course=
router.get("/:id/full",                   getExamFull);          // with correct answers
router.get("/:id/submissions",            getExamSubmissions);
router.put("/submission/:id/feedback",    giveFeedback);
router.delete("/:id",                     deleteExam);

// ── Student ───────────────────────────────────────────────────
router.get("/student/list",               getStudentExams);      // ?course=&year=
router.get("/student/:studentName/results", getStudentResults);
router.get("/:id",                        getExamById);          // attempt — hides answers
router.post("/submit",                    submitExam);

export default router;
