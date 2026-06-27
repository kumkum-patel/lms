import fs from "fs";
import Enquiry from "../models/Enquiry.js";
import AdmissionForm from "../models/AdmissionForm.js";
import User from "../models/User.js";
import Student from "../models/Student.js";
import Parent from "../models/Parent.js";
import {
  MAX_IMAGE_SIZE_BYTES,
  IMAGE_ONLY_UPLOAD_FIELDS,
} from "../middleware/admissionUpload.js";
import {
  sendMail,
  correctionRequiredEmail,
  admissionConfirmedEmail,
  enquiryRejectionEmail,
  studentCredentialsEmail,
  parentCredentialsEmail,
} from "../utils/mailer.js";
import { generateTempPassword } from "../utils/credentialUtils.js";

const REVIEW_STATUSES = [
  "PENDING_VERIFICATION",
  "CORRECTION_REQUIRED",
  "VERIFIED",
  "ADMISSION_CONFIRMED",
];

const REQUIRED_DOCUMENT_FIELDS = [
  "photo",
  "signature",
  "aadhaarCard",
  "marksheet",
  "leavingCertificate",
  "migrationCertificate",
];

// ─────────────────────────────────────────────────────────────
// Helper: validates the approved enquiry behind a token, shared
// by both the GET (verify-and-prefill) and POST (submit) flows.
// ─────────────────────────────────────────────────────────────
const getValidatedEnquiryByToken = async (token) => {
  const enquiry = await Enquiry.findOne({ admissionToken: token }).select(
    "+admissionToken studentName email mobile courseInterested status admissionTokenExpires enquiryId communications"
  );

  if (!enquiry) return { error: { status: 404, message: "Invalid or unknown admission link" } };
  if (enquiry.status !== "APPROVED") {
    return { error: { status: 400, message: "This admission link is no longer active" } };
  }
  if (enquiry.admissionTokenExpires && enquiry.admissionTokenExpires < new Date()) {
    return { error: { status: 410, message: "This admission link has expired" } };
  }

  return { enquiry };
};

