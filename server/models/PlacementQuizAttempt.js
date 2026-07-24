import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// PLACEMENT QUIZ ATTEMPT
// One row per student attempt. selectedOptionIndex of -1 means
// "unanswered" so partial submissions still score correctly.
// ─────────────────────────────────────────────────────────────
const placementQuizAttemptSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PlacementQuiz",
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },
    answers: [
      {
        questionIndex: { type: Number, required: true },
        selectedOptionIndex: { type: Number, default: -1 },
        _id: false,
      },
    ],
    score: { type: Number, required: true },
    totalQuestions: { type: Number, required: true },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

placementQuizAttemptSchema.index({ quiz: 1, student: 1 });

const PlacementQuizAttempt = mongoose.model("PlacementQuizAttempt", placementQuizAttemptSchema);
export default PlacementQuizAttempt;
