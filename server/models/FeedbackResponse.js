import mongoose from "mongoose";

const feedbackResponseSchema = new mongoose.Schema(
  {
    formId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FeedbackForm",
      required: true,
    },
    submittedBy: {
      type: String,   // name (student/faculty)
      required: true,
    },
    submittedById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    role: {
      type: String,
      enum: ["student", "faculty"],
    },
    course: { type: String },
    semester: { type: String },

    answers: [
      {
        questionId: { type: mongoose.Schema.Types.ObjectId },
        question: { type: String },
        type: { type: String },
        answer: { type: mongoose.Schema.Types.Mixed },
      },
    ],

    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Prevent duplicate submissions — one per user per form
feedbackResponseSchema.index(
  { formId: 1, submittedBy: 1 },
  { unique: true }
);

export default mongoose.model("FeedbackResponse", feedbackResponseSchema);