import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// COURSE ABBREVIATION MAP
// Used to auto-generate roll numbers like BCAFY01, MSCCSSY02
// Add new courses here as needed.
// ─────────────────────────────────────────────────────────────
export const COURSE_ABBR = {
  "BCA":          "BCA",
  "BBA":          "BBA",
  "BBA (CA)":     "BBACA",
  "BCom (CA)":    "BCOMCA",
  "BSc (CS)":     "BSCCS",
  "BSc (AI & ML)":"BSCAI",
  "MSc (CS)":     "MSCCS",
};

// ─────────────────────────────────────────────────────────────
// YEAR CODE MAP
// FY = First Year, SY = Second Year, TY = Third Year
// ─────────────────────────────────────────────────────────────
export const YEAR_CODE = {
  "First Year":  "FY",
  "Second Year": "SY",
  "Third Year":  "TY",
};

// ─────────────────────────────────────────────────────────────
// generateRollNo(course, year, count)
// Returns e.g. "BCAFY01", "MSCCSSY12"
// Exported so authController can use it for preview too.
// ─────────────────────────────────────────────────────────────
export const generateRollNo = (course, year, count) => {
  const courseAbbr = COURSE_ABBR[course] || course.replace(/\s+/g, "").toUpperCase().slice(0, 6);
  const yearCode   = YEAR_CODE[year]     || year.replace(/\s+/g, "").toUpperCase().slice(0, 2);
  const seq        = String(count).padStart(2, "0");
  return `${courseAbbr}${yearCode}${seq}`;
};

// ─────────────────────────────────────────────────────────────
// SCHEMA
// ─────────────────────────────────────────────────────────────
const studentSchema = new mongoose.Schema(
  {
    // ── Relationship ─────────────────────────────────────────
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // ── System-generated unique identifier ────────────────────
    // Format: STU-YYYY-XXXX  (kept as-is — internal system ID)
    studentId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },

    // ── Identity ──────────────────────────────────────────────
    prn: { type: String, trim: true },

    // rollNo is now AUTO-GENERATED in format BCAFY01
    // It is set by the pre('save') hook below.
    // Admin no longer needs to type it manually.
    rollNo: { type: String, trim: true },

    phone:         { type: String, trim: true },
    phoneVerified: { type: Boolean, default: false },
    gender:        { type: String },
    address:       { type: String },
    admissionDate: { type: Date },

    // ── Academic (free-text — kept for backward compatibility) ─
    course:   { type: String },
    year:     { type: String },
    semester: { type: String },

    // ── Academic (proper references) ──────────────────────────
    departmentRef: { type: mongoose.Schema.Types.ObjectId, ref: "Department" },
    yearRef:       { type: mongoose.Schema.Types.ObjectId, ref: "Year" },
    semesterRef:   { type: mongoose.Schema.Types.ObjectId, ref: "Semester" },
    classRef:      { type: mongoose.Schema.Types.ObjectId, ref: "Class", index: true },

    // ── Parent / Guardian details ─────────────────────────────
    parent: {
      name: { type: String, trim: true },
      contact: {
        type: String,
        trim: true,
        match: [/^[0-9]{10}$/, "Parent contact must be 10 digits"],
      },
      email: {
        type: String,
        trim: true,
        lowercase: true,
        match: [/^\S+@\S+\.\S+$/, "Enter a valid email address"],
      },
      relationship: {
        type: String,
        enum: ["Father", "Mother", "Guardian"],
      },
      phoneVerified: { type: Boolean, default: false },
    },

    parentUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    // ── Enrolled courses ──────────────────────────────────────
    courses: [
      {
        title:    String,
        code:     String,
        faculty:  String,
        semester: String,
        progress: { type: Number, default: 0 },
      },
    ],

    status: {
      type: String,
      enum: ["Active", "Inactive", "Graduated"],
      default: "Active",
    },
  },
  { timestamps: true }
);

// ─────────────────────────────────────────────────────────────
// pre('save') hook — runs before every new student is saved
// 1. Auto-generate studentId  (STU-YYYY-XXXX)
// 2. Auto-generate rollNo     (BCAFY01 format)
//    — only if rollNo is not already set manually
// ─────────────────────────────────────────────────────────────
studentSchema.pre("save", async function () {

  // ── 1. studentId ──────────────────────────────────────────
  if (!this.studentId) {
    const year   = new Date().getFullYear();
    const prefix = `STU-${year}-`;

    const countThisYear = await this.constructor.countDocuments({
      studentId: { $regex: `^${prefix}` },
    });

    this.studentId = `${prefix}${String(countThisYear + 1).padStart(4, "0")}`;
  }

  // ── 2. rollNo ─────────────────────────────────────────────
  // Skip if rollNo is already set (e.g. admin typed it manually,
  // or it was generated in a previous save).
  if (!this.rollNo && this.course && this.year) {
    // Count existing students with same course + year
    // to get the next sequence number.
    const count = await this.constructor.countDocuments({
      course: this.course,
      year:   this.year,
      rollNo: { $exists: true, $ne: null, $ne: "" },
    });

    this.rollNo = generateRollNo(this.course, this.year, count + 1);
  }
});

export default mongoose.model("Student", studentSchema);