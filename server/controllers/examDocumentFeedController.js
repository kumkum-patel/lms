import ExamDocument from "../models/ExamDocument.js";
import ExamDocumentRead from "../models/ExamDocumentRead.js";
import {
  getRequesterProfile,
  buildVisibilityFilter,
  isDocumentVisibleToProfile,
} from "../utils/examDocumentScope.js";

// ─────────────────────────────────────────────────────────────
// GET /api/exam-documents/feed?documentType=&search=&page=&limit=
// The "Live Feed" — pinned first, then newest first. Scoped to
// exactly what this student/faculty member is allowed to see.
//
// Known limitation: the Mongo-level filter is a slight superset
// for faculty (department-name matching needs a JS-side check —
// see utils/examDocumentScope.js), so isDocumentVisibleToProfile
// is applied as the final, authoritative gate below. This means a
// faculty member's returned page may occasionally come back
// slightly under the requested `limit` rather than exactly full —
// a real tradeoff for correctness-over-pagination-precision, not
// a bug to silently ignore.
// ─────────────────────────────────────────────────────────────
export const getExamDocumentFeed = async (req, res) => {
  try {
    const profile = await getRequesterProfile(req);
    if (!profile) {
      return res.status(403).json({
        success: false,
        message: "No student/faculty profile found for your account.",
      });
    }

    const {
      documentType, documentTypes, search, examType, month, academicYear,
      page = 1, limit = 15,
    } = req.query;

    const baseFilter = {
      isPublished: true,
      isArchived: false,
      $and: [
        { $or: [{ expiryDate: null }, { expiryDate: { $exists: false } }, { expiryDate: { $gte: new Date() } }] },
      ],
      ...buildVisibilityFilter(profile),
    };
    if (documentType) baseFilter.documentType = documentType;
    else if (documentTypes) {
      const typeList = documentTypes.split(",").map((t) => t.trim()).filter(Boolean);
      if (typeList.length > 0) baseFilter.documentType = { $in: typeList };
    }
    if (search && search.trim()) baseFilter.title = { $regex: search.trim(), $options: "i" };
    if (examType && examType.trim()) baseFilter.examType = { $regex: examType.trim(), $options: "i" };
    if (academicYear && academicYear.trim()) baseFilter.academicYear = academicYear.trim();
    // month is "YYYY-MM" — filter publishDate within that calendar month
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      const [y, m] = month.split("-").map(Number);
      const start = new Date(y, m - 1, 1);
      const end = new Date(y, m, 1);
      baseFilter.publishDate = { $gte: start, $lt: end };
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));

    const candidates = await ExamDocument.find(baseFilter)
      .populate("departmentId", "name departmentCode")
      .populate("semesterId", "name")
      .populate("uploadedBy", "name")
      .sort({ isPinned: -1, publishDate: -1 })
      .lean();

    // Build the departmentId -> name map faculty-scope checks need.
    const departmentNameById = new Map(
      candidates.filter((d) => d.departmentId).map((d) => [d.departmentId._id.toString(), d.departmentId.name])
    );

    const visible = candidates.filter((doc) => isDocumentVisibleToProfile(doc, profile, departmentNameById));

    const total = visible.length;
    const pageItems = visible.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    // Read state is computed against the FULL visible set (not just this
    // page) so unreadCount is accurate regardless of which page is open.
    const allVisibleIds = visible.map((d) => d._id);
    const reads = await ExamDocumentRead.find({ userId: req.user.id, documentId: { $in: allVisibleIds } })
      .select("documentId")
      .lean();
    const readSet = new Set(reads.map((r) => r.documentId.toString()));

    const withReadFlag = pageItems.map((doc) => ({ ...doc, isRead: readSet.has(doc._id.toString()) }));

    res.json({
      success: true,
      documents: withReadFlag,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
      unreadCount: visible.filter((d) => !readSet.has(d._id.toString())).length,
    });
  } catch (err) {
    console.error("GET EXAM DOCUMENT FEED ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/exam-documents/download-center
// Groups the latest few visible documents per category, per the
// spec's Download Center list. Two of the spec's named categories
// don't map onto a distinct DOCUMENT_TYPES value 1:1:
//   • "Practical Schedule" → reuses the "Practical Exam" type
//     (there's no separate schedule-vs-exam distinction stored)
//   • "Question Pattern"  → its own real DOCUMENT_TYPES entry
//     (added in this stage since nothing covered it before)
// ─────────────────────────────────────────────────────────────
const DOWNLOAD_CATEGORIES = [
  { key: "timetable", label: "Timetable", types: ["SPPU Timetable", "Internal Timetable", "Practical Exam", "Prelim Exam", "Unit Test 1", "Unit Test 2"] },
  { key: "roll_number_sheet", label: "Roll Number Sheet", types: ["Roll Number Sheet"] },
  { key: "hall_ticket", label: "Hall Ticket", types: ["Hall Ticket"] },
  { key: "circulars", label: "Circulars", types: ["Exam Circular"] },
  { key: "notice", label: "Notice", types: ["General Notice", "Important Notice"] },
  { key: "assignment", label: "Assignment", types: ["Assignment Submission"] },
  { key: "practical_schedule", label: "Practical Schedule", types: ["Practical Exam"] },
  { key: "question_pattern", label: "Question Pattern", types: ["Question Pattern"] },
];

export const getDownloadCenter = async (req, res) => {
  try {
    const profile = await getRequesterProfile(req);
    if (!profile) {
      return res.status(403).json({ success: false, message: "No student/faculty profile found." });
    }

    const notExpired = { $or: [{ expiryDate: null }, { expiryDate: { $exists: false } }, { expiryDate: { $gte: new Date() } }] };
    const baseFilter = {
      isPublished: true,
      isArchived: false,
      $and: [notExpired],
      ...buildVisibilityFilter(profile),
    };

    // Fetch everything relevant once, then bucket in JS — cheaper than
    // one query per category, and keeps the visibility post-filter
    // (isDocumentVisibleToProfile) applied exactly once, consistently.
    const allTypes = [...new Set(DOWNLOAD_CATEGORIES.flatMap((c) => c.types))];
    const candidates = await ExamDocument.find({ ...baseFilter, documentType: { $in: allTypes } })
      .populate("departmentId", "name")
      .populate("semesterId", "name")
      .populate("uploadedBy", "name")
      .sort({ publishDate: -1 })
      .lean();

    const departmentNameById = new Map(
      candidates.filter((d) => d.departmentId).map((d) => [d.departmentId._id.toString(), d.departmentId.name])
    );
    const visible = candidates.filter((doc) => isDocumentVisibleToProfile(doc, profile, departmentNameById));

    const categories = DOWNLOAD_CATEGORIES.map((cat) => {
      const items = visible.filter((d) => cat.types.includes(d.documentType));
      return {
        key: cat.key,
        label: cat.label,
        totalCount: items.length,
        latest: items.slice(0, 3),
      };
    });

    res.json({ success: true, categories });
  } catch (err) {
    console.error("GET DOWNLOAD CENTER ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};


export const markDocumentRead = async (req, res) => {
  try {
    await ExamDocumentRead.updateOne(
      { userId: req.user.id, documentId: req.params.id },
      { $setOnInsert: { userId: req.user.id, documentId: req.params.id, readAt: new Date() } },
      { upsert: true }
    );
    res.json({ success: true });
  } catch (err) {
    console.error("MARK DOCUMENT READ ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/exam-documents/:id/access-download
// Visibility-checked download for student/faculty — separate from
// the admin-only /:id/download route so the admin path (which
// intentionally bypasses visibility checks, since admins manage
// everything) is never touched by this access-control logic.
// Marks the document read and increments the download counter.
// ─────────────────────────────────────────────────────────────
export const accessDownloadExamDocument = async (req, res) => {
  try {
    const profile = await getRequesterProfile(req);
    if (!profile) {
      return res.status(403).json({ success: false, message: "No student/faculty profile found." });
    }

    const doc = await ExamDocument.findById(req.params.id).populate("departmentId", "name");
    if (!doc || !doc.isPublished || doc.isArchived) {
      return res.status(404).json({ success: false, message: "Document not found" });
    }

    const departmentNameById = doc.departmentId
      ? new Map([[doc.departmentId._id.toString(), doc.departmentId.name]])
      : new Map();

    if (!isDocumentVisibleToProfile(doc, profile, departmentNameById)) {
      return res.status(403).json({ success: false, message: "You do not have access to this document." });
    }

    await Promise.all([
      ExamDocument.updateOne({ _id: doc._id }, { $inc: { downloadCount: 1 } }),
      ExamDocumentRead.updateOne(
        { userId: req.user.id, documentId: doc._id },
        { $setOnInsert: { userId: req.user.id, documentId: doc._id, readAt: new Date() } },
        { upsert: true }
      ),
    ]);

    res.redirect(doc.fileURL);
  } catch (err) {
    console.error("ACCESS DOWNLOAD EXAM DOCUMENT ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};
