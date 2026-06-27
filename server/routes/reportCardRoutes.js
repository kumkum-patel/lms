import express from "express";
import {
  generateReportCard,
  getStudentReportCards,
  emailReportCard,
  whatsAppReportCard,
} from "../controllers/reportCardController.js";
import { protect, authorizeRoles, verifyStudentAccess } from "../middleware/authMiddleware.js";

const router = express.Router();

// ── Class Teacher / Admin — generate + notify ────────────────
router.post("/generate", protect, authorizeRoles("faculty", "admin"), generateReportCard);
router.post("/:id/email", protect, authorizeRoles("faculty", "admin"), emailReportCard);
router.post("/:id/whatsapp", protect, authorizeRoles("faculty", "admin"), whatsAppReportCard);

// ── Student / Parent / Faculty / Admin — view report cards ────
router.get("/student/:studentId", protect, verifyStudentAccess("studentId"), getStudentReportCards);

export default router;