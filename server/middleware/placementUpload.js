import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const makeUploadDir = (folder) => {
  const dir = path.join(__dirname, `../uploads/${folder}`);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
};

const IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const DOC_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const IMAGE_MAX_SIZE = 3 * 1024 * 1024; // 3 MB
const DOC_MAX_SIZE = 5 * 1024 * 1024; // 5 MB

const buildUploader = (folder, allowedTypes, maxSize) => {
  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, makeUploadDir(folder)),
    filename: (req, file, cb) => {
      const safeName = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, "_");
      cb(null, `${Date.now()}-${safeName}`);
    },
  });

  const fileFilter = (req, file, cb) => {
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error("Unsupported file type for this upload"));
    }
    cb(null, true);
  };

  return multer({ storage, fileFilter, limits: { fileSize: maxSize } });
};

// ── Sheet uploader for Statistics/Growth (memory storage, xlsx+csv) ──
const SHEET_TYPES = [
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
  "text/csv",
  "application/vnd.ms-excel", // some browsers report .csv as this
];
const SHEET_MAX_SIZE = 5 * 1024 * 1024; // 5 MB

export const placementSheetUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    const isCsvExt = file.originalname.toLowerCase().endsWith(".csv");
    const isXlsxExt = file.originalname.toLowerCase().endsWith(".xlsx");
    if (!SHEET_TYPES.includes(file.mimetype) && !isCsvExt && !isXlsxExt) {
      return cb(new Error("Only .xlsx or .csv files are allowed"));
    }
    cb(null, true);
  },
  limits: { fileSize: SHEET_MAX_SIZE },
});

// ── Named uploaders used across the Placement module ────────────
export const companyLogoUpload = buildUploader("placement-logos", IMAGE_TYPES, IMAGE_MAX_SIZE);
export const studentPhotoUpload = buildUploader("placement-student-photos", IMAGE_TYPES, IMAGE_MAX_SIZE);
export const offerLetterUpload = buildUploader("placement-offer-letters", DOC_TYPES, DOC_MAX_SIZE);

// ── Interview Resources: PDF, PPT, notes (doc), or video file ────
const INTERVIEW_RESOURCE_TYPES = [
  ...DOC_TYPES,
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "video/mp4",
  "video/quicktime",
  "video/webm",
];
const VIDEO_MAX_SIZE = 50 * 1024 * 1024; // 50 MB — generous enough for short prep clips
export const interviewResourceUpload = buildUploader("placement-interview-resources", INTERVIEW_RESOURCE_TYPES, VIDEO_MAX_SIZE);

// ── Career Roadmaps: PDF only ─────────────────────────────────────
export const roadmapPdfUpload = buildUploader("placement-roadmaps", ["application/pdf"], DOC_MAX_SIZE);

// ── Company Notices: PDF/DOC/image attachment ─────────────────────
export const companyNoticeUpload = buildUploader(
  "placement-company-notices",
  [...DOC_TYPES, ...IMAGE_TYPES],
  DOC_MAX_SIZE
);

// ── Resume Builder: profile photo ─────────────────────────────────
export const resumePhotoUpload = buildUploader("resume-photos", IMAGE_TYPES, IMAGE_MAX_SIZE);

// ── Training Sessions: attachment (PDF/PPT/doc/image) ─────────────
export const trainingSessionUpload = buildUploader(
  "placement-training-sessions",
  [...DOC_TYPES, ...IMAGE_TYPES, "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation"],
  DOC_MAX_SIZE
);
