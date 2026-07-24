import express from "express";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import { parseQuestionsFromText } from "../utils/parseQuestionsFromText.js";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import { createRequire } from "module";         // ← ADD THIS
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const { getDocument, GlobalWorkerOptions } = pdfjsLib;

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

// ✅ Finds pdfjs-dist wherever Node actually installed it (works on Windows too)
const require = createRequire(import.meta.url);
const pkgDir  = path.dirname(require.resolve("pdfjs-dist/package.json"));
const workerPath = path.join(pkgDir, "legacy", "build", "pdf.worker.mjs");
GlobalWorkerOptions.workerSrc = `file:///${workerPath.replace(/\\/g, "/")}`;

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      return cb(new Error("Only PDF files are allowed"));
    }
    cb(null, true);
  },
});

// ─────────────────────────────────────────────────────────────
// Helper: extract all text from a PDF buffer using pdfjs-dist
// ─────────────────────────────────────────────────────────────
async function extractTextFromPdfBuffer(buffer) {
  const uint8Array = new Uint8Array(buffer);

  const loadingTask = getDocument({
    data: uint8Array,
    useWorkerFetch: false,
    isEvalSupported: false,
    useSystemFonts: true,
  });

  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;
  const pageTexts = [];

  for (let i = 1; i <= numPages; i++) {
    const page = await pdfDoc.getPage(i);
    const textContent = await page.getTextContent();

    // Join text items, preserving newlines between blocks
    const pageText = textContent.items
      .map((item) => ("str" in item ? item.str : ""))
      .join("\n");

    pageTexts.push(pageText);
  }

  return pageTexts.join("\n");
}

// ─────────────────────────────────────────────────────────────
// POST /api/exam/parse-pdf
// ─────────────────────────────────────────────────────────────
router.post("/parse-pdf", protect, authorizeRoles("faculty", "admin"), upload.single("pdf"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No PDF file uploaded" });
    }

    const rawText = await extractTextFromPdfBuffer(req.file.buffer);

    if (!rawText.trim()) {
      return res.status(400).json({
        success: false,
        message:
          "Could not extract any text from this PDF. It may be a scanned image — please use a text-based PDF.",
      });
    }

    const { questions, errors } = parseQuestionsFromText(rawText);

    if (questions.length === 0) {
      return res.status(400).json({
        success: false,
        message:
          "No questions could be detected. Make sure the PDF follows the required format (Q1. ... A) ... Answer: ...).",
        rawTextPreview: rawText.slice(0, 800), // helps faculty debug format issues
      });
    }

    return res.status(200).json({
      success: true,
      message: `Extracted ${questions.length} question${questions.length > 1 ? "s" : ""} from PDF`,
      questions,
      errors,
      totalDetected: questions.length,
      totalMarks: questions.reduce((sum, q) => sum + (q.marks || 1), 0),
    });

  } catch (err) {
    console.error("PDF PARSE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: err.message || "Failed to parse PDF",
    });
  }
});

export default router;