import express from "express";
import {
  approveEnquiry,
  rejectEnquiry,
  verifyAdmissionToken,
  sendEnquiryEmail,
} from "../controllers/admissionController.js";
import {
  getPrefillData,
  submitAdmissionForm,
  getAdmissionFormByEnquiry,
  getAllAdmissionForms,
  reviewAdmissionForm,
} from "../controllers/admissionFormController.js";
import upload, { admissionDocumentFields } from "../middleware/admissionUpload.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

// ── PUBLIC — used by the (Phase 6) admission form to check link validity ──
router.get("/verify-token/:token", verifyAdmissionToken);

// ── ADMISSION_OFFICER / ADMIN only ────────────────────────────
router.post("/approve/:id", protect, authorizeRoles("admission_officer", "admin"), approveEnquiry);
router.post("/reject/:id", protect, authorizeRoles("admission_officer", "admin"), rejectEnquiry);

// ── PHASE 6 — Admission Form ───────────────────────────────────
// PUBLIC: prefill data + form submission (token-gated, no login required)
router.get("/form/prefill/:token", getPrefillData);

router.post(
  "/form/:token",
  (req, res, next) => {
    upload.fields(admissionDocumentFields)(req, res, (err) => {
      if (err) {
        // Multer errors (file too large, wrong field, fileFilter rejection)
        // land here — return clean JSON instead of crashing the request.
        return res.status(400).json({ success: false, message: err.message || "File upload failed" });
      }
      next();
    });
  },
  submitAdmissionForm
);

// ── PHASE 7 — Admission Form Review ──────────────────────────────
// NOTE: /form/all must be declared before /form/:enquiryId so Express
// doesn't treat "all" as an :enquiryId param.
router.get("/form/all", protect, authorizeRoles("admission_officer", "admin"), getAllAdmissionForms);
router.patch("/form/:id/review", protect, authorizeRoles("admission_officer", "admin"), reviewAdmissionForm);

// ADMISSION_OFFICER / ADMIN: view a submitted form by enquiry id
router.get(
  "/form/:enquiryId",
  protect,
  authorizeRoles("admission_officer", "admin"),
  getAdmissionFormByEnquiry
);

export default router;

// ─────────────────────────────────────────────────────────────
// Separate router for /api/email/send, matching the spec's path.
// Exported alongside the default export so server.js can mount both.
// ─────────────────────────────────────────────────────────────
export const emailRouter = express.Router();
emailRouter.post("/send", protect, authorizeRoles("admission_officer", "admin"), sendEnquiryEmail);


