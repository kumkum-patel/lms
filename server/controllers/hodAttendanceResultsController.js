import PDFDocument from "pdfkit";
import ExcelJS from "exceljs";
import Attendance from "../models/Attendance.js";
import MarksRecord from "../models/MarksRecord.js";
import { MARKS_EXAM_TYPES } from "../models/MarksRecord.js";
import { resolveScopedDepartmentIds, getScopedStudents } from "../utils/hodScope.js";

const ATTENDANCE_GROUPINGS = ["department", "semester", "subject", "teacher", "month"];

// ─────────────────────────────────────────────────────────────
// Shared: build the grouped attendance report rows.
// Returns [{ label, present, total, percent }], sorted by label.
// ─────────────────────────────────────────────────────────────
const buildAttendanceReport = async (req) => {
  const deptObjectIds = resolveScopedDepartmentIds(req);
  const groupBy = ATTENDANCE_GROUPINGS.includes(req.query.groupBy) ? req.query.groupBy : "subject";

  const students = await getScopedStudents(deptObjectIds);
  const studentIds = students.map((s) => s._id);
  const studentMap = Object.fromEntries(students.map((s) => [s._id.toString(), s]));

  const attendanceFilter = { studentId: { $in: studentIds } };
  if (req.query.month && req.query.month.trim()) {
    attendanceFilter.month = req.query.month.trim();
  }

  const records = await Attendance.find(attendanceFilter)
    .populate("markedBy", "name")
    .select("studentId subject date month status markedBy")
    .lean();

  const groups = {};
  for (const rec of records) {
    const student = studentMap[rec.studentId?.toString()];
    let label;
    switch (groupBy) {
      case "department":
        label = student?._departmentName || "Unknown";
        break;
      case "semester":
        label = student?._semesterName || "Unknown";
        break;
      case "teacher":
        label = rec.markedBy?.name || "Unassigned";
        break;
      case "month":
        label = rec.month || "Unknown";
        break;
      case "subject":
      default:
        label = rec.subject || "Unknown";
        break;
    }

    if (!groups[label]) groups[label] = { label, present: 0, total: 0 };
    groups[label].total += 1;
    if (rec.status === "Present") groups[label].present += 1;
  }

  const rows = Object.values(groups)
    .map((g) => ({ ...g, percent: g.total > 0 ? Math.round((g.present / g.total) * 100) : 0 }))
    .sort((a, b) => a.label.localeCompare(b.label));

  return { groupBy, rows, totalRecords: records.length };
};

