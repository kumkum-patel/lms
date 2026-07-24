import HiringPartner from "../models/HiringPartner.js";
import { pushPlacementNotification } from "./placementNotificationController.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const deleteFile = (relativePath) => {
  if (!relativePath) return;
  const filePath = path.join(__dirname, "..", relativePath);
  fs.unlink(filePath, () => {}); // best-effort, ignore errors
};

// ── GET /api/placement/hiring-partners ──────────────────────────
// Public-facing list (for the slideshow) filters to isActive only.
// Staff (tpo/admin/super_admin) get everything via ?all=true.
export const getHiringPartners = async (req, res) => {
  try {
    const { all, search } = req.query;
    const filter = {};

    const isStaff = req.user && ["tpo", "admin", "super_admin"].includes(req.user.role);
    if (!(all === "true" && isStaff)) {
      filter.isActive = true;
    }

    if (search) {
      filter.companyName = { $regex: search, $options: "i" };
    }

    const partners = await HiringPartner.find(filter).sort({ displayOrder: 1, createdAt: -1 });
    res.json({ success: true, count: partners.length, data: partners });
  } catch (err) {
    console.error("GET HIRING PARTNERS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching hiring partners" });
  }
};

// ── GET /api/placement/hiring-partners/:id ──────────────────────
export const getHiringPartnerById = async (req, res) => {
  try {
    const partner = await HiringPartner.findById(req.params.id);
    if (!partner) {
      return res.status(404).json({ success: false, message: "Hiring partner not found" });
    }
    res.json({ success: true, data: partner });
  } catch (err) {
    console.error("GET HIRING PARTNER ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching hiring partner" });
  }
};

// ── POST /api/placement/hiring-partners ─────────────────────────
export const createHiringPartner = async (req, res) => {
  try {
    const {
      companyName,
      website,
      description,
      industry,
      packageMin,
      packageMax,
      hiringStatus,
      priority,
      isActive,
      displayOrder,
    } = req.body;

    if (!companyName) {
      return res.status(400).json({ success: false, message: "Company name is required" });
    }

    const partner = await HiringPartner.create({
      companyName,
      website,
      description,
      industry,
      packageRange: { min: Number(packageMin) || 0, max: Number(packageMax) || 0 },
      hiringStatus,
      priority,
      isActive: isActive === undefined ? true : isActive === "true" || isActive === true,
      displayOrder: Number(displayOrder) || 0,
      logo: req.file ? `/uploads/placement-logos/${req.file.filename}` : "",
      createdBy: req.user.id,
    });

    await pushPlacementNotification({
      type: "new_company",
      title: `New hiring partner: ${partner.companyName}`,
      message: `${partner.companyName} has joined our hiring partners.`,
      linkTo: "/placement/hiring-partners",
      audience: "all",
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, message: "Hiring partner added", data: partner });
  } catch (err) {
    console.error("CREATE HIRING PARTNER ERROR:", err);
    res.status(500).json({ success: false, message: "Server error creating hiring partner" });
  }
};

// ── PUT /api/placement/hiring-partners/:id ──────────────────────
export const updateHiringPartner = async (req, res) => {
  try {
    const partner = await HiringPartner.findById(req.params.id);
    if (!partner) {
      return res.status(404).json({ success: false, message: "Hiring partner not found" });
    }

    const {
      companyName,
      website,
      description,
      industry,
      packageMin,
      packageMax,
      hiringStatus,
      priority,
      isActive,
      displayOrder,
    } = req.body;

    if (companyName !== undefined) partner.companyName = companyName;
    if (website !== undefined) partner.website = website;
    if (description !== undefined) partner.description = description;
    if (industry !== undefined) partner.industry = industry;
    if (packageMin !== undefined) partner.packageRange.min = Number(packageMin) || 0;
    if (packageMax !== undefined) partner.packageRange.max = Number(packageMax) || 0;
    if (hiringStatus !== undefined) partner.hiringStatus = hiringStatus;
    if (priority !== undefined) partner.priority = priority;
    if (isActive !== undefined) partner.isActive = isActive === "true" || isActive === true;
    if (displayOrder !== undefined) partner.displayOrder = Number(displayOrder) || 0;

    if (req.file) {
      deleteFile(partner.logo);
      partner.logo = `/uploads/placement-logos/${req.file.filename}`;
    }

    await partner.save();
    res.json({ success: true, message: "Hiring partner updated", data: partner });
  } catch (err) {
    console.error("UPDATE HIRING PARTNER ERROR:", err);
    res.status(500).json({ success: false, message: "Server error updating hiring partner" });
  }
};

// ── PATCH /api/placement/hiring-partners/:id/toggle-visibility ──
export const toggleHiringPartnerVisibility = async (req, res) => {
  try {
    const partner = await HiringPartner.findById(req.params.id);
    if (!partner) {
      return res.status(404).json({ success: false, message: "Hiring partner not found" });
    }
    partner.isActive = !partner.isActive;
    await partner.save();
    res.json({ success: true, message: `Partner ${partner.isActive ? "shown" : "hidden"}`, data: partner });
  } catch (err) {
    console.error("TOGGLE HIRING PARTNER ERROR:", err);
    res.status(500).json({ success: false, message: "Server error toggling visibility" });
  }
};

// ── PATCH /api/placement/hiring-partners/reorder ────────────────
// Body: { order: [{ id, displayOrder }, ...] }
export const reorderHiringPartners = async (req, res) => {
  try {
    const { order } = req.body;
    if (!Array.isArray(order)) {
      return res.status(400).json({ success: false, message: "order must be an array" });
    }

    await Promise.all(
      order.map(({ id, displayOrder }) =>
        HiringPartner.findByIdAndUpdate(id, { displayOrder: Number(displayOrder) || 0 })
      )
    );

    res.json({ success: true, message: "Order updated" });
  } catch (err) {
    console.error("REORDER HIRING PARTNERS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error reordering partners" });
  }
};

// ── DELETE /api/placement/hiring-partners/:id ───────────────────
export const deleteHiringPartner = async (req, res) => {
  try {
    const partner = await HiringPartner.findById(req.params.id);
    if (!partner) {
      return res.status(404).json({ success: false, message: "Hiring partner not found" });
    }
    deleteFile(partner.logo);
    await partner.deleteOne();
    res.json({ success: true, message: "Hiring partner deleted" });
  } catch (err) {
    console.error("DELETE HIRING PARTNER ERROR:", err);
    res.status(500).json({ success: false, message: "Server error deleting hiring partner" });
  }
};
