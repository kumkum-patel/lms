import mongoose from "mongoose";

const facultySchema = new mongoose.Schema(
  {
    // ── Relationship ─────────────────────────────────────────
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,      // one profile per user
    },

    // ── Identity (kept from old Faculty model) ────────────────
    phone: {
      type: String,
      trim: true,
    },
    gender: {
      type: String,
    },
    currentAddress: {
      type: String,
    },
    permanentAddress: {
      type: String,
    },
    teacherId: {
      type: String,
      trim: true,
    },
    joiningDate: {
      type: String,
    },

    // ── Academic ─────────────────────────────────────────────
    department: {
      type: String,
    },
    qualification: {
      type: String,
    },
    experience: {
      type: String,
    },
    subjects: [
      {
        type: String,
      },
    ],

    // ── Roles (Parent Portal spec) ─────────────────────────────
    // A faculty member can hold any combination of these roles —
    // e.g. someone can be both a Subject Teacher (see SubjectAssignment)
    // AND a Class Teacher for one specific class, AND an HOD.
    isClassTeacher: {
      type: Boolean,
      default: false,
    },
    isHOD: {
      type: Boolean,
      default: false,
    },
    // ── HOD Module ───────────────────────────────────────────
    // One HOD can head MULTIPLE departments (see HOD module spec).
    // Replaces the old singular `hodDepartment` field — migrated via
    // scripts/hodMigrateSingularField.js. Keep this as the only
    // source of truth for department headship going forward.
    hodDepartments: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Department",
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

export default mongoose.model("Faculty", facultySchema);
