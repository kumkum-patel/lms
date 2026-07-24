import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// JOB DRIVE
// An on-campus placement drive run by a company. Registrations are
// tracked in the separate JobDriveRegistration collection (one drive
// -> many registrations), so drive metadata and per-student pipeline
// status don't bloat a single document.
// ─────────────────────────────────────────────────────────────
const jobDriveSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
      index: true,
    },
    hiringPartner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "HiringPartner",
    },
    jobRole: {
      type: String,
      required: [true, "Job role is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    eligibility: {
      minCgpa: { type: Number, default: 0 },
      maxBacklogs: { type: Number, default: 0 },
      eligibleDepartments: [{ type: mongoose.Schema.Types.ObjectId, ref: "Department" }],
      eligibleYears: [{ type: String }], // e.g. FY, SY, TY, FourthY, FifthY
      notes: { type: String, trim: true },
    },
    package: {
      min: { type: Number, default: 0 },
      max: { type: Number, default: 0 },
    },
    driveDate: {
      type: Date,
      required: [true, "Drive date is required"],
    },
    registrationDeadline: {
      type: Date,
    },
    venue: {
      type: String,
      trim: true,
    },
    rounds: [{ type: String, trim: true }], // e.g. ["Aptitude", "Technical", "HR"]
    status: {
      type: String,
      enum: ["upcoming", "ongoing", "completed", "cancelled"],
      default: "upcoming",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

jobDriveSchema.index({ status: 1, driveDate: 1 });

const JobDrive = mongoose.model("JobDrive", jobDriveSchema);
export default JobDrive;
