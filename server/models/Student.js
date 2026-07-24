import mongoose from "mongoose";

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// COURSE ABBREVIATION MAP
// Used to auto-generate roll numbers like BCAFY01, MSCCSSY02
// Add new courses here as needed.
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const COURSE_ABBR = {
  "BCA":          "BCA",
  "BBA":          "BBA",
  "BBA (CA)":     "BBACA",
  "BCom (CA)":    "BCOMCA",
  "BSc (CS)":     "BSCCS",
  "BSc (AI & ML)":"BSCAI",
  "MSc (CS)":     "MSCCS",
};

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// YEAR CODE MAP
// FY = First Year, SY = Second Year, TY = Third Year
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const YEAR_CODE = {
  "First Year":  "FY",
  "Second Year": "SY",
  "Third Year":  "TY",
};

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// generateRollNo(course, year, count)
// Returns e.g. "BCAFY01", "MSCCSSY12"
// Exported so authController can use it for preview too.
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const generateRollNo = (course, year, count) => {
  const courseAbbr = COURSE_ABBR[course] || course.replace(/\s+/g, "").toUpperCase().slice(0, 6);
  const yearCode   = YEAR_CODE[year]     || year.replace(/\s+/g, "").toUpperCase().slice(0, 2);
  const seq        = String(count).padStart(2, "0");
  return `${courseAbbr}${yearCode}${seq}`;
};

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// SCHEMA
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const studentSchema = new mongoose.Schema(
  {
    // â”€â”€ Relationship â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // â”€â”€ System-generated unique identifier â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    // Format: STU-YYYY-XXXX  (kept as-is â€” internal system ID)
    studentId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },

    // â”€â”€ Identity â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

    // â”€â”€ Academic (free-text â€” kept for backward compatibility) â”€
    course:   { type: String },
    year:     { type: String },
    semester: { type: String },

    // â”€â”€ Academic (proper references) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    departmentRef: { type: mongoose.Schema.Types.ObjectId, ref: "Department" },
    yearRef:       { type: mongoose.Schema.Types.ObjectId, ref: "Year" },
    semesterRef:   { type: mongoose.Schema.Types.ObjectId, ref: "Semester" },
    classRef:      { type: mongoose.Schema.Types.ObjectId, ref: "Class", index: true },
    isAtss: { type: Boolean, default: false },

    // â”€â”€ Parent / Guardian details â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

    // â”€â”€ Enrolled courses â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// pre('save') hook â€” runs before every new student is saved
// 1. Auto-generate studentId  (STU-YYYY-XXXX)
// 2. Auto-generate rollNo     (BCAFY01 format)
//    â€” only if rollNo is not already set manually
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
studentSchema.pre("save", async function () {

  // â”€â”€ 1. studentId â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (!this.studentId) {
    const year   = new Date().getFullYear();
    const prefix = `STU-${year}-`;

    const countThisYear = await this.constructor.countDocuments({
      studentId: { $regex: `^${prefix}` },
    });

    this.studentId = `${prefix}${String(countThisYear + 1).padStart(4, "0")}`;
  }

  // â”€â”€ 2. rollNo â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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
