import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// PLACEMENT QUIZ
// Named distinctly from the existing academic "Quiz" model (faculty
// course quizzes) to avoid any collision — this is TPO-managed,
// ATSS-gated placement prep content, unrelated to coursework.
// correctOptionIndex is only ever sent to the client when TPO is
// managing the quiz or after a result is scored — never while a
// student is taking it (see placementQuizController).
// ─────────────────────────────────────────────────────────────
const placementQuizQuestionSchema = new mongoose.Schema(
  {
    questionText: { type: String, required: true, trim: true },
    options: {
      type: [String],
      validate: {
        validator: (arr) => arr.length >= 2 && arr.length <= 6,
        message: "A question needs between 2 and 6 options",
      },
      required: true,
    },
    correctOptionIndex: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const placementQuizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
    },
    category: {
      type: String,
      enum: ["aptitude", "coding", "technical", "communication", "hr"],
      required: true,
    },
    description: {
      type: String,
      trim: true,
    },
    durationMinutes: {
      type: Number,
      default: 15,
    },
    questions: {
      type: [placementQuizQuestionSchema],
      validate: {
        validator: (arr) => arr.length > 0,
        message: "A quiz needs at least one question",
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

const PlacementQuiz = mongoose.model("PlacementQuiz", placementQuizSchema);
export default PlacementQuiz;
