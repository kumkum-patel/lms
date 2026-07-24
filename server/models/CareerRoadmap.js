import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// CAREER ROADMAP
// Downloadable PDF roadmaps (inspired by roadmap.sh, per spec).
// trackedBy stores which students have marked a roadmap as "in
// progress" — a lightweight optional progress tracker, not a
// detailed step-completion system.
// ─────────────────────────────────────────────────────────────
const careerRoadmapSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
    },
    track: {
      // e.g. Full Stack Developer, Java Developer, DevOps, UI/UX...
      type: String,
      required: [true, "Track is required"],
      trim: true,
    },
    pdfUrl: {
      // served from /uploads/placement-roadmaps/<filename>
      type: String,
      required: [true, "PDF file is required"],
    },
    thumbnail: {
      type: String,
      default: "",
    },
    trackedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "Student" }],
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

const CareerRoadmap = mongoose.model("CareerRoadmap", careerRoadmapSchema);
export default CareerRoadmap;
