import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    // ── Relationship ─────────────────────────────────────────
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,      // one profile per user
    },

    // ── Identity (kept from old Student model) ────────────────
    prn: {
      type: String,
      trim: true,
    },
    rollNo: {
      type: String,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    gender: {
      type: String,
    },
    address: {
      type: String,
    },
    admissionDate: {
      type: Date,
    },

    // ── Academic ─────────────────────────────────────────────
    course: {
      type: String,
    },
    year: {
      type: String,
    },
    semester: {
      type: String,
    },

    // ── Enrolled courses (kept from old model) ────────────────
    courses: [
      {
        title: String,
        code: String,
        faculty: String,
        semester: String,
        progress: { type: Number, default: 0 },
      },
    ],

    status: {
      type: String,
      enum: ["Active", "Inactive", "Graduated"],
      default: "Active",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Student", studentSchema);
