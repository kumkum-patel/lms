import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// PTM (Parent-Teacher Meeting)
// Scheduled by a Class Teacher for their whole class. Notification
// status is tracked per-student so a teacher can see who's been
// emailed successfully vs who failed, rather than a single boolean
// for the whole meeting.
// ─────────────────────────────────────────────────────────────
const notificationStatusSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student" },
    parentEmail: { type: String },
    emailSent: { type: Boolean, default: false },
    sentAt: { type: Date },
  },
  { _id: false }
);

const ptmSchema = new mongoose.Schema(
  {
    classRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true,
      index: true,
    },

    title: {
      type: String,
      trim: true,
      default: "Parent-Teacher Meeting",
    },
    agenda: {
      type: String,
      required: [true, "Agenda is required"],
      trim: true,
    },

    meetingDate: {
      type: Date,
      required: [true, "Meeting date is required"],
    },
    meetingTime: {
      type: String, // stored as "HH:MM" display string, paired with meetingDate
      required: [true, "Meeting time is required"],
    },

    location: {
      type: String,
      trim: true,
      default: "College Campus",
    },

    scheduledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    // ── Per-student notification tracking ─────────────────────
    notifications: [notificationStatusSchema],

    status: {
      type: String,
      enum: ["SCHEDULED", "COMPLETED", "CANCELLED"],
      default: "SCHEDULED",
    },
  },
  { timestamps: true }
);

ptmSchema.index({ classRef: 1, meetingDate: -1 });

export default mongoose.model("PTM", ptmSchema);
