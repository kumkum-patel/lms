import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// EXAM DOCUMENT
// Backs the new Examination Document Management System — exam
// timetables, notices, roll number sheets, classroom allocation
// notices, circulars, hall tickets, etc. This is completely
// separate from the existing Exam / ExamSubmission models (the
// MCQ exam system), which are untouched.
//
// Design notes (decisions made where the spec didn't map cleanly
// onto this project's actual schema — flagged here, not hidden):
//   • No separate "Program" model exists in this codebase —
//     Department already IS the program (BCA, MSc CS, etc, see
//     courseRoutes.js). So there's no separate programId field;
//     departmentId covers it.
//   • No separate "Division" model exists — Class.section is the
//     division equivalent. Rather than force a specific Class to
//     be picked (which would also lock in year), `section` is a
//     plain string (e.g. "A", "B") so a document can target
//     "Semester 4, Division A" without needing one exact Class id.
// ─────────────────────────────────────────────────────────────

export const DOCUMENT_TYPES = [
  "SPPU Timetable",
  "Internal Timetable",
  "Practical Exam",
  "Prelim Exam",
  "Unit Test 1",
  "Unit Test 2",
  "Assignment Submission",
  "Hall Ticket",
  "Roll Number Sheet",
  "Classroom Allocation",
  "Exam Circular",
  "General Notice",
  "Important Notice",
  "Question Pattern",
  "Other",
];

export const VISIBILITY_OPTIONS = [
  "all",
  "department",
  "semester",
  "division",
  "selected_students",
  "selected_teachers",
];

// Allowed upload types — enforced again in the multer fileFilter
// (middleware/examDocumentUpload.js); listed here too so the
// schema/API layer has a single source of truth to validate against.
export const ALLOWED_FILE_EXTENSIONS = [
  "pdf", "doc", "docx", "jpg", "jpeg", "png", "xls", "xlsx", "csv", "zip",
];

const examDocumentSchema = new mongoose.Schema(
  {
    // ── Basic Info ───────────────────────────────────────────
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },

    documentType: {
      type: String,
      enum: DOCUMENT_TYPES,
      required: true,
    },

    // Free-text exam/session label (e.g. "Semester End Exam - April 2026",
    // "ATKT Exam"). Distinct from documentType, which is the CATEGORY of
    // document — this is which exam session it belongs to. No rigid enum
    // in the spec, so kept as a plain string.
    examType: { type: String, default: "" },

    // Used mainly by Exam Notices (spec calls this out specifically there),
    // but harmless/ignorable on other document types.
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },

    // Plain string (e.g. "2025-26") — no AcademicYear model exists
    // elsewhere in this codebase (Class.academicYear is also a plain
    // string), so this matches that existing convention rather than
    // inventing a new reference type.
    academicYear: { type: String, trim: true, default: "" },

    // ── Scope (all optional — null/empty means "not restricted
    //    on this axis"; combined with `visibility` below) ─────
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department" },
    semesterId: { type: mongoose.Schema.Types.ObjectId, ref: "Semester" },
    section: { type: String, trim: true }, // "division" — see design note above

    // ── Dates ────────────────────────────────────────────────
    examStartDate: { type: Date },
    examEndDate: { type: Date },
    publishDate: { type: Date, default: Date.now },
    expiryDate: { type: Date },

    // ── Visibility ───────────────────────────────────────────
    visibility: {
      type: String,
      enum: VISIBILITY_OPTIONS,
      default: "all",
    },
    selectedStudentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Student" }],
    selectedTeacherIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Faculty" }],

    // ── File ─────────────────────────────────────────────────
    fileURL: { type: String, required: true },       // e.g. /uploads/exam-documents/xxxx.pdf
    fileName: { type: String, required: true },       // stored (disk) filename
    originalFileName: { type: String, required: true },
    fileType: { type: String, required: true },       // extension, e.g. "pdf"
    fileSize: { type: Number, required: true },       // bytes

    // ── Publishing / moderation ──────────────────────────────
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    isPinned: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: true },
    isArchived: { type: Boolean, default: false },

    // Whether a notification was requested at upload time. There is
    // no separate push/notification model in this project (same
    // situation as the HOD module's notifications) — the "live feed"
    // is just this collection queried fresh, ordered by publishDate.
    // This flag exists so uploads can opt OUT of appearing in that
    // feed (e.g. a quietly-archived old document) without deleting it.
    notifyOnPublish: { type: Boolean, default: true },

    downloadCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

examDocumentSchema.index({ documentType: 1, isPublished: 1, isArchived: 1 });
examDocumentSchema.index({ departmentId: 1, semesterId: 1 });
examDocumentSchema.index({ publishDate: -1 });

export default mongoose.model("ExamDocument", examDocumentSchema);
