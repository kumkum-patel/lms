import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// JOB DRIVE REGISTRATION
// One row per student per drive. Tracks the full pipeline the TPO
// dashboard needs to report on: eligible -> registered -> attendance
// -> selected/rejected -> offer released.
// ─────────────────────────────────────────────────────────────
const jobDriveRegistrationSchema = new mongoose.Schema(
  {
    jobDrive: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "JobDrive",
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },
    isEligible: {
      type: Boolean,
      default: true,
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
    attendance: {
      type: String,
      enum: ["not_marked", "present", "absent"],
      default: "not_marked",
    },
    status: {
      type: String,
      enum: ["registered", "shortlisted", "selected", "rejected"],
      default: "registered",
    },
    offerReleased: {
      type: Boolean,
      default: false,
    },
    remarks: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// One registration per student per drive
jobDriveRegistrationSchema.index({ jobDrive: 1, student: 1 }, { unique: true });

const JobDriveRegistration = mongoose.model("JobDriveRegistration", jobDriveRegistrationSchema);
export default JobDriveRegistration;
