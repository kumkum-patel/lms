import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    // ── Relationship ─────────────────────────────────────────
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // ── Optional admin-specific fields ────────────────────────
    phone: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Admin", adminSchema);
