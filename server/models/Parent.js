import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// PARENT
// A parent's account profile. Supports multiple children under
// one parent login (siblings both enrolled), even though the
// typical case from the admission flow is exactly one.
// ─────────────────────────────────────────────────────────────
const parentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // one profile per user
    },

    phone: {
      type: String,
      trim: true,
    },

    relationship: {
      type: String,
      enum: ["Father", "Mother", "Guardian"],
    },

    // ── Children linked to this parent account ───────────────
    children: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Student",
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model("Parent", parentSchema);
