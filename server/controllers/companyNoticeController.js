import CompanyNotice from "../models/CompanyNotice.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { pushPlacementNotification } from "./placementNotificationController.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const deleteFile = (relativePath) => {
  if (!relativePath) return;
  fs.unlink(path.join(__dirname, "..", relativePath), () => {});
};

// ── GET /api/placement/company-notices ───────────────────────────
export const getCompanyNotices = async (req, res) => {
  try {
    const { noticeType, search } = req.query;
    const filter = {};
    if (noticeType) filter.noticeType = noticeType;
    if (search) filter.title = { $regex: search, $options: "i" };

    const notices = await CompanyNotice.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, count: notices.length, data: notices });
  } catch (err) {
    console.error("GET COMPANY NOTICES ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching company notices" });
  }
};

// ── POST /api/placement/company-notices ──────────────────────────
export const createCompanyNotice = async (req, res) => {
  try {
    const { title, noticeType, description, companyName, eventDate } = req.body;
    if (!title || !noticeType) {
      return res.status(400).json({ success: false, message: "title and noticeType are required" });
    }

    const notice = await CompanyNotice.create({
      title,
      noticeType,
      description,
      companyName,
      eventDate,
      attachment: req.file ? `/uploads/placement-company-notices/${req.file.filename}` : "",
      postedBy: req.user.id,
    });

    await pushPlacementNotification({
      type: "company_notice",
      title: notice.title,
      message: notice.companyName ? `${notice.companyName} — ${notice.noticeType.replace(/_/g, " ")}` : undefined,
      linkTo: "/placement/company-notices",
      audience: "all",
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, message: "Notice posted", data: notice });
  } catch (err) {
    console.error("CREATE COMPANY NOTICE ERROR:", err);
    res.status(500).json({ success: false, message: "Server error creating notice" });
  }
};

// ── DELETE /api/placement/company-notices/:id ────────────────────
export const deleteCompanyNotice = async (req, res) => {
  try {
    const notice = await CompanyNotice.findById(req.params.id);
    if (!notice) {
      return res.status(404).json({ success: false, message: "Notice not found" });
    }
    deleteFile(notice.attachment);
    await notice.deleteOne();
    res.json({ success: true, message: "Notice deleted" });
  } catch (err) {
    console.error("DELETE COMPANY NOTICE ERROR:", err);
    res.status(500).json({ success: false, message: "Server error deleting notice" });
  }
};
