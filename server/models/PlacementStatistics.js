import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// PLACEMENT STATISTICS
// One row per academic year, populated entirely from a TPO Excel
// upload (never manually typed field-by-field) — see spec: "TPO
// uploads Excel sheet ... Generate charts automatically."
// A fresh upload replaces the full dataset (see controller), so
// there is one authoritative row per year rather than accreting
// duplicate/edited rows over time.
// ─────────────────────────────────────────────────────────────
const placementStatisticsSchema = new mongoose.Schema(
  {
    year: {
      type: String,
      required: [true, "Year is required"],
      trim: true,
      unique: true,
      index: true,
    },
    studentsEligible: {
      type: Number,
      default: 0,
    },
    studentsPlaced: {
      type: Number,
      default: 0,
    },
    highestPackage: {
      type: Number,
      default: 0,
    },
    averagePackage: {
      type: Number,
      default: 0,
    },
    placementPercent: {
      type: Number,
      default: 0,
    },
    sourceFileName: {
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

const PlacementStatistics = mongoose.model("PlacementStatistics", placementStatisticsSchema);
export default PlacementStatistics;
