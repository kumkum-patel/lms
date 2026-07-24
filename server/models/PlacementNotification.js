import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// PLACEMENT NOTIFICATION
// Backs the live notification feed on the Placement/ATSS side.
// audience controls who sees it without needing per-user fan-out;
// readBy tracks per-user read state for the badge/unread count.
// ─────────────────────────────────────────────────────────────
const placementNotificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        "new_company",
        "new_job_drive",
        "external_drive",
        "training_session",
        "resume_review",
        "quiz_available",
        "interview_resource",
        "roadmap_uploaded",
        "company_notice",
        "drive_status_update",
        "growth_updated",
        "stats_updated",
      ],
      required: true,
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
    },
    message: {
      type: String,
      trim: true,
    },
    linkTo: {
      // frontend route to deep-link into, e.g. "/placement/job-drives/<id>"
      type: String,
      trim: true,
    },
    audience: {
      type: String,
      enum: ["all", "atss", "department"],
      default: "all",
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
    },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

placementNotificationSchema.index({ audience: 1, createdAt: -1 });

const PlacementNotification = mongoose.model("PlacementNotification", placementNotificationSchema);
export default PlacementNotification;
