import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// PLACED STUDENT
// A curated placement record for showcase/reporting purposes.
// Deliberately NOT auto-derived from JobDriveRegistration status —
// TPO may need to record placements from external/off-campus drives
// that never went through the Job Drive module at all, so this is
// its own manageable collection. Optionally linked back to a
// student's User account for cross-reference.
// ─────────────────────────────────────────────────────────────
const placedStudentSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
    },
    studentName: {
      type: String,
      required: [true, "Student name is required"],
      trim: true,
    },
    photo: {
      // served from /uploads/placement-student-photos/<filename>
      type: String,
      default: "",
    },
    prn: {
      type: String,
      trim: true,
      index: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
    },
    course: {
      type: String,
      trim: true,
    },
    year: {
      type: String,
      trim: true,
    },
    companyPlaced: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
      index: true,
    },
    hiringPartner: {
      // optional link if the company is also a HiringPartner record
      type: mongoose.Schema.Types.ObjectId,
      ref: "HiringPartner",
    },
    package: {
      type: Number,
      required: [true, "Package (LPA) is required"],
    },
    jobRole: {
      type: String,
      trim: true,
    },
    placementDate: {
      type: Date,
      required: [true, "Placement date is required"],
    },
    location: {
      type: String,
      trim: true,
    },
    offerLetter: {
      // served from /uploads/placement-offer-letters/<filename>
      type: String,
      default: "",
    },
    linkedIn: {
      type: String,
      trim: true,
    },
    isAtss: {
      type: Boolean,
      default: false,
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

placedStudentSchema.index({ studentName: "text", companyPlaced: "text", prn: "text" });

const PlacedStudent = mongoose.model("PlacedStudent", placedStudentSchema);
export default PlacedStudent;
