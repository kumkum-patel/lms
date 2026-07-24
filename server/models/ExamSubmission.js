import mongoose from "mongoose";

const examSubmissionSchema = new mongoose.Schema(
  {
    examId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Exam",
      required: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    studentName: { type: String, required: true },

    // ── Answers ───────────────────────────────────────────────
    answers: [
      {
        questionIndex: Number,
        question: String,
        selected: String,   // student's choice
        correct: String,   // correct answer
        isCorrect: Boolean,
        marksAwarded: Number,
      },
    ],

    // ── Result ────────────────────────────────────────────────
    score: { type: Number, default: 0 },
    totalMarks: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    passed: { type: Boolean, default: false },
    grade: {
      type: String,
      enum: ["A+", "A", "B", "C", "F", "—"],
      default: "—",
    },

    // ── Timing ────────────────────────────────────────────────
    startedAt: { type: Date },
    submittedAt: { type: Date, default: Date.now },
    timeTaken: { type: Number },   // minutes

    // ── Status ────────────────────────────────────────────────
    status: {
      type: String,
      enum: ["Submitted", "Reviewed"],
      default: "Submitted",
    },

    // ── Faculty feedback ──────────────────────────────────────
    feedback: { type: String, default: "" },
    reviewedAt: { type: Date },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

// One submission per student per exam — prefer studentId (unique per account);
// studentName alone can collide for two different students sharing a name.
examSubmissionSchema.index(
  { examId: 1, studentId: 1 },
  { unique: true, partialFilterExpression: { studentId: { $exists: true } } }
);
examSubmissionSchema.index(
  { examId: 1, studentName: 1 },
  { unique: true, partialFilterExpression: { studentId: { $exists: false } } }
);

export default mongoose.model("ExamSubmission", examSubmissionSchema);
