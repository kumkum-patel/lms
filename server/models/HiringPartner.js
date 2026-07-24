import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// HIRING PARTNER
// Drives the "Top Hiring Partners" slideshow on the public Placement
// Page, and doubles as the master Company directory for Job Drives.
// TPO controls visibility (isActive) and slideshow order (displayOrder)
// independently, so a partner can be kept in records but hidden from
// the public slideshow without deleting it.
// ─────────────────────────────────────────────────────────────
const hiringPartnerSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
      index: true,
    },
    logo: {
      // served from /uploads/placement-logos/<filename>
      type: String,
      default: "",
    },
    website: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    industry: {
      type: String,
      trim: true,
    },
    packageRange: {
      min: { type: Number, default: 0 },
      max: { type: Number, default: 0 },
    },
    hiringStatus: {
      type: String,
      enum: ["hiring", "not_hiring", "upcoming"],
      default: "hiring",
    },
    priority: {
      type: String,
      enum: ["high", "medium", "low"],
      default: "medium",
    },
    isActive: {
      // controls whether this shows in the public slideshow
      type: Boolean,
      default: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

hiringPartnerSchema.index({ isActive: 1, displayOrder: 1 });

const HiringPartner = mongoose.model("HiringPartner", hiringPartnerSchema);
export default HiringPartner;
