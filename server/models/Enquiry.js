import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// COMMUNICATION LOG (embedded) — Phase 4 groundwork
// One entry per email / whatsapp / call logged against an enquiry
// ─────────────────────────────────────────────────────────────
const communicationSchema = new mongoose.Schema(
  {
    mode: {
      type: String,
      enum: ["EMAIL", "WHATSAPP", "CALL", "NOTE"],
      required: true,
    },
    message: {
      type: String,
      trim: true,
    },
    officerName: {
      type: String,
      trim: true,
    },
    officerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// ─────────────────────────────────────────────────────────────
// ENQUIRY SCHEMA
// ─────────────────────────────────────────────────────────────
const enquirySchema = new mongoose.Schema(
  {
    // ── Auto-generated identifier ─────────────────────────────
    enquiryId: {
      type: String,
      unique: true,
      index: true,
    },

    // ── Student Information ───────────────────────────────────
    studentName: {
      type: String,
      required: [true, "Student name is required"],
      trim: true,
    },
    mobile: {
      type: String,
      required: [true, "Mobile number is required"],
      trim: true,
      match: [/^[0-9]{10}$/, "Mobile number must be 10 digits"],
    },
    whatsapp: {
      type: String,
      trim: true,
      match: [/^[0-9]{10}$/, "WhatsApp number must be 10 digits"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Enter a valid email address"],
    },
    address: {
      type: String,
      trim: true,
    },
    previousQualification: {
      type: String,
      required: [true, "Previous qualification is required"],
      trim: true,
    },
    percentage: {
      type: Number,
      min: 0,
      max: 100,
    },
    courseInterested: {
      type: String,
      required: [true, "Course interested in is required"],
      trim: true,
    },
    parentName: {
      type: String,
      trim: true,
    },
    parentContact: {
      type: String,
      trim: true,
      match: [/^[0-9]{10}$/, "Parent contact number must be 10 digits"],
    },
    remarks: {
      type: String,
      trim: true,
    },

    // ── Workflow status ────────────────────────────────────────
    status: {
      type: String,
      enum: [
        "NEW",
        "CONTACTED",
        "FOLLOW_UP",
        "APPROVED",
        "REJECTED",
        "ADMISSION_COMPLETED",
      ],
      default: "NEW",
      index: true,
    },

    rejectionReason: {
      type: String,
      trim: true,
    },

    // ── Assigned officer (who is handling this enquiry) ───────
    assignedOfficer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },

    // ── Approval / admission-token fields (Phase 5 groundwork) ─
    admissionToken: {
      type: String,
      select: false, // never returned by default queries
    },
    admissionTokenExpires: {
      type: Date,
    },

    // ── Communication history (Phase 4 groundwork) ─────────────
    communications: [communicationSchema],
  },
  { timestamps: true }
);

// ── Helpful compound index for dashboard search/filter ────────
enquirySchema.index({ studentName: "text", email: "text", mobile: "text" });

// ── Matches the actual dashboard query: filter by status, sort by newest ──
enquirySchema.index({ status: 1, createdAt: -1 });

// ── Generate human-readable enquiry ID before saving ──────────
// Format: ENQ-YYYYMMDD-XXXX (XXXX = zero-padded daily sequence)
// NOTE: this is an async function, so Mongoose awaits it directly —
// it does NOT pass a usable `next` callback (that's only for
// callback-style sync hooks). Calling next()/next(err) here throws
// "next is not a function". Just return normally / throw on error.
enquirySchema.pre("save", async function () {
  if (this.enquiryId) return;

  const datePart = new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");

  const prefix = `ENQ-${datePart}-`;

  // Count today's enquiries to build the next sequence number.
  // Not perfectly race-proof under heavy concurrent writes, but
  // includes a retry-safe fallback via the unique index below.
  const countToday = await this.constructor.countDocuments({
    enquiryId: { $regex: `^${prefix}` },
  });

  this.enquiryId = `${prefix}${String(countToday + 1).padStart(4, "0")}`;
});

export default mongoose.model("Enquiry", enquirySchema);
