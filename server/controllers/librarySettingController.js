import LibrarySetting, { getLibrarySettings } from "../models/LibrarySetting.js";

// ─────────────────────────────────────────────────────────────
// GET /api/library/settings   (Admin / Librarian — read-only for
// admin, editable only by librarian per route-level authorization)
// ─────────────────────────────────────────────────────────────
export const getSettings = async (req, res) => {
  try {
    const settings = await getLibrarySettings();
    return res.json({ success: true, settings });
  } catch (err) {
    console.error("GET SETTINGS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/library/settings   (Librarian only)
// Updates the singleton settings document. Validates ranges the
// same way the schema does, so bad input is rejected with a clear
// message instead of a raw Mongoose ValidationError.
// ─────────────────────────────────────────────────────────────
export const updateSettings = async (req, res) => {
  try {
    const {
      libraryName,
      workingHours,
      maxBooksPerStudent,
      maxBooksPerFaculty,
      borrowDurationDays,
      finePerDay,
      gracePeriodDays,
      maxFine,
    } = req.body;

    const errors = [];
    const numericFields = {
      maxBooksPerStudent, maxBooksPerFaculty, borrowDurationDays,
      finePerDay, gracePeriodDays, maxFine,
    };
    for (const [key, value] of Object.entries(numericFields)) {
      if (value !== undefined && (Number.isNaN(Number(value)) || Number(value) < 0)) {
        errors.push(`${key} must be a non-negative number`);
      }
    }
    if (maxBooksPerStudent !== undefined && Number(maxBooksPerStudent) < 1) {
      errors.push("maxBooksPerStudent must be at least 1");
    }
    if (maxBooksPerFaculty !== undefined && Number(maxBooksPerFaculty) < 1) {
      errors.push("maxBooksPerFaculty must be at least 1");
    }
    if (borrowDurationDays !== undefined && Number(borrowDurationDays) < 1) {
      errors.push("borrowDurationDays must be at least 1");
    }

    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: errors[0], errors });
    }

    let settings = await LibrarySetting.findOne();
    if (!settings) {
      settings = new LibrarySetting({});
    }

    if (libraryName !== undefined) settings.libraryName = libraryName;
    if (workingHours !== undefined) settings.workingHours = workingHours;
    if (maxBooksPerStudent !== undefined) settings.maxBooksPerStudent = Number(maxBooksPerStudent);
    if (maxBooksPerFaculty !== undefined) settings.maxBooksPerFaculty = Number(maxBooksPerFaculty);
    if (borrowDurationDays !== undefined) settings.borrowDurationDays = Number(borrowDurationDays);
    if (finePerDay !== undefined) settings.finePerDay = Number(finePerDay);
    if (gracePeriodDays !== undefined) settings.gracePeriodDays = Number(gracePeriodDays);
    if (maxFine !== undefined) settings.maxFine = Number(maxFine);

    await settings.save();

    return res.json({ success: true, message: "Library settings updated", settings });
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error("UPDATE SETTINGS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};