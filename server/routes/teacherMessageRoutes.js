import express from "express";
import {
  sendTeacherMessage,
  getStudentMessages,
  markMessageRead,
} from "../controllers/teacherMessageController.js";
import { protect, authorizeRoles, verifyStudentAccess } from "../middleware/authMiddleware.js";

const router = express.Router();

// ── Class Teacher / Admin — send messages ────────────────────────
router.post("/", protect, authorizeRoles("faculty", "admin"), sendTeacherMessage);

// ── Student / Parent / Faculty / Admin — read access ──────────────
router.get("/student/:studentId", protect, verifyStudentAccess("studentId"), getStudentMessages);
router.patch("/:id/read", protect, markMessageRead);

export default router;
