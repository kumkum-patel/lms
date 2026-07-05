import multer from "multer";

// ─────────────────────────────────────────────────────────────
// Excel files only (.xlsx) — parsed in memory then discarded,
// so no disk storage needed (unlike book covers/author photos
// which persist as served files).
// ─────────────────────────────────────────────────────────────
const ALLOWED_TYPES = [
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_TYPES.includes(file.mimetype)) {
    return cb(new Error("Only .xlsx Excel files are allowed"));
  }
  cb(null, true);
};

const excelUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_SIZE },
});

export default excelUpload;