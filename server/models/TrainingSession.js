import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// TRAINING SESSION
// visibleTo controls who sees it in their feed at all ("atss" / "all").
// registeredStudents is separate from visibility — students opt in
// with a "Register" action regardless of the visibility tier, and
// requiresRegistration gates the online link / venue details behind
// that registration (per spec's "Visible To: Registered Students").
// ─────────────────────────────────────────────────────────────
const trainingSessionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
    },
    trainer: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    date: {
      type: Date,
      required: [true, "Date is required"],
    },
    time: {
      type: String,
      trim: true,
    },
    venue: {
      type: String,
      trim: true,
    },
    onlineLink: {
      type: String,
      trim: true,
    },
    attachment: {
      // served from /uploads/placement-training-sessions/<filename>
      type: String,
      default: "",
    },
    visibleTo: {
      type: String,
      enum: ["atss", "all"],
      default: "all",
    },
    requiresRegistration: {
      type: Boolean,
      default: false,
    },
    registeredStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: "Student" }],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

trainingSessionSchema.index({ date: 1 });

const TrainingSession = mongoose.model("TrainingSession", trainingSessionSchema);
export default TrainingSession;
