import mongoose from "mongoose";

const feedbackFormSchema = new mongoose.Schema(
  {
    title:          { type: String, required: true, trim: true },
    description:    { type: String, default: "" },
    targetAudience: {
      type:    String,
      enum:    ["student", "faculty", "both"],
      default: "both",
    },
    academicYear: { type: String },
    semester:     { type: String },
    course:       { type: String, default: "" }, // empty = all courses
    startDate:    { type: Date, required: true },
    endDate:      { type: Date, required: true },

    questions: [
      {
        question: { type: String, required: true },
        type: {
          type: String,
          enum:    ["rating", "mcq", "text"],
          default: "rating",
        },
        options:  [String],   // for MCQ
        required: { type: Boolean, default: true },
      },
    ],

    isActive:  { type: Boolean, default: true },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  "User",
    },
  },
  { timestamps: true }
);

export default mongoose.model("FeedbackForm", feedbackFormSchema);