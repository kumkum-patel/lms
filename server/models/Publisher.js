import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// PUBLISHER
// Full Publisher Management CRUD page is a separate deliverable
// per the spec — this minimal model exists now because
// Book.publisher requires it to exist.
// ─────────────────────────────────────────────────────────────
const publisherSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Publisher name is required"],
      trim: true,
    },
    address: {
      type: String,
      trim: true,
      default: "",
    },
    contact: {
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
    website: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Publisher", publisherSchema);
