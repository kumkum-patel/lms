import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// TEACHER MESSAGE
// A direct note from a Class Teacher to one parent about one
// specific student — distinct from Announcement.js, which is a
// broadcast to many recipients by audience. This is 1-to-1.
// ─────────────────────────────────────────────────────────────
const teacherMessageSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },
    classRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
    },

    sentBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    senderName: { type: String }, // denormalized for display without a populate

    subject: {
      type: String,
      trim: true,
      default: "Message from Class Teacher",
    },
    message: {
      type: String,
      required: [true, "Message is required"],
      trim: true,
    },

    readByParent: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

teacherMessageSchema.index({ student: 1, createdAt: -1 });

export default mongoose.model("TeacherMessage", teacherMessageSchema);
