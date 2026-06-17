import mongoose from "mongoose";

const submissionSchema = new mongoose.Schema(
  {
    assignmentId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "Assignment",
      required: true,
    },

    // Student identity
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  "User",
    },
    studentName: {
      type:     String,
      required: true,
    },

    // ── Versioning ─────────────────────────────────────────
    submissionNo: {
      type:    Number,
      default: 1,   // increments with each resubmission
    },
    version: {
      type:    String,
      default: "v1",
    },
    answerPdf:   { type: String, required: true },
    submittedAt: { type: Date,   default: Date.now },

    // ── Late submission ────────────────────────────────────
    isLate: {
      type:    Boolean,
      default: false,
    },
    minutesLate: {
      type:    Number,
      default: 0,   // how many minutes after deadline
    },

    // ── Faculty feedback ───────────────────────────────────
    marks:    { type: Number, default: null },
    feedback: { type: String, default: "" },
    status: {
      type:    String,
      enum:    ["Pending", "Checked", "Resubmitted"],
      default: "Pending",
    },
    checkedAt: { type: Date },
    checkedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  "User",
    },
  },
  { timestamps: true }
);

// ── Index for fast history lookup ──────────────────────────
submissionSchema.index({ assignmentId: 1, studentId: 1 });
submissionSchema.index({ assignmentId: 1, studentName: 1 });

export default mongoose.model("Submission", submissionSchema);