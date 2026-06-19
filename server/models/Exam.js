import mongoose from "mongoose";

const examSchema = new mongoose.Schema(
  {
    // ── Basic Info ────────────────────────────────────────────
    title:       { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    subject:     { type: String, required: true },
    course:      { type: String, required: true },
    year:        { type: String },
    semester:    { type: String },
    examType: {
      type:    String,
      enum:    ["MCQ", "Theory", "Mixed"],
      default: "MCQ",
    },

    // ── Timing ───────────────────────────────────────────────
    startTime:   { type: Date, required: true },
    endTime:     { type: Date, required: true },   // deadline
    duration:    { type: Number, default: 60 },    // minutes

    // ── Marks ────────────────────────────────────────────────
    totalMarks:  { type: Number, default: 100 },
    passingMarks:{ type: Number, default: 40 },

    // ── Questions (MCQ) ───────────────────────────────────────
    questions: [
      {
        question:      { type: String, required: true },
        options:       [String],
        correctAnswer: { type: String },
        marks:         { type: Number, default: 1 },
      },
    ],

    // ── Instructions ─────────────────────────────────────────
    instructions: { type: String, default: "" },

    // ── Created by ───────────────────────────────────────────
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  "User",
    },
    facultyName: { type: String },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Virtuals
examSchema.virtual("isPastDeadline").get(function () {
  return new Date() > new Date(this.endTime);
});
examSchema.virtual("isLive").get(function () {
  const now = new Date();
  return now >= new Date(this.startTime) && now <= new Date(this.endTime);
});

examSchema.set("toJSON",   { virtuals: true });
examSchema.set("toObject", { virtuals: true });

export default mongoose.model("Exam", examSchema);
