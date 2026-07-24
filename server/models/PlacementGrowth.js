import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// PLACEMENT GROWTH
// Per spec this is NEVER manually entered — TPO uploads an Excel/CSV
// sheet and the system derives the graph from it. There's exactly
// one active growth dataset at a time (Upload/Replace/Delete/View/
// Download), so this is effectively a singleton collection: a new
// upload overwrites `dataPoints` on the existing doc rather than
// creating a parallel one. The original file is kept on disk so
// "Download" can return exactly what was uploaded, not a
// regenerated approximation.
// ─────────────────────────────────────────────────────────────
const placementGrowthSchema = new mongoose.Schema(
  {
    dataPoints: [
      {
        label: { type: String, required: true, trim: true }, // e.g. year or month
        value: { type: Number, required: true },
        _id: false,
      },
    ],
    originalFileName: {
      type: String,
      trim: true,
    },
    storedFilePath: {
      // relative path under /uploads/placement-growth/, served for "Download"
      type: String,
      trim: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

const PlacementGrowth = mongoose.model("PlacementGrowth", placementGrowthSchema);
export default PlacementGrowth;
