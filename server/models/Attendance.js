import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Student",
    required: true,
  },
  subjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Subject",
  },
  subject: {
    type: String,
    required: true,
    trim: true,
  },
  date: {
    type: String,
    required: true,
  },
  month: {
    type: String,
  },
  status: {
    type: String,
    enum: ["Present", "Absent"],
    default: "Present",
  },
  markedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
}, { timestamps: true });

// ── ADD THESE LINES HERE ─────────────────────────────────────
// Prevents duplicate: one record per student per subject per date
attendanceSchema.index(
  { studentId: 1, subject: 1, date: 1 },
  { unique: true }
);

// Fast query indexes for analytics
attendanceSchema.index({ studentId: 1, month: 1 });
attendanceSchema.index({ studentId: 1, subject: 1 });
attendanceSchema.index({ date: 1 });

// Auto-derive month from date before saving
attendanceSchema.pre("save", function (next) {
  if (this.date) {
    this.month = this.date.substring(0, 7); // "2024-06-15" → "2024-06"
  }
  next();
});
// ────────────────────────────────────────────────────────────

export default mongoose.model("Attendance", attendanceSchema);
//                                          ↑ export always last