// ─────────────────────────────────────────────────────────────
// GET /api/hod/attendance/report?departmentId=&groupBy=&month=
// groupBy: department | semester | subject | teacher | month
// ─────────────────────────────────────────────────────────────
export const getAttendanceReport = async (req, res) => {
  try {
    const report = await buildAttendanceReport(req);
    res.json({ success: true, ...report });
  } catch (err) {
    console.error("GET ATTENDANCE REPORT ERROR:", err);
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/hod/attendance/export?departmentId=&groupBy=&month=&format=pdf|excel
// ─────────────────────────────────────────────────────────────
export const exportAttendanceReport = async (req, res) => {
  try {
    const { rows, groupBy } = await buildAttendanceReport(req);
    const format = req.query.format === "excel" ? "excel" : "pdf";
    const title = `Attendance Report (${groupBy}-wise)`;

    if (format === "excel") {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet("Attendance");
      sheet.columns = [
        { header: groupBy.charAt(0).toUpperCase() + groupBy.slice(1), key: "label", width: 30 },
        { header: "Present", key: "present", width: 12 },
        { header: "Total", key: "total", width: 12 },
        { header: "Attendance %", key: "percent", width: 15 },
      ];
      rows.forEach((r) => sheet.addRow(r));
      sheet.getRow(1).font = { bold: true };

      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="attendance-${groupBy}.xlsx"`);
      await workbook.xlsx.write(res);
      return res.end();
    }

    // ── PDF ────────────────────────────────────────────────────
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="attendance-${groupBy}.pdf"`);

    const doc = new PDFDocument({ size: "A4", margin: 40 });
    doc.pipe(res);

    doc.fontSize(16).text(title, { align: "center" });
    doc.moveDown();

    const colX = [40, 300, 380, 460];
    doc.fontSize(11).font("Helvetica-Bold");
    doc.text(groupBy.charAt(0).toUpperCase() + groupBy.slice(1), colX[0], doc.y);
    doc.text("Present", colX[1], doc.y);
    doc.text("Total", colX[2], doc.y);
    doc.text("%", colX[3], doc.y);
    doc.moveDown(0.5);
    doc.font("Helvetica");

    rows.forEach((r) => {
      const y = doc.y;
      doc.text(r.label, colX[0], y, { width: 250 });
      doc.text(String(r.present), colX[1], y);
      doc.text(String(r.total), colX[2], y);
      doc.text(`${r.percent}%`, colX[3], y);
      doc.moveDown(0.5);
    });

    doc.end();
  } catch (err) {
    console.error("EXPORT ATTENDANCE REPORT ERROR:", err);
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// Shared: build the results report.
// PASS_THRESHOLD matches this project's existing convention for
// online Exams (Exam.passingMarks defaults to 40) — MarksRecord
// (offline marks) has no passingMarks field of its own, so 40%
// is used here as the equivalent default. Flagging this because
// it's an inferred convention, not something stored per-subject.
// ─────────────────────────────────────────────────────────────
const PASS_THRESHOLD_PERCENT = 40;

const buildResultsReport = async (req) => {
  const deptObjectIds = resolveScopedDepartmentIds(req);
  const examType = req.query.examType;
  if (examType && examType !== "ALL" && !MARKS_EXAM_TYPES.includes(examType)) {
    const err = new Error(`examType must be one of ALL, ${MARKS_EXAM_TYPES.join(", ")}`);
    err.statusCode = 400;
    throw err;
  }

  const students = await getScopedStudents(deptObjectIds);
  const studentIds = students.map((s) => s._id);
  const studentMap = Object.fromEntries(students.map((s) => [s._id.toString(), s]));

  const filter = { student: { $in: studentIds } };
  if (examType && examType !== "ALL") filter.examType = examType;

  const records = await MarksRecord.find(filter)
    .populate("subject", "name code")
    .select("student subject subjectName examType marksObtained totalMarks")
    .lean();

  let passCount = 0;
  let failCount = 0;
  const perStudent = {}; // studentId -> { totalPct sum, count }
  const perSubject = {}; // subjectId -> { name, records: [{studentId, pct}] }

  for (const rec of records) {
    const pct = (rec.marksObtained / rec.totalMarks) * 100;
    if (pct >= PASS_THRESHOLD_PERCENT) passCount++;
    else failCount++;

    const sid = rec.student.toString();
    if (!perStudent[sid]) perStudent[sid] = { sum: 0, count: 0 };
    perStudent[sid].sum += pct;
    perStudent[sid].count += 1;

    const subjId = rec.subject?._id?.toString() || rec.subjectName || "unknown";
    const subjName = rec.subject?.name || rec.subjectName || "Unknown Subject";
    if (!perSubject[subjId]) perSubject[subjId] = { name: subjName, records: [] };
    perSubject[subjId].records.push({ studentId: sid, pct });
  }

  // ── Department topper ───────────────────────────────────────
  let departmentTopper = null;
  let topAvg = -1;
  for (const [sid, agg] of Object.entries(perStudent)) {
    const avg = agg.sum / agg.count;
    if (avg > topAvg) {
      topAvg = avg;
      const student = studentMap[sid];
      departmentTopper = {
        studentId: sid,
        name: student?._userName || "Unknown",
        rollNo: student?.rollNo || "—",
        avgPercent: Math.round(avg),
      };
    }
  }

  // ── Subject toppers ──────────────────────────────────────────
  const subjectToppers = Object.entries(perSubject).map(([subjId, data]) => {
    let best = null;
    for (const r of data.records) {
      if (!best || r.pct > best.pct) best = r;
    }
    const student = best ? studentMap[best.studentId] : null;
    return {
      subject: data.name,
      topper: best
        ? {
            name: student?._userName || "Unknown",
            rollNo: student?.rollNo || "—",
            percent: Math.round(best.pct),
          }
        : null,
    };
  });

  const totalRecords = records.length;
  const passPercent = totalRecords > 0 ? Math.round((passCount / totalRecords) * 100) : 0;
  const failPercent = totalRecords > 0 ? Math.round((failCount / totalRecords) * 100) : 0;

  return {
    examType: examType || "ALL",
    totalRecords,
    passPercent,
    failPercent,
    departmentTopper,
    subjectToppers,
  };
};

// ─────────────────────────────────────────────────────────────
// GET /api/hod/results/report?departmentId=&examType=
// examType: ALL | UNIT_TEST_1 | UNIT_TEST_2 | PRELIM | SEMESTER
// Note: this project's marks system doesn't separately track
// "Internal Marks" or "Practical" as distinct exam types — only
// the four above (see MARKS_EXAM_TYPES in models/MarksRecord.js).
// ─────────────────────────────────────────────────────────────
export const getResultsReport = async (req, res) => {
  try {
    const report = await buildResultsReport(req);
    res.json({ success: true, ...report });
  } catch (err) {
    console.error("GET RESULTS REPORT ERROR:", err);
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/hod/results/export?departmentId=&examType=&format=pdf|excel
// ─────────────────────────────────────────────────────────────
export const exportResultsReport = async (req, res) => {
  try {
    const report = await buildResultsReport(req);
    const format = req.query.format === "excel" ? "excel" : "pdf";

    if (format === "excel") {
      const workbook = new ExcelJS.Workbook();
      const summary = workbook.addWorksheet("Summary");
      summary.addRow(["Exam Type", report.examType]);
      summary.addRow(["Total Records", report.totalRecords]);
      summary.addRow(["Pass %", report.passPercent]);
      summary.addRow(["Fail %", report.failPercent]);
      summary.addRow([]);
      summary.addRow(["Department Topper", report.departmentTopper?.name || "—", "Roll No", report.departmentTopper?.rollNo || "—", "%", report.departmentTopper?.avgPercent ?? "—"]);
      summary.getRow(1).font = { bold: true };

      const subjSheet = workbook.addWorksheet("Subject Toppers");
      subjSheet.columns = [
        { header: "Subject", key: "subject", width: 30 },
        { header: "Topper", key: "name", width: 25 },
        { header: "Roll No", key: "rollNo", width: 15 },
        { header: "%", key: "percent", width: 10 },
      ];
      report.subjectToppers.forEach((s) =>
        subjSheet.addRow({
          subject: s.subject,
          name: s.topper?.name || "—",
          rollNo: s.topper?.rollNo || "—",
          percent: s.topper?.percent ?? "—",
        })
      );
      subjSheet.getRow(1).font = { bold: true };

      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="results-${report.examType}.xlsx"`);
      await workbook.xlsx.write(res);
      return res.end();
    }

    // ── PDF ────────────────────────────────────────────────────
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="results-${report.examType}.pdf"`);

    const doc = new PDFDocument({ size: "A4", margin: 40 });
    doc.pipe(res);

    doc.fontSize(16).text(`Results Report (${report.examType})`, { align: "center" });
    doc.moveDown();
    doc.fontSize(12).font("Helvetica-Bold").text("Summary");
    doc.font("Helvetica");
    doc.text(`Total Records: ${report.totalRecords}`);
    doc.text(`Pass %: ${report.passPercent}%`);
    doc.text(`Fail %: ${report.failPercent}%`);
    doc.text(
      `Department Topper: ${report.departmentTopper?.name || "—"} (${report.departmentTopper?.rollNo || "—"}) — ${report.departmentTopper?.avgPercent ?? "—"}%`
    );
    doc.moveDown();

    doc.font("Helvetica-Bold").text("Subject Toppers");
    doc.font("Helvetica");
    report.subjectToppers.forEach((s) => {
      doc.text(`${s.subject}: ${s.topper?.name || "—"} (${s.topper?.rollNo || "—"}) — ${s.topper?.percent ?? "—"}%`);
    });

    doc.end();
  } catch (err) {
    console.error("EXPORT RESULTS REPORT ERROR:", err);
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
};
