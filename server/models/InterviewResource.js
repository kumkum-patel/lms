import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// INTERVIEW RESOURCE
// TPO-uploaded prep material, gated behind ATSS access. Supports
// either an uploaded file (PDF/PPT/notes) or an external YouTube
// link — resourceType tells the frontend which one to render.
// ─────────────────────────────────────────────────────────────
const interviewResourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      enum: ["hr_interview", "technical_interview", "aptitude", "group_discussion", "coding_interview", "mock_interview"],
      required: true,
    },
    resourceType: {
      type: String,
      enum: ["pdf", "video_file", "youtube_link", "ppt", "notes"],
      required: true,
    },
    fileUrl: {
      // served from /uploads/placement-interview-resources/<filename>, for uploaded types
      type: String,
      default: "",
    },
    youtubeLink: {
      // for resourceType === "youtube_link"
      type: String,
      trim: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

interviewResourceSchema.index({ category: 1, createdAt: -1 });

const InterviewResource = mongoose.model("InterviewResource", interviewResourceSchema);
export default InterviewResource;
