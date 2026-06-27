import multer from "multer";

// ─────────────────────────────────────────────────────────────
// MARKS UPLOAD MIDDLEWARE
// Accepts .xlsx/.xls/.csv only, max 5MB. Uses memory storage
// since the file is parsed immediately and never needs to persist
// on disk — unlike admission documents, there's nothing to "keep".
// ─────────────────────────────────────────────────────────────
const ALLOWED_TYPES = [
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
  "application/vnd.ms-excel", // .xls
  "text/csv",
  "application/csv",
];

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_TYPES.includes(file.mimetype)) {
    return cb(new Error("Only .xlsx, .xls, or .csv files are allowed"));
  }
  cb(null, true);
};

const marksUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: MAX_SIZE },
});

export default marksUpload;
