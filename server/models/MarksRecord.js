import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// MARKS RECORD
// Stores offline exam marks per student per subject per exam type.
// Distinct from the existing "Exam" model, which is for online MCQ
// quizzes with live windows — this is for marks a Class Teacher
// uploads in bulk (via Excel) after grading paper/offline exams.
// ─────────────────────────────────────────────────────────────
const EXAM_TYPES = ["UNIT_TEST_1", "UNIT_TEST_2", "PRELIM", "SEMESTER"];

const marksRecordSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: true,
    },
    subjectName: {
      // denormalized for display without an extra populate/lookup
      type: String,
      trim: true,
    },
    classRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      index: true,
    },

    examType: {
      type: String,
      enum: EXAM_TYPES,
      required: true,
    },

    marksObtained: {
      type: Number,
      required: true,
      min: 0,
    },
    totalMarks: {
      type: Number,
      required: true,
      min: 1,
    },

    // ── Who uploaded this, and from which batch upload ──────────
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    uploadBatchId: {
      // groups all rows from one Excel upload together, so a bad
      // upload can be identified/rolled back as a unit if needed
      type: String,
      index: true,
    },
  },
  { timestamps: true }
);

// One record per student, per subject, per exam type — re-uploading
// the same exam type for the same subject updates rather than duplicates.
marksRecordSchema.index(
  { student: 1, subject: 1, examType: 1 },
  { unique: true }
);

export const MARKS_EXAM_TYPES = EXAM_TYPES;

export default mongoose.model("MarksRecord", marksRecordSchema);