// ─────────────────────────────────────────────────────────────
// GET /api/admission/form/prefill/:token   (PUBLIC)
// Returns enquiry info to prefill the form, and whether a form
// has already been submitted for this enquiry (to block resubmission
// or to let the student see their submitted data).
// ─────────────────────────────────────────────────────────────
export const getPrefillData = async (req, res) => {
  try {
    const { token } = req.params;
    const { enquiry, error } = await getValidatedEnquiryByToken(token);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const existingForm = await AdmissionForm.findOne({ enquiry: enquiry._id });

    return res.json({
      success: true,
      enquiry: {
        studentName: enquiry.studentName,
        email: enquiry.email,
        mobile: enquiry.mobile,
        courseInterested: enquiry.courseInterested,
        enquiryId: enquiry.enquiryId,
      },
      alreadySubmitted: !!existingForm,
    });
  } catch (err) {
    console.error("GET PREFILL DATA ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/admission/form/:token   (PUBLIC, multipart/form-data)
// Validates the token, validates the body + uploaded files, creates
// the AdmissionForm document, and moves the underlying enquiry to a
// state Phase 7 will pick up for review.
// ─────────────────────────────────────────────────────────────
export const submitAdmissionForm = async (req, res) => {
  try {
    const { token } = req.params;
    const { enquiry, error } = await getValidatedEnquiryByToken(token);

    if (error) {
      cleanupUploadedFiles(req.files);
      return res.status(error.status).json({ success: false, message: error.message });
    }

    const existingForm = await AdmissionForm.findOne({ enquiry: enquiry._id });
    if (existingForm) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({ success: false, message: "An admission form has already been submitted for this enquiry" });
    }

    // ── Manually enforce the stricter 2MB limit on image-only fields ──
    // (multer's single fileSize limit is set to the 5MB document ceiling)
    for (const field of IMAGE_ONLY_UPLOAD_FIELDS) {
      const file = req.files?.[field]?.[0];
      if (file && file.size > MAX_IMAGE_SIZE_BYTES) {
        cleanupUploadedFiles(req.files);
        return res.status(400).json({
          success: false,
          message: `${field} must be 2MB or smaller`,
        });
      }
    }

    // ── Required document check ────────────────────────────────
    const missing = REQUIRED_DOCUMENT_FIELDS.filter((f) => !req.files?.[f]?.[0]);
    if (missing.length > 0) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({
        success: false,
        message: `Missing required document(s): ${missing.join(", ")}`,
      });
    }

    // ── Parse body fields (sent as JSON strings within form-data, or flat fields) ──
    const body = req.body;
    console.log("🐛 DEBUG req.body:", JSON.stringify(body, null, 2));
    const required = [
      "fullName", "dob", "gender", "mobile", "email", "address",
      "selectedCourse", "fatherName", "motherName", "parentContact",
    ];
    const missingFields = required.filter((f) => !body[f]?.toString().trim());
    if (missingFields.length > 0) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({
        success: false,
        message: `Missing required field(s): ${missingFields.join(", ")}`,
      });
    }

    const buildDoc = (field) => {
      const file = req.files[field][0];
      return {
        originalName: file.originalname,
        path: `/uploads/admission-documents/${file.filename}`,
        mimetype: file.mimetype,
        size: file.size,
      };
    };

    const admissionForm = await AdmissionForm.create({
      enquiry: enquiry._id,
      enquiryId: enquiry.enquiryId,

      fullName: body.fullName,
      dob: body.dob,
      gender: body.gender,
      bloodGroup: body.bloodGroup,
      nationality: body.nationality || "Indian",

      mobile: body.mobile,
      alternateMobile: body.alternateMobile,
      email: body.email,
      address: body.address,

      ssc: {
        schoolName: body.sscSchoolName,
        board: body.sscBoard,
        percentage: body.sscPercentage ? Number(body.sscPercentage) : undefined,
        passingYear: body.sscPassingYear ? Number(body.sscPassingYear) : undefined,
      },
      hsc: {
        collegeName: body.hscCollegeName,
        board: body.hscBoard,
        percentage: body.hscPercentage ? Number(body.hscPercentage) : undefined,
        passingYear: body.hscPassingYear ? Number(body.hscPassingYear) : undefined,
      },
      graduation: {
        collegeName: body.gradCollegeName,
        university: body.gradUniversity,
        percentage: body.gradPercentage ? Number(body.gradPercentage) : undefined,
        passingYear: body.gradPassingYear ? Number(body.gradPassingYear) : undefined,
      },

      selectedCourse: body.selectedCourse,
      specialization: body.specialization,

      fatherName: body.fatherName,
      motherName: body.motherName,
      parentContact: body.parentContact,
      primaryParentName: body.primaryParentName,
      primaryParentEmail: body.primaryParentEmail,
      primaryParentRelationship: body.primaryParentRelationship || "Father",

      documents: {
        photo: buildDoc("photo"),
        signature: buildDoc("signature"),
        aadhaarCard: buildDoc("aadhaarCard"),
        marksheet: buildDoc("marksheet"),
        leavingCertificate: buildDoc("leavingCertificate"),
        migrationCertificate: buildDoc("migrationCertificate"),
      },
    });

    // Move the enquiry forward — admission form is in, awaiting officer review (Phase 7)
    enquiry.communications.push({
      mode: "NOTE",
      message: "Admission form submitted by student.",
    });
    await enquiry.save();

    return res.status(201).json({
      success: true,
      message: "Admission form submitted successfully",
      admissionForm,
    });
  } catch (err) {
    cleanupUploadedFiles(req.files);
    console.error("SUBMIT ADMISSION FORM ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/admission/form/:enquiryId   (ADMISSION_OFFICER / ADMIN)
// Fetch a submitted admission form by the enquiry's Mongo _id.
// ─────────────────────────────────────────────────────────────
export const getAdmissionFormByEnquiry = async (req, res) => {
  try {
    const admissionForm = await AdmissionForm.findOne({ enquiry: req.params.enquiryId }).populate(
      "enquiry",
      "studentName email mobile courseInterested status enquiryId"
    );

    if (!admissionForm) {
      return res.status(404).json({ success: false, message: "No admission form found for this enquiry" });
    }

    return res.json({ success: true, admissionForm });
  } catch (err) {
    console.error("GET ADMISSION FORM ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/admission/form   (ADMISSION_OFFICER / ADMIN)
// List all submitted admission forms, optionally filtered by
// reviewStatus. Backs the Phase 7 review queue.
// Query params: reviewStatus, page, limit
// ─────────────────────────────────────────────────────────────
export const getAllAdmissionForms = async (req, res) => {
  try {
    const { reviewStatus, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (reviewStatus && REVIEW_STATUSES.includes(reviewStatus)) filter.reviewStatus = reviewStatus;

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);

    const [forms, total] = await Promise.all([
      AdmissionForm.find(filter)
        .populate("enquiry", "studentName email mobile courseInterested status enquiryId")
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      AdmissionForm.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      forms,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    console.error("GET ALL ADMISSION FORMS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// PATCH /api/admission/form/:id/review   (ADMISSION_OFFICER / ADMIN)
// Body: { action: "verify" | "request-correction" | "confirm" | "reject", notes? }
//
//   verify             → reviewStatus = VERIFIED (documents look good, no email)
//   request-correction → reviewStatus = CORRECTION_REQUIRED, emails student with notes
//   confirm            → reviewStatus = ADMISSION_CONFIRMED, Enquiry.status = ADMISSION_COMPLETED,
//                         creates the student account, emails credentials
//   reject             → Enquiry.status = REJECTED, emails student with reason
// ─────────────────────────────────────────────────────────────
export const reviewAdmissionForm = async (req, res) => {
  try {
    const { action, notes } = req.body;
    const validActions = ["verify", "request-correction", "confirm", "reject"];

    if (!action || !validActions.includes(action)) {
      return res.status(400).json({ success: false, message: "Invalid review action" });
    }

    const admissionForm = await AdmissionForm.findById(req.params.id).populate("enquiry");
    if (!admissionForm) {
      return res.status(404).json({ success: false, message: "Admission form not found" });
    }

    const enquiry = admissionForm.enquiry;
    let emailSent = false;

    if (action === "verify") {
      admissionForm.reviewStatus = "VERIFIED";
      admissionForm.correctionNotes = "";
    }

    if (action === "request-correction") {
      admissionForm.reviewStatus = "CORRECTION_REQUIRED";
      admissionForm.correctionNotes = notes?.trim() || "";

      const { subject, html } = correctionRequiredEmail({
        studentName: admissionForm.fullName,
        notes: admissionForm.correctionNotes,
        admissionLink: enquiry?.admissionToken
          ? `${process.env.CLIENT_URL || "http://localhost:5173"}/admission-form/${enquiry.admissionToken}`
          : null,
      });
      emailSent = await sendMail({ to: admissionForm.email, subject, html });
    }

    if (action === "confirm") {
      admissionForm.reviewStatus = "ADMISSION_CONFIRMED";
      admissionForm.correctionNotes = "";

      if (enquiry) {
        enquiry.status = "ADMISSION_COMPLETED";
        await enquiry.save();
      }

      // ── Phase 8: auto-create the student account ────────────
      let newAccountCreated = false;
      let tempPassword = null;
      let studentRecord = null;

      const existingUser = await User.findOne({ email: admissionForm.email.toLowerCase() });

      if (!existingUser) {
        tempPassword = generateTempPassword();

        const newUser = await User.create({
          name: admissionForm.fullName,
          email: admissionForm.email,
          password: tempPassword,
          role: "student",
        });

        studentRecord = await Student.create({
          userId: newUser._id,
          phone: admissionForm.mobile,
          gender: admissionForm.gender,
          address: admissionForm.address,
          admissionDate: new Date(),
          course: admissionForm.selectedCourse,
          parent: {
            name: admissionForm.primaryParentName || admissionForm.fatherName,
            contact: admissionForm.parentContact,
            email: admissionForm.primaryParentEmail,
            relationship: admissionForm.primaryParentRelationship || "Father",
          },
        });

        newAccountCreated = true;
      }

      // ── Parent Portal: auto-create the parent account ────────
      let parentAccountCreated = false;
      let parentTempPassword = null;
      const parentEmail = admissionForm.primaryParentEmail?.toLowerCase();
      const parentName = admissionForm.primaryParentName || admissionForm.fatherName;

      if (parentEmail && studentRecord) {
        const existingParentUser = await User.findOne({ email: parentEmail });

        if (!existingParentUser) {
          parentTempPassword = generateTempPassword();

          const newParentUser = await User.create({
            name: parentName,
            email: parentEmail,
            password: parentTempPassword,
            role: "parent",
          });

          await Parent.create({
            userId: newParentUser._id,
            phone: admissionForm.parentContact,
            relationship: admissionForm.primaryParentRelationship || "Father",
            children: [studentRecord._id],
          });

          studentRecord.parentUserId = newParentUser._id;
          await studentRecord.save();

          parentAccountCreated = true;
        } else {
          const parentProfile = await Parent.findOne({ userId: existingParentUser._id });
          if (parentProfile && !parentProfile.children.includes(studentRecord._id)) {
            parentProfile.children.push(studentRecord._id);
            await parentProfile.save();
          }
          studentRecord.parentUserId = existingParentUser._id;
          await studentRecord.save();
        }
      }

      // ── Send the confirmation email ──────────────────────────
      const { subject, html } = admissionConfirmedEmail({ studentName: admissionForm.fullName });
      emailSent = await sendMail({ to: admissionForm.email, subject, html });

      // ── Send credentials in a separate email, only on first creation ──
      if (newAccountCreated && studentRecord) {
        const { subject: credSubject, html: credHtml } = studentCredentialsEmail({
          studentName: admissionForm.fullName,
          studentId: studentRecord.studentId,
          loginEmail: admissionForm.email,
          tempPassword,
          loginUrl: `${process.env.CLIENT_URL || "http://localhost:5173"}/login`,
        });
        await sendMail({ to: admissionForm.email, subject: credSubject, html: credHtml });
      }

      // ── Send parent credentials, only on first creation ──────
      if (parentAccountCreated) {
        const { subject: parentSubject, html: parentHtml } = parentCredentialsEmail({
          parentName,
          studentName: admissionForm.fullName,
          loginEmail: parentEmail,
          tempPassword: parentTempPassword,
          loginUrl: `${process.env.CLIENT_URL || "http://localhost:5173"}/login`,
        });
        await sendMail({ to: parentEmail, subject: parentSubject, html: parentHtml });
      }
    }

    if (action === "reject") {
      if (enquiry) {
        enquiry.status = "REJECTED";
        enquiry.rejectionReason = notes?.trim() || "";
        await enquiry.save();
      }

      const { subject, html } = enquiryRejectionEmail({
        studentName: admissionForm.fullName,
        reason: notes?.trim(),
      });
      emailSent = await sendMail({ to: admissionForm.email, subject, html });
    }

    admissionForm.reviewedBy = req.user?.id;
    admissionForm.reviewedAt = new Date();
    await admissionForm.save();

    // ── Log the review action into the enquiry's communication history ──
    if (enquiry) {
      const actionLabel = {
        verify: "Documents verified",
        "request-correction": "Correction requested",
        confirm: "Admission confirmed",
        reject: "Admission form rejected",
      }[action];

      enquiry.communications.push({
        mode: action === "verify" ? "NOTE" : "EMAIL",
        message: `${actionLabel}${notes ? `: ${notes}` : ""}${
          action !== "verify" ? ` (${emailSent ? "email delivered" : "email delivery failed"})` : ""
        }`,
        officerName: req.user?.name || "Admission Officer",
        officerId: req.user?.id,
      });
      await enquiry.save();
    }

    return res.json({
      success: true,
      message: `Review action "${action}" applied successfully`,
      admissionForm,
    });
  } catch (err) {
    console.error("REVIEW ADMISSION FORM ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ── Cleanup helper: deletes any files multer already wrote to disk
// if validation fails afterward, so we don't leak orphaned uploads. ──
function cleanupUploadedFiles(files) {
  if (!files) return;
  Object.values(files).forEach((arr) => {
    arr.forEach((file) => {
      fs.unlink(file.path, () => {});
    });
  });
}