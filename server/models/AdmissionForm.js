import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// One sub-document per uploaded file. Keeps original name +
// stored path + mimetype/size, so the officer review screen
// (Phase 7) can show useful info, not just a bare link.
// ─────────────────────────────────────────────────────────────
const documentFileSchema = new mongoose.Schema(
  {
    originalName: { type: String },
    path: { type: String }, // served from /uploads/admission-documents/<filename>
    mimetype: { type: String },
    size: { type: Number }, // bytes
  },
  { _id: false }
);

const admissionFormSchema = new mongoose.Schema(
  {
    // ── Link back to the originating enquiry ───────────────────
    enquiry: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Enquiry",
      required: true,
      unique: true, // one admission form per enquiry
    },
    enquiryId: {
      type: String, // denormalized for quick display (e.g. ENQ-20260619-0001)
      index: true,
    },

    // ── Personal Details ─────────────────────────────────────────
    fullName: { type: String, required: [true, "Full name is required"], trim: true },
    dob: { type: Date, required: [true, "Date of birth is required"] },
    gender: {
      type: String,
      enum: ["Male", "Female", "Other"],
      required: [true, "Gender is required"],
    },
    bloodGroup: { type: String, trim: true },
    nationality: { type: String, trim: true, default: "Indian" },

    // ── Contact Details ───────────────────────────────────────────
    mobile: {
      type: String,
      required: [true, "Mobile number is required"],
      match: [/^[0-9]{10}$/, "Mobile number must be 10 digits"],
    },
    alternateMobile: {
      type: String,
      match: [/^[0-9]{10}$/, "Alternate mobile must be 10 digits"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Enter a valid email address"],
    },
    address: { type: String, required: [true, "Address is required"], trim: true },

    // ── Academic Details ──────────────────────────────────────────
    ssc: {
      schoolName: { type: String, trim: true },
      board: { type: String, trim: true },
      percentage: { type: Number, min: 0, max: 100 },
      passingYear: { type: Number },
    },
    hsc: {
      collegeName: { type: String, trim: true },
      board: { type: String, trim: true },
      percentage: { type: Number, min: 0, max: 100 },
      passingYear: { type: Number },
    },
    graduation: {
      collegeName: { type: String, trim: true },
      university: { type: String, trim: true },
      percentage: { type: Number, min: 0, max: 100 },
      passingYear: { type: Number },
    },

    // ── Course Details ────────────────────────────────────────────
    selectedCourse: { type: String, required: [true, "Selected course is required"], trim: true },
    specialization: { type: String, trim: true },

    // ── Parent Details ────────────────────────────────────────────
    fatherName: { type: String, required: [true, "Father's name is required"], trim: true },
    motherName: { type: String, required: [true, "Mother's name is required"], trim: true },
    parentContact: {
      type: String,
      required: [true, "Parent contact number is required"],
      match: [/^[0-9]{10}$/, "Parent contact must be 10 digits"],
    },

    // ── Primary parent/guardian contact for the Parent Portal account ──
    primaryParentName: { type: String, trim: true },
    primaryParentEmail: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Enter a valid email address"],
    },
    primaryParentRelationship: {
      type: String,
      enum: ["Father", "Mother", "Guardian"],
      default: "Father",
    },

    // ── Document Uploads ──────────────────────────────────────────
    documents: {
      photo: documentFileSchema,
      signature: documentFileSchema,
      aadhaarCard: documentFileSchema,
      marksheet: documentFileSchema,
      leavingCertificate: documentFileSchema,
      migrationCertificate: documentFileSchema,
    },

    // ── Review workflow (Phase 7 groundwork) ───────────────────────
    reviewStatus: {
      type: String,
      enum: ["PENDING_VERIFICATION", "CORRECTION_REQUIRED", "VERIFIED", "ADMISSION_CONFIRMED"],
      default: "PENDING_VERIFICATION",
      index: true,
    },
    correctionNotes: { type: String, trim: true },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

// ── Matches the review dashboard's actual query: filter by reviewStatus, sort by newest ──
admissionFormSchema.index({ reviewStatus: 1, createdAt: -1 });

export default mongoose.model("AdmissionForm", admissionFormSchema);
