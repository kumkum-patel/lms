import mongoose from "mongoose";
import { MARKS_EXAM_TYPES } from "./MarksRecord.js";

// ─────────────────────────────────────────────────────────────
// SUBJECT EXAM CONFIG
// Defines the maximum marks for a given subject + exam type
// combination (e.g. "Mathematics, Unit Test 1, out of 50").
// Must exist before any marks can be uploaded for that combination,
// since the Excel upload only contains scores — not max marks.
// ─────────────────────────────────────────────────────────────
const subjectExamConfigSchema = new mongoose.Schema(
  {
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: true,
    },
    classRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true,
    },
    examType: {
      type: String,
      enum: MARKS_EXAM_TYPES,
      required: true,
    },
    totalMarks: {
      type: Number,
      required: [true, "Total marks is required"],
      min: 1,
    },
    setBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

// One config per subject + class + exam type
subjectExamConfigSchema.index(
  { subject: 1, classRef: 1, examType: 1 },
  { unique: true }
);

export default mongoose.model("SubjectExamConfig", subjectExamConfigSchema);
