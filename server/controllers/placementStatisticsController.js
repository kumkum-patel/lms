import ExcelJS from "exceljs";
import PlacementStatistics from "../models/PlacementStatistics.js";
import { pushPlacementNotification } from "./placementNotificationController.js";

// ─────────────────────────────────────────────────────────────
// Expected columns (row 1 = header, data starts row 2):
// Year | Students Eligible | Students Placed | Highest Package | Average Package | Placement %
// Placement % is recalculated server-side if left blank so a
// TPO's manual arithmetic slip can't silently skew the chart.
// ─────────────────────────────────────────────────────────────

const loadWorkbookFromBuffer = async (file) => {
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

// ── GET /api/placement/statistics ───────────────────────────────
export const getPlacementStatistics = async (req, res) => {
  try {
    const stats = await PlacementStatistics.find({}).sort({ year: 1 });
    res.json({ success: true, count: stats.length, data: stats });
  } catch (err) {
    console.error("GET PLACEMENT STATISTICS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching placement statistics" });
  }
};

// ── POST /api/placement/statistics/upload ───────────────────────
// Upserts by year — re-uploading a sheet that includes an existing
// year replaces that year's row rather than duplicating it.
export const uploadPlacementStatistics = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }

    const sheet = await loadWorkbookFromBuffer(req.file);
    if (!sheet) {
      return res.status(400).json({ success: false, message: "The uploaded file has no sheets" });
    }

    const results = [];
    let upserted = 0;
    let failed = 0;

    for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
      const row = sheet.getRow(rowNumber);
      const isBlank = row.values.every((v) => v === null || v === undefined || v === "");
      if (isBlank) continue;

      const get = (col) => {
        const cell = row.getCell(col);
        return cell.value === null || cell.value === undefined ? "" : String(cell.value).trim();
      };

      const year = get(1);
      const eligible = Number(get(2)) || 0;
      const placed = Number(get(3)) || 0;
      const highest = Number(get(4)) || 0;
      const average = Number(get(5)) || 0;
      let percent = get(6) ? Number(get(6)) : null;

      if (!year) {
        results.push({ row: `Row ${rowNumber}`, status: "failed", message: "Year is required" });
        failed++;
        continue;
      }

      if (percent === null || Number.isNaN(percent)) {
        percent = eligible > 0 ? Math.round((placed / eligible) * 10000) / 100 : 0;
      }

      try {
        await PlacementStatistics.findOneAndUpdate(
          { year },
          {
            year,
            studentsEligible: eligible,
            studentsPlaced: placed,
            highestPackage: highest,
            averagePackage: average,
            placementPercent: percent,
            sourceFileName: req.file.originalname,
            uploadedBy: req.user.id,
          },
          { upsert: true, new: true }
        );
        results.push({ row: `Row ${rowNumber}`, year, status: "success" });
        upserted++;
      } catch (rowErr) {
        results.push({ row: `Row ${rowNumber}`, year, status: "failed", message: rowErr.message });
        failed++;
      }
    }

    res.json({
      success: true,
      message: `Processed ${upserted + failed} row(s): ${upserted} saved, ${failed} failed`,
      upserted,
      failed,
      results,
    });

    if (upserted > 0) {
      pushPlacementNotification({
        type: "stats_updated",
        title: "Placement statistics updated",
        message: "New placement statistics have been published.",
        linkTo: "/placement/dashboard",
        audience: "all",
        createdBy: req.user.id,
      }).catch((e) => console.error("Notify stats upload failed:", e));
    }
  } catch (err) {
    console.error("UPLOAD PLACEMENT STATISTICS ERROR:", err);
    res.status(500).json({ success: false, message: err.message || "Server error processing file" });
  }
};

// ── DELETE /api/placement/statistics/:year ──────────────────────
export const deletePlacementStatisticsYear = async (req, res) => {
  try {
    const deleted = await PlacementStatistics.findOneAndDelete({ year: req.params.year });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "No statistics found for that year" });
    }
    res.json({ success: true, message: `Statistics for ${req.params.year} deleted` });
  } catch (err) {
    console.error("DELETE PLACEMENT STATISTICS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error deleting statistics" });
  }
};

// ── GET /api/placement/statistics/template ───────────────────────
// Blank .xlsx with correct headers, matching the bookController pattern.
export const downloadStatisticsTemplate = async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Placement Statistics");
    sheet.columns = [
      { header: "Year *", key: "year", width: 14 },
      { header: "Students Eligible *", key: "eligible", width: 18 },
      { header: "Students Placed *", key: "placed", width: 18 },
      { header: "Highest Package", key: "highest", width: 16 },
      { header: "Average Package", key: "average", width: 16 },
      { header: "Placement % (optional)", key: "percent", width: 20 },
    ];
    sheet.getRow(1).font = { bold: true };
    sheet.addRow({ year: "2025-26", eligible: 300, placed: 240, highest: 42, average: 6.5, percent: "" });

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", "attachment; filename=placement-statistics-template.xlsx");
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error("DOWNLOAD STATISTICS TEMPLATE ERROR:", err);
    res.status(500).json({ success: false, message: "Server error generating template" });
  }
};
