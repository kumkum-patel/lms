import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// DEPARTMENT
// Also referred to as "Course" elsewhere in the app (Class,
// courseRoutes, subjectAssignRoutes all use this same collection
// for BCA / BBA / MSc CS / etc). Extended here to support the
// HOD module: departmentCode, description, status, createdBy.
// All new fields are optional so existing calls like
// `new Department({ name })` (courseRoutes.js) keep working.
// ─────────────────────────────────────────────────────────────
const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    // Short code, e.g. "MSCCS", "BCA" — optional, unique when present
    departmentCode: {
      type: String,
      trim: true,
      uppercase: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

// Sparse + unique so multiple departments can still have no code set
// without violating a unique index on null values.
departmentSchema.index({ departmentCode: 1 }, { unique: true, sparse: true });

export default mongoose.model("Department", departmentSchema);
