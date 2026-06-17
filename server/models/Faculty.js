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
  },
  { timestamps: true }
);

export default mongoose.model("Faculty", facultySchema);
