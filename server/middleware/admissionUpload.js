import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPLOAD_DIR = path.join(__dirname, "../uploads/admission-documents");

// Ensure the target folder exists (multer won't create it automatically)
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// ─────────────────────────────────────────────────────────────
// VALIDATION RULES
// ─────────────────────────────────────────────────────────────
// photo / signature  → images only,            max 2 MB
// aadhaarCard / marksheet / leavingCertificate / migrationCertificate
//                    → images or PDF,           max 5 MB
// ─────────────────────────────────────────────────────────────
const IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png"];
const DOC_TYPES = [...IMAGE_TYPES, "application/pdf"];

const IMAGE_ONLY_FIELDS = ["photo", "signature"];
const DOC_FIELDS = [
  "aadhaarCard",
  "marksheet",
  "leavingCertificate",
  "migrationCertificate",
];

const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2 MB
const MAX_DOC_SIZE = 5 * 1024 * 1024; // 5 MB

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, "_");
    cb(null, `${Date.now()}-${file.fieldname}-${safeName}`);
  },
});

const fileFilter = (req, file, cb) => {
  const isImageField = IMAGE_ONLY_FIELDS.includes(file.fieldname);
  const isDocField = DOC_FIELDS.includes(file.fieldname);

  if (!isImageField && !isDocField) {
    return cb(new Error(`Unexpected upload field: ${file.fieldname}`));
  }

  const allowedTypes = isImageField ? IMAGE_TYPES : DOC_TYPES;

  if (!allowedTypes.includes(file.mimetype)) {
    const allowedDesc = isImageField ? "JPG or PNG images" : "JPG, PNG, or PDF files";
    return cb(new Error(`${file.fieldname}: only ${allowedDesc} are allowed`));
  }

  cb(null, true);
};

// Multer's `limits.fileSize` applies one size to all files in a request,
// so we set it to the larger threshold (5MB) and enforce the stricter
// 2MB image limit manually in the controller after upload.
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_DOC_SIZE },
});

export const admissionDocumentFields = [
  { name: "photo", maxCount: 1 },
  { name: "signature", maxCount: 1 },
  { name: "aadhaarCard", maxCount: 1 },
  { name: "marksheet", maxCount: 1 },
  { name: "leavingCertificate", maxCount: 1 },
  { name: "migrationCertificate", maxCount: 1 },
];

export const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE;
export const MAX_DOC_SIZE_BYTES = MAX_DOC_SIZE;
export const IMAGE_ONLY_UPLOAD_FIELDS = IMAGE_ONLY_FIELDS;

export default upload;
