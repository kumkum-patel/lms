import mongoose from "mongoose";

// ── Links a faculty member to a specific subject ──────────────
// Admin assigns: Faculty X → teaches Subject Y in Course Z
const subjectAssignmentSchema = new mongoose.Schema(
  {
    facultyId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "Faculty",
      required: true,
    },
    subjectId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "Subject",
      required: true,
    },
    // Denormalized for easy display (no deep populate needed)
    facultyName: { type: String },
    subjectName: { type: String },
    course:      { type: String },   // e.g. "BCA"
    year:        { type: String },   // e.g. "First Year"
    semester:    { type: String },   // e.g. "Semester 1"

    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  "User",
    },
  },
  { timestamps: true }
);

// One faculty can teach same subject only once
subjectAssignmentSchema.index(
  { facultyId: 1, subjectId: 1 },
  { unique: true }
);

export default mongoose.model("SubjectAssignment", subjectAssignmentSchema);