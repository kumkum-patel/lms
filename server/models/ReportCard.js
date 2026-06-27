import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// REPORT CARD
// A frozen snapshot of one student's performance for one semester.
// Deliberately NOT computed live on every request — once generated,
// a report card represents what was true at generation time, even
// if marks or attendance records are edited afterward. Re-generating
// creates a new version rather than silently mutating history.
// ─────────────────────────────────────────────────────────────
const subjectPerformanceSchema = new mongoose.Schema(
  {
    subjectName: { type: String, required: true },
    subjectTeacher: { type: String },
    attendancePercentage: { type: Number, default: 0 },
    unitTest1: { type: Number, default: null },
    unitTest2: { type: Number, default: null },
    prelim: { type: Number, default: null },
    semesterExam: { type: Number, default: null },
    totalMarks: { type: Number, default: 0 },
    maxMarks: { type: Number, default: 0 },
    grade: { type: String, default: "" },
  },
  { _id: false }
);

const reportCardSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },
    classRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true,
    },

    // ── Snapshot of identity details at generation time ─────────
    // (denormalized deliberately — if a student's name or class
    // teacher changes later, old report cards still show what was
    // true when they were issued)
    studentName: { type: String, required: true },
    rollNo: { type: String },
    studentIdSnapshot: { type: String },
    departmentName: { type: String },
    academicYear: { type: String },

    parentName: { type: String },
    parentContact: { type: String },
    parentEmail: { type: String },

    classTeacherName: { type: String },
    classTeacherContact: { type: String },
    classTeacherEmail: { type: String },

    // ── Performance data ──────────────────────────────────────────
    subjects: [subjectPerformanceSchema],

    overallAttendancePercentage: { type: Number, default: 0 },
    totalMarksObtained: { type: Number, default: 0 },
    totalMaxMarks: { type: Number, default: 0 },
    overallPercentage: { type: Number, default: 0 },
    sgpa: { type: Number },
    rank: { type: Number },

    teacherRemarks: { type: String, trim: true },
    hodRemarks: { type: String, trim: true },

    // ── Generated file ────────────────────────────────────────────
    pdfPath: { type: String }, // served from /uploads/report-cards/<filename>

    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

// One report card per student per class per academic year (re-generating
// the SAME semester updates this record rather than creating duplicates;
// a genuinely new semester gets a new classRef, so no collision there)
reportCardSchema.index({ student: 1, classRef: 1 }, { unique: true });

export default mongoose.model("ReportCard", reportCardSchema);
