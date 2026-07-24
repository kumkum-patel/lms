import ExcelJS from "exceljs";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import PlacementGrowth from "../models/PlacementGrowth.js";
import { pushPlacementNotification } from "./placementNotificationController.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const GROWTH_DIR = path.join(__dirname, "../uploads/placement-growth");
if (!fs.existsSync(GROWTH_DIR)) fs.mkdirSync(GROWTH_DIR, { recursive: true });

const loadSheetFromBuffer = async (file) => {
  const workbook = new ExcelJS.Workbook();
  const isCsv = file.mimetype === "text/csv" || file.originalname.toLowerCase().endsWith(".csv");
  if (isCsv) {
    const { Readable } = await import("stream");
    await workbook.csv.read(Readable.from(file.buffer));
  } else {
    await workbook.xlsx.load(file.buffer);
  }
  return workbook.worksheets[0];
};

// ── GET /api/placement/growth ────────────────────────────────────
// Public-ish (any authenticated user) view — powers the growth chart.
export const getPlacementGrowth = async (req, res) => {
  try {
    const growth = await PlacementGrowth.findOne({}).sort({ createdAt: -1 });
    if (!growth) {
      return res.json({ success: true, data: null });
    }
    res.json({ success: true, data: growth });
  } catch (err) {
    console.error("GET PLACEMENT GROWTH ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching placement growth" });
  }
};

// ── POST /api/placement/growth/upload ────────────────────────────
// Reads the first two columns of the sheet as (label, value) pairs.
// Any existing dataset is fully replaced — growth data is never
// hand-edited, only ever re-derived from the latest upload.
export const uploadPlacementGrowth = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }

    const sheet = await loadSheetFromBuffer(req.file);
    if (!sheet) {
      return res.status(400).json({ success: false, message: "The uploaded file has no sheets" });
    }

    const dataPoints = [];
    for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
      const row = sheet.getRow(rowNumber);
      const isBlank = row.values.every((v) => v === null || v === undefined || v === "");
      if (isBlank) continue;

      const label = row.getCell(1).value;
      const value = row.getCell(2).value;
      if (label === null || label === undefined || value === null || value === undefined) continue;

      const numericValue = Number(value);
      if (Number.isNaN(numericValue)) continue;

      dataPoints.push({ label: String(label).trim(), value: numericValue });
    }

    if (dataPoints.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid (label, value) rows found. Expected two columns: e.g. Year, Students Placed.",
      });
    }

    // Replace: remove previous file + doc, save the new upload fresh.
    const existing = await PlacementGrowth.findOne({});
    if (existing?.storedFilePath) {
      fs.unlink(path.join(__dirname, "..", existing.storedFilePath), () => {});
    }
    if (existing) await existing.deleteOne();

    const safeName = req.file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, "_");
    const storedName = `${Date.now()}-${safeName}`;
    fs.writeFileSync(path.join(GROWTH_DIR, storedName), req.file.buffer);

    const growth = await PlacementGrowth.create({
      dataPoints,
      originalFileName: req.file.originalname,
      storedFilePath: `/uploads/placement-growth/${storedName}`,
      uploadedBy: req.user.id,
    });

    res.status(201).json({ success: true, message: "Placement growth data uploaded", data: growth });

    pushPlacementNotification({
      type: "growth_updated",
      title: "Placement growth data updated",
      message: "New placement growth figures have been published.",
      linkTo: "/placement/dashboard",
      audience: "all",
      createdBy: req.user.id,
    }).catch((e) => console.error("Notify growth upload failed:", e));
  } catch (err) {
    console.error("UPLOAD PLACEMENT GROWTH ERROR:", err);
    res.status(500).json({ success: false, message: err.message || "Server error processing file" });
  }
};

// ── DELETE /api/placement/growth ─────────────────────────────────
export const deletePlacementGrowth = async (req, res) => {
  try {
    const growth = await PlacementGrowth.findOne({});
    if (!growth) {
      return res.status(404).json({ success: false, message: "No placement growth data to delete" });
    }
    if (growth.storedFilePath) {
      fs.unlink(path.join(__dirname, "..", growth.storedFilePath), () => {});
    }
    await growth.deleteOne();
    res.json({ success: true, message: "Placement growth data deleted" });
  } catch (err) {
    console.error("DELETE PLACEMENT GROWTH ERROR:", err);
    res.status(500).json({ success: false, message: "Server error deleting placement growth" });
  }
};

// ── GET /api/placement/growth/download ───────────────────────────
// Returns the exact file the TPO uploaded.
export const downloadPlacementGrowthFile = async (req, res) => {
  try {
    const growth = await PlacementGrowth.findOne({});
    if (!growth?.storedFilePath) {
      return res.status(404).json({ success: false, message: "No placement growth file available" });
    }
    const filePath = path.join(__dirname, "..", growth.storedFilePath);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: "Stored file is missing on disk" });
    }
    res.download(filePath, growth.originalFileName || "placement-growth.xlsx");
  } catch (err) {
    console.error("DOWNLOAD PLACEMENT GROWTH ERROR:", err);
    res.status(500).json({ success: false, message: "Server error downloading file" });
  }
};
