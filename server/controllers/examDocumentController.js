import fs from "fs";
import path from "path";
import ExamDocument, { DOCUMENT_TYPES, VISIBILITY_OPTIONS } from "../models/ExamDocument.js";
import { UPLOAD_DIR, MAX_SIZE_MB, ALLOWED_EXTENSIONS } from "../middleware/examDocumentUpload.js";

// ─────────────────────────────────────────────────────────────
// GET /api/exam-documents/config
// Small helper endpoint so the frontend upload form can render
// its dropdowns from the same source of truth as the backend
// validation, instead of hardcoding a second copy of these lists.
// ─────────────────────────────────────────────────────────────
export const getExamDocumentConfig = (req, res) => {
  res.json({
    success: true,
    documentTypes: DOCUMENT_TYPES,
    visibilityOptions: VISIBILITY_OPTIONS,
    allowedExtensions: ALLOWED_EXTENSIONS,
    maxSizeMB: MAX_SIZE_MB,
  });
};

// ─────────────────────────────────────────────────────────────
// GET /api/exam-documents?documentType=&departmentId=&semesterId=
//                        &search=&isPinned=&isArchived=&isPublished=
//                        &page=&limit=
// Admin/Manage-Uploads listing — no visibility scoping here (that's
// the student-facing dashboard's job, a later stage); admin sees
// everything, including archived/unpublished, so they can manage it.
// ─────────────────────────────────────────────────────────────
export const listExamDocuments = async (req, res) => {
  try {
    const {
      documentType,
      departmentId,
      semesterId,
      section,
      academicYear,
      examType,
      search,
      isPinned,
      isArchived,
      isPublished,
      page = 1,
      limit = 20,
    } = req.query;

    const filter = {};
    if (documentType) filter.documentType = documentType;
    if (departmentId) filter.departmentId = departmentId;
    if (semesterId) filter.semesterId = semesterId;
    if (section) filter.section = section;
    if (academicYear) filter.academicYear = academicYear;
    if (examType) filter.examType = { $regex: examType.trim(), $options: "i" };
    if (isPinned !== undefined) filter.isPinned = isPinned === "true";
    if (isArchived !== undefined) filter.isArchived = isArchived === "true";
    if (isPublished !== undefined) filter.isPublished = isPublished === "true";
    if (search && search.trim()) {
      filter.title = { $regex: search.trim(), $options: "i" };
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));

    const [documents, total] = await Promise.all([
      ExamDocument.find(filter)
        .populate("departmentId", "name departmentCode")
        .populate("semesterId", "name")
        .populate("uploadedBy", "name email")
        .sort({ isPinned: -1, publishDate: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      ExamDocument.countDocuments(filter),
    ]);

    res.json({
      success: true,
      documents,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    console.error("LIST EXAM DOCUMENTS ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/exam-documents/:id
// ─────────────────────────────────────────────────────────────
export const getExamDocumentById = async (req, res) => {
  try {
    const doc = await ExamDocument.findById(req.params.id)
      .populate("departmentId", "name departmentCode")
      .populate("semesterId", "name")
      .populate("uploadedBy", "name email")
      .populate("selectedStudentIds", "rollNo")
      .populate("selectedTeacherIds", "department");

    if (!doc) return res.status(404).json({ success: false, message: "Document not found" });
    res.json({ success: true, document: doc });
  } catch (err) {
    console.error("GET EXAM DOCUMENT ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/exam-documents   (multipart/form-data, field: "file")
// ─────────────────────────────────────────────────────────────
export const createExamDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "A file attachment is required" });
    }

    const {
      title,
      description,
      documentType,
      examType,
      priority,
      academicYear,
      departmentId,
      semesterId,
      section,
      examStartDate,
      examEndDate,
      expiryDate,
      visibility,
      selectedStudentIds,
      selectedTeacherIds,
      isPinned,
      notifyOnPublish,
    } = req.body;

    if (!title || !title.trim()) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ success: false, message: "Title is required" });
    }
    if (!DOCUMENT_TYPES.includes(documentType)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        message: `documentType must be one of: ${DOCUMENT_TYPES.join(", ")}`,
      });
    }
    if (visibility && !VISIBILITY_OPTIONS.includes(visibility)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        message: `visibility must be one of: ${VISIBILITY_OPTIONS.join(", ")}`,
      });
    }

    // selectedStudentIds / selectedTeacherIds may arrive as a JSON string
    // (from a multipart form field) or an actual array — handle both.
    const parseIdList = (val) => {
      if (!val) return [];
      if (Array.isArray(val)) return val;
      try {
        const parsed = JSON.parse(val);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return String(val).split(",").map((v) => v.trim()).filter(Boolean);
      }
    };

    const ext = path.extname(req.file.originalname).replace(".", "").toLowerCase();

    const document = await ExamDocument.create({
      title: title.trim(),
      description: description?.trim() || "",
      documentType,
      examType: examType?.trim() || "",
      priority: ["low", "medium", "high"].includes(priority) ? priority : "medium",
      academicYear: academicYear?.trim() || "",
      departmentId: departmentId || undefined,
      semesterId: semesterId || undefined,
      section: section?.trim() || undefined,
      examStartDate: examStartDate || undefined,
      examEndDate: examEndDate || undefined,
      expiryDate: expiryDate || undefined,
      visibility: visibility || "all",
      selectedStudentIds: parseIdList(selectedStudentIds),
      selectedTeacherIds: parseIdList(selectedTeacherIds),
      fileURL: `/uploads/exam-documents/${req.file.filename}`,
      fileName: req.file.filename,
      originalFileName: req.file.originalname,
      fileType: ext,
      fileSize: req.file.size,
      uploadedBy: req.user.id,
      isPinned: isPinned === "true" || isPinned === true,
      notifyOnPublish: notifyOnPublish !== "false" && notifyOnPublish !== false,
    });

    res.status(201).json({ success: true, message: "Document uploaded", document });
  } catch (err) {
    console.error("CREATE EXAM DOCUMENT ERROR:", err);
    // Clean up the uploaded file if the DB write failed, so we don't
    // accumulate orphaned files on disk.
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/exam-documents/:id
// Metadata-only edit. Does NOT replace the file — re-upload as a
// new document if the attachment itself needs to change, so the
// download-count/history for the original stays intact.
// ─────────────────────────────────────────────────────────────
export const updateExamDocument = async (req, res) => {
  try {
    const doc = await ExamDocument.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: "Document not found" });

    const editableFields = [
      "title", "description", "documentType", "examType", "priority", "academicYear",
      "departmentId", "semesterId", "section",
      "examStartDate", "examEndDate", "expiryDate", "publishDate",
      "visibility",
    ];
    for (const field of editableFields) {
      if (req.body[field] !== undefined && req.body[field] !== "") {
        doc[field] = req.body[field];
      }
    }

    if (doc.documentType && !DOCUMENT_TYPES.includes(doc.documentType)) {
      return res.status(400).json({
        success: false,
        message: `documentType must be one of: ${DOCUMENT_TYPES.join(", ")}`,
      });
    }
    if (doc.visibility && !VISIBILITY_OPTIONS.includes(doc.visibility)) {
      return res.status(400).json({
        success: false,
        message: `visibility must be one of: ${VISIBILITY_OPTIONS.join(", ")}`,
      });
    }

    await doc.save();
    res.json({ success: true, message: "Document updated", document: doc });
  } catch (err) {
    console.error("UPDATE EXAM DOCUMENT ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// DELETE /api/exam-documents/:id
// Hard delete — removes the DB record AND the file from disk.
// ─────────────────────────────────────────────────────────────
export const deleteExamDocument = async (req, res) => {
  try {
    const doc = await ExamDocument.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: "Document not found" });

    const filePath = path.join(UPLOAD_DIR, doc.fileName);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await doc.deleteOne();
    res.json({ success: true, message: "Document deleted" });
  } catch (err) {
    console.error("DELETE EXAM DOCUMENT ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// Toggle endpoints — archive/unarchive, publish/unpublish, pin/unpin
// ─────────────────────────────────────────────────────────────
const toggleField = (field) => async (req, res) => {
  try {
    const doc = await ExamDocument.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: "Document not found" });

    doc[field] = req.body.value !== undefined ? !!req.body.value : !doc[field];
    await doc.save();

    res.json({ success: true, message: `Document ${field} set to ${doc[field]}`, document: doc });
  } catch (err) {
    console.error(`TOGGLE ${field.toUpperCase()} ERROR:`, err);
    res.status(500).json({ success: false, message: err.message });
  }
};

export const toggleArchive = toggleField("isArchived");
export const togglePublish = toggleField("isPublished");
export const togglePin = toggleField("isPinned");

// ─────────────────────────────────────────────────────────────
// GET /api/exam-documents/:id/download
// Increments the download counter, then redirects to the static
// file URL. (A redirect, not a stream — the file is already
// publicly served under /uploads/, so this just adds tracking
// on top without duplicating express.static's job.)
// ─────────────────────────────────────────────────────────────
export const downloadExamDocument = async (req, res) => {
  try {
    const doc = await ExamDocument.findByIdAndUpdate(
      req.params.id,
      { $inc: { downloadCount: 1 } },
      { new: true }
    );
    if (!doc) return res.status(404).json({ success: false, message: "Document not found" });

    res.redirect(doc.fileURL);
  } catch (err) {
    console.error("DOWNLOAD EXAM DOCUMENT ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};
