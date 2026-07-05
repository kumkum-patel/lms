import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// LIBRARY SETTING
// A singleton document (one record total) holding library-wide
// configuration. getLibrarySettings() ensures it always exists with
// sensible defaults, so Issue/Return logic never has to handle
// "what if settings don't exist yet".
// ─────────────────────────────────────────────────────────────
const librarySettingSchema = new mongoose.Schema(
  {
    libraryName: { type: String, default: "ATSS CBSCA College Library" },
    workingHours: { type: String, default: "9:00 AM - 6:00 PM" },

    maxBooksPerStudent: { type: Number, default: 3, min: 1 },
    maxBooksPerFaculty: { type: Number, default: 5, min: 1 },

    borrowDurationDays: { type: Number, default: 14, min: 1 },

    finePerDay: { type: Number, default: 5, min: 0 },
    gracePeriodDays: { type: Number, default: 0, min: 0 },
    maxFine: { type: Number, default: 500, min: 0 },
  },
  { timestamps: true }
);

const LibrarySetting = mongoose.model("LibrarySetting", librarySettingSchema);

export const getLibrarySettings = async () => {
  let settings = await LibrarySetting.findOne();
  if (!settings) {
    settings = await LibrarySetting.create({});
  }
  return settings;
};

export default LibrarySetting;