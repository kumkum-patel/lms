import express from "express";
import {
  createClass,
  getClasses,
  getMyClasses,
  updateClass,
  deleteClass,
  getStudentsByClass,
} from "../controllers/classController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

// ── Admin only — manage classes ───────────────────────────────
router.post("/", protect, authorizeRoles("admin"), createClass);
router.put("/:id", protect, authorizeRoles("admin"), updateClass);
router.delete("/:id", protect, authorizeRoles("admin"), deleteClass);

// ── Faculty / Admin — read access ──────────────────────────────
// NOTE: /my-classes must stay above /:id routes to avoid being
// matched as a dynamic param.
router.get("/my-classes", protect, authorizeRoles("faculty", "admin"), getMyClasses);
router.get("/", protect, authorizeRoles("faculty", "admin"), getClasses);

// ── Students enrolled in a class ──────────────────────────────
router.get("/:id/students", protect, authorizeRoles("admin", "faculty"), getStudentsByClass);

export default router;