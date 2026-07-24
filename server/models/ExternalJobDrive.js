import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// EXTERNAL JOB DRIVE
// Off-campus opportunities TPO curates from outside sources. Unlike
// the on-campus JobDrive model, students apply via an external
// registrationLink rather than an in-app "Register Now" — there's
// no pipeline to track here. Visible to ALL students per spec
// (not gated behind ATSS).
// ─────────────────────────────────────────────────────────────
const externalJobDriveSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
      index: true,
    },
    jobRole: {
      type: String,
      trim: true,
    },
    eligibility: {
      type: String,
      trim: true,
    },
    package: {
      type: String, // free text since external postings phrase this inconsistently ("up to 12 LPA", "6-8 LPA")
      trim: true,
    },
    lastDate: {
      type: Date,
      required: [true, "Last date to apply is required"],
    },
    registrationLink: {
      type: String,
      required: [true, "Registration link is required"],
      trim: true,
    },
    location: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

const ExternalJobDrive = mongoose.model("ExternalJobDrive", externalJobDriveSchema);
export default ExternalJobDrive;
