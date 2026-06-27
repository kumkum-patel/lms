import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// CLASS
// The missing grouping concept: a specific cohort of students,
// e.g. "BCA - Second Year - Semester 3 - Section A".
// This is what a Class Teacher is actually responsible for —
// distinct from a Subject Teacher, who is only responsible for
// one subject across possibly many classes (see SubjectAssignment).
// ─────────────────────────────────────────────────────────────
const classSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Class name is required"],
      trim: true,
      // e.g. "BCA Year 2 Sem 3 - A"
    },

    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: true,
    },
    year: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Year",
      required: true,
    },
    semester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Semester",
      required: true,
    },

    section: {
      type: String,
      trim: true,
      default: "A",
    },

    academicYear: {
      type: String, // e.g. "2025-26"
      trim: true,
    },

    // ── Class Teacher (one per class, distinct from subject teachers) ──
    classTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
    },
  },
  { timestamps: true }
);

// Avoid duplicate classes for the same dept/year/semester/section/academicYear
classSchema.index(
  { department: 1, year: 1, semester: 1, section: 1, academicYear: 1 },
  { unique: true }
);

export default mongoose.model("Class", classSchema);
