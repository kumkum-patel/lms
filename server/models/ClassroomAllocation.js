import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// CLASSROOM ALLOCATION
// Deliberately its own model rather than an ExamDocument — this
// data (room, building, floor, seat range, invigilator, exam date
// & time) is genuinely structured, and the spec's own student-
// facing requirement ("students should easily find Room Number /
// Building / Floor / Exam Date / Exam Time") points at exact-value
// lookups, not "open this PDF and read it yourself". An admin CAN
// still separately upload a general "Classroom Allocation" PDF
// notice via ExamDocument if they want a human-readable poster
// version — the two aren't mutually exclusive.
// ─────────────────────────────────────────────────────────────
const classroomAllocationSchema = new mongoose.Schema(
  {
    // Free-text exam/session label, matching the convention already
    // used for ExamDocument.examType (no rigid enum in the spec).
    examType: { type: String, required: true, trim: true },

    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
    semesterId: { type: mongoose.Schema.Types.ObjectId, ref: "Semester", required: true },
    section: { type: String, trim: true }, // "division" — see ExamDocument's design note

    classroomNumber: { type: String, required: true, trim: true },
    building: { type: String, trim: true },
    floor: { type: String, trim: true },
    seatNumbers: { type: String, trim: true }, // e.g. "1-40" or "A1-A20"

    invigilator: { type: mongoose.Schema.Types.ObjectId, ref: "Faculty" },
    remarks: { type: String, default: "" },

    examDate: { type: Date, required: true },
    examTime: { type: String, trim: true }, // e.g. "10:00 AM - 1:00 PM" — free text, no rigid time-range type needed

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

classroomAllocationSchema.index({ departmentId: 1, semesterId: 1, examDate: 1 });

export default mongoose.model("ClassroomAllocation", classroomAllocationSchema);
