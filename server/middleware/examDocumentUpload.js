import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ─────────────────────────────────────────────────────────────
// Exam documents (timetables, notices, roll number sheets, etc)
// persist to disk under server/uploads/exam-documents/, served
// statically the same way server/uploads/ already is (see
// server.js). Configurable via EXAM_DOCUMENT_MAX_SIZE_MB env var,
// defaulting to 20 MB — these are often scanned PDFs/Excel sheets,
// larger than typical profile-photo-style uploads elsewhere in
// this project.
// ─────────────────────────────────────────────────────────────
const UPLOAD_DIR = path.join(__dirname, "../uploads/exam-documents");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const MAX_SIZE_MB = Number(process.env.EXAM_DOCUMENT_MAX_SIZE_MB) > 0
  ? Number(process.env.EXAM_DOCUMENT_MAX_SIZE_MB)
  : 20;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

const ALLOWED_EXTENSIONS = [
  ".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png", ".xls", ".xlsx", ".csv", ".zip",
];

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const safeBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 50);
    cb(null, `${Date.now()}-${safeBase}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return cb(
      new Error(`File type not allowed. Accepted types: ${ALLOWED_EXTENSIONS.join(", ")}`)
    );
  }
  cb(null, true);
};

const examDocumentUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_SIZE_BYTES },
});

export { UPLOAD_DIR, MAX_SIZE_MB, ALLOWED_EXTENSIONS };
export default examDocumentUpload;
