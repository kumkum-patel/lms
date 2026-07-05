import mongoose from "mongoose";

const librarianSchema = new mongoose.Schema(
  {
    // ── Relationship ─────────────────────────────────────────
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // one profile per user
    },

    // ── Identity ───────────────────────────────────────────────
    phone: {
      type: String,
      trim: true,
    },
    employeeId: {
      type: String,
      trim: true,
    },
    department: {
      type: String,
      default: "Library",
    },

    // ── Stats (denormalized counters, optional convenience) ────
    booksIssuedHandled: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Librarian", librarianSchema);