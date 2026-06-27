import express from "express";
import {
  setSubjectExamConfig,
  getSubjectExamConfigs,
  getUploadTemplate,
  uploadMarks,
  getStudentMarks,
} from "../controllers/marksController.js";
import marksUpload from "../middleware/marksUpload.js";
import { protect, authorizeRoles, verifyStudentAccess } from "../middleware/authMiddleware.js";

const router = express.Router();

// ── Class Teacher / Admin — exam config setup ───────────────────
router.post("/config", protect, authorizeRoles("faculty", "admin"), setSubjectExamConfig);
router.get("/config", protect, authorizeRoles("faculty", "admin"), getSubjectExamConfigs);

// ── Class Teacher / Admin — Excel upload ─────────────────────────
router.get("/template", protect, authorizeRoles("faculty", "admin"), getUploadTemplate);
router.post(
  "/upload",
  protect,
  authorizeRoles("faculty", "admin"),
  (req, res, next) => {
    marksUpload.single("file")(req, res, (err) => {
      if (err) {
        return res.status(400).json({ success: false, message: err.message || "File upload failed" });
      }
      next();
    });
  },
  uploadMarks
);

// ── Student / Parent / Faculty / Admin — read access ─────────────
router.get("/student/:studentId", protect, verifyStudentAccess("studentId"), getStudentMarks);

export default router;
