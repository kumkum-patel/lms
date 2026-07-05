import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// AUTHOR
// Full Author Management CRUD page (with photo upload, bio, etc.)
// is a separate deliverable per the spec — this minimal model exists
// now because Book.author requires it to exist.
// ─────────────────────────────────────────────────────────────
const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Author name is required"],
      trim: true,
    },
    biography: {
      type: String,
      trim: true,
      default: "",
    },
    country: {
      type: String,
      trim: true,
      default: "",
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    photo: {
      type: String, // served from /uploads/library-authors/<filename>
      default: "",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Author", authorSchema);
