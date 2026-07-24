import express from "express";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import examDocumentUpload from "../middleware/examDocumentUpload.js";
import {
  getExamDocumentConfig,
  listExamDocuments,
  getExamDocumentById,
  createExamDocument,
  updateExamDocument,
  deleteExamDocument,
  toggleArchive,
  togglePublish,
  togglePin,
  downloadExamDocument,
} from "../controllers/examDocumentController.js";
import {
  getExamDocumentFeed,
  markDocumentRead,
  accessDownloadExamDocument,
  getDownloadCenter,
} from "../controllers/examDocumentFeedController.js";

const router = express.Router();

// ─────────────────────────────────────────────────────────────
// Stage 1+2 — Admin "Manage Examination Documents" only.
// This project has no separate "super_admin" role (see models/User.js
// role enum) — "admin" is the only admin-tier role, so it covers both
// Super Admin and Admin from the spec, same convention used for the
// HOD module's Super Admin routes.
//
// Student/Faculty read-only routes (view/search/download, scoped to
// their own department/semester/division) are a later stage — adding
// them now would mean building the visibility-scoping logic before
// it's actually needed for this stage.
// ─────────────────────────────────────────────────────────────

router.get("/config", protect, authorizeRoles("admin"), getExamDocumentConfig);

// ─────────────────────────────────────────────────────────────
// Student/Faculty feed (Stage 3) — MUST be registered before the
// admin "/:id" route below, otherwise Express would match the
// literal path "/feed" as :id="feed" and never reach this handler.
// ─────────────────────────────────────────────────────────────
router.get("/feed", protect, authorizeRoles("student", "faculty"), getExamDocumentFeed);
router.get("/download-center", protect, authorizeRoles("student", "faculty"), getDownloadCenter);
router.post("/:id/mark-read", protect, authorizeRoles("student", "faculty"), markDocumentRead);
router.get("/:id/access-download", protect, authorizeRoles("student", "faculty"), accessDownloadExamDocument);

router.get("/", protect, authorizeRoles("admin"), listExamDocuments);
router.get("/:id", protect, authorizeRoles("admin"), getExamDocumentById);
router.post("/", protect, authorizeRoles("admin"), examDocumentUpload.single("file"), createExamDocument);
router.put("/:id", protect, authorizeRoles("admin"), updateExamDocument);
router.delete("/:id", protect, authorizeRoles("admin"), deleteExamDocument);

router.put("/:id/archive", protect, authorizeRoles("admin"), toggleArchive);
router.put("/:id/publish", protect, authorizeRoles("admin"), togglePublish);
router.put("/:id/pin", protect, authorizeRoles("admin"), togglePin);

router.get("/:id/download", protect, authorizeRoles("admin"), downloadExamDocument);

export default router;
