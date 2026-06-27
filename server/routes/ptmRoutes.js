import express from "express";
import {
  schedulePTM,
  getClassPTMs,
  getStudentPTMs,
  updatePTMStatus,
} from "../controllers/ptmController.js";
import { protect, authorizeRoles, verifyStudentAccess } from "../middleware/authMiddleware.js";

const router = express.Router();

// ── Class Teacher / Admin — schedule + manage ───────────────────
router.post("/", protect, authorizeRoles("faculty", "admin"), schedulePTM);
router.get("/class/:classId", protect, authorizeRoles("faculty", "admin"), getClassPTMs);
router.patch("/:id/status", protect, authorizeRoles("faculty", "admin"), updatePTMStatus);

// ── Student / Parent / Faculty / Admin — upcoming PTMs ────────────
router.get("/student/:studentId", protect, verifyStudentAccess("studentId"), getStudentPTMs);

export default router;
