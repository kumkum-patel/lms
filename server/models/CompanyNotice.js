import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// COMPANY NOTICE
// Placement announcements (visit, job fair, drive, internship,
// off-campus, mega drive, walk-in). Visible to ALL students, not
// ATSS-gated — this is the "Placement Notices" category non-ATSS
// students are explicitly allowed to see per spec.
// ─────────────────────────────────────────────────────────────
const companyNoticeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
    },
    noticeType: {
      type: String,
      enum: ["company_visit", "job_fair", "placement_drive", "internship", "off_campus_drive", "mega_drive", "walk_in"],
      required: true,
    },
    description: {
      type: String,
      trim: true,
    },
    companyName: {
      type: String,
      trim: true,
    },
    eventDate: {
      type: Date,
    },
    attachment: {
      // served from /uploads/placement-company-notices/<filename>
      type: String,
      default: "",
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

companyNoticeSchema.index({ createdAt: -1 });

const CompanyNotice = mongoose.model("CompanyNotice", companyNoticeSchema);
export default CompanyNotice;
