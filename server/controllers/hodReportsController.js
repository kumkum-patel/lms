import PDFDocument from "pdfkit";
import ExcelJS from "exceljs";
import Faculty from "../models/Faculty.js";
import Class from "../models/Class.js";
import Department from "../models/Department.js";
import Attendance from "../models/Attendance.js";
import MarksRecord from "../models/MarksRecord.js";
import SubjectAssignment from "../models/SubjectAssignment.js";
import { resolveScopedDepartmentIds, getScopedStudents } from "../utils/hodScope.js";

// ─────────────────────────────────────────────────────────────
// Small shared helper: average attendance % + average marks % for
// a given list of student ObjectIds. Used by every report below so
// the numbers stay consistent with the Dashboard (Stage 3) and
// Results (Stage 5) calculations.
// ─────────────────────────────────────────────────────────────
const computeStudentPerf = async (studentObjectIds) => {
  if (studentObjectIds.length === 0) return { attendancePercent: 0, marksPercent: 0 };

  const [attendanceAgg, marksAgg] = await Promise.all([
    Attendance.aggregate([
      { $match: { studentId: { $in: studentObjectIds } } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          present: { $sum: { $cond: [{ $eq: ["$status", "Present"] }, 1, 0] } },
        },
      },
    ]),
    MarksRecord.aggregate([
      { $match: { student: { $in: studentObjectIds } } },
      { $project: { pct: { $multiply: [{ $divide: ["$marksObtained", "$totalMarks"] }, 100] } } },
      { $group: { _id: null, avgPct: { $avg: "$pct" } } },
    ]),
  ]);

  return {
    attendancePercent:
      attendanceAgg.length > 0 && attendanceAgg[0].total > 0
        ? Math.round((attendanceAgg[0].present / attendanceAgg[0].total) * 100)
        : 0,
    marksPercent: marksAgg.length > 0 ? Math.round(marksAgg[0].avgPct || 0) : 0,
  };
};

// ─────────────────────────────────────────────────────────────
// GET /api/hod/reports/department
// One row per assigned department, with headcount + performance.
// (If the HOD manages only one department this is effectively the
// same numbers as the Dashboard, just broken out per-department.)
// ─────────────────────────────────────────────────────────────
export const getDepartmentReport = async (req, res) => {
  try {
    const rows = await getDepartmentReportData(req);
    res.json({ success: true, rows });
  } catch (err) {
    console.error("GET DEPARTMENT REPORT ERROR:", err);
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/hod/reports/teachers
// One row per teacher in scope, with subject-assignment count and
// how many attendance records they've personally marked (a rough
// activity signal, since there's no dedicated teacher-activity log).
// ─────────────────────────────────────────────────────────────
export const getTeacherReport = async (req, res) => {
  try {
    const rows = await getTeacherReportData(req);
    res.json({ success: true, rows });
  } catch (err) {
    console.error("GET TEACHER REPORT ERROR:", err);
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/hod/reports/students
// One row per student in scope, with individual attendance % and
// average marks %.
// ─────────────────────────────────────────────────────────────
export const getStudentReport = async (req, res) => {
  try {
    const rows = await getStudentReportData(req);
    res.json({ success: true, rows });
  } catch (err) {
    console.error("GET STUDENT REPORT ERROR:", err);
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/hod/reports/semester-analysis
// Attendance % and average marks % grouped by semester name, for
// students in scope.
// ─────────────────────────────────────────────────────────────
export const getSemesterAnalysis = async (req, res) => {
  try {
    const rows = await getSemesterAnalysisData(req);
    res.json({ success: true, rows });
  } catch (err) {
    console.error("GET SEMESTER ANALYSIS ERROR:", err);
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// Report registry — maps a `type` query value to its data-builder
// and column layout, so one export endpoint can serve all four.
// ─────────────────────────────────────────────────────────────
const REPORT_BUILDERS = {
  department: {
    title: "Department Report",
    build: async (req) => (await getDepartmentReportData(req)),
    columns: [
      { header: "Department", key: "department", width: 25 },
      { header: "Code", key: "departmentCode", width: 12 },
      { header: "Status", key: "status", width: 12 },
      { header: "Students", key: "totalStudents", width: 12 },
      { header: "Teachers", key: "totalTeachers", width: 12 },
      { header: "Classes", key: "totalClasses", width: 12 },
      { header: "Attendance %", key: "attendancePercent", width: 15 },
      { header: "Avg Marks %", key: "averageMarksPercent", width: 15 },
    ],
  },
  teachers: {
    title: "Teacher Report",
    build: async (req) => (await getTeacherReportData(req)),
    columns: [
      { header: "Name", key: "name", width: 25 },
      { header: "Email", key: "email", width: 28 },
      { header: "Department", key: "department", width: 20 },
      { header: "HOD", key: "isHOD", width: 8 },
      { header: "Class Teacher", key: "isClassTeacher", width: 14 },
      { header: "Subjects Assigned", key: "subjectsAssigned", width: 16 },
      { header: "Attendance Marked", key: "attendanceMarked", width: 16 },
    ],
  },
  students: {
    title: "Student Report",
    build: async (req) => (await getStudentReportData(req)),
    columns: [
      { header: "Name", key: "name", width: 25 },
      { header: "Roll No.", key: "rollNo", width: 14 },
      { header: "Department", key: "department", width: 20 },
      { header: "Class", key: "className", width: 20 },
      { header: "Attendance %", key: "attendancePercent", width: 15 },
      { header: "Marks %", key: "marksPercent", width: 12 },
    ],
  },
  "semester-analysis": {
    title: "Semester Analysis",
    build: async (req) => (await getSemesterAnalysisData(req)),
    columns: [
      { header: "Semester", key: "semester", width: 20 },
      { header: "Students", key: "totalStudents", width: 12 },
      { header: "Attendance %", key: "attendancePercent", width: 15 },
      { header: "Avg Marks %", key: "averageMarksPercent", width: 15 },
    ],
  },
};

// Internal, export-only variants that just return the row array
// (the public GET handlers above wrap the same logic with res.json).
async function getDepartmentReportData(req) {
  const deptObjectIds = resolveScopedDepartmentIds(req);
  const departments = await Department.find({ _id: { $in: deptObjectIds } }).lean();
  return Promise.all(
    departments.map(async (dept) => {
      const classes = await Class.find({ department: dept._id }).select("_id").lean();
      const students = await getScopedStudents([dept._id]);
      const studentObjectIds = students.map((s) => s._id);
      const teacherCount = await Faculty.countDocuments({ department: dept.name });
      const perf = await computeStudentPerf(studentObjectIds);
      return {
        department: dept.name,
        departmentCode: dept.departmentCode || "—",
        status: dept.status || "active",
        totalStudents: studentObjectIds.length,
        totalTeachers: teacherCount,
        totalClasses: classes.length,
        attendancePercent: perf.attendancePercent,
        averageMarksPercent: perf.marksPercent,
      };
    })
  );
}

async function getTeacherReportData(req) {
  const deptObjectIds = resolveScopedDepartmentIds(req);
  const departments = await Department.find({ _id: { $in: deptObjectIds } }).select("name").lean();
  const deptNames = departments.map((d) => d.name);
  const teachers = await Faculty.find({ department: { $in: deptNames } }).populate("userId", "name email").lean();

  return Promise.all(
    teachers.map(async (t) => {
      const [subjectCount, attendanceMarkedCount] = await Promise.all([
        SubjectAssignment.countDocuments({ facultyId: t._id }),
        Attendance.countDocuments({ markedBy: t.userId?._id }),
      ]);
      return {
        name: t.userId?.name || "Unknown",
        email: t.userId?.email || "—",
        department: t.department || "—",
        isHOD: t.isHOD ? "Yes" : "No",
        isClassTeacher: t.isClassTeacher ? "Yes" : "No",
        subjectsAssigned: subjectCount,
        attendanceMarked: attendanceMarkedCount,
      };
    })
  );
}

async function getStudentReportData(req) {
  const deptObjectIds = resolveScopedDepartmentIds(req);
  const students = await getScopedStudents(deptObjectIds);
  return Promise.all(
    students.map(async (s) => {
      const perf = await computeStudentPerf([s._id]);
      return {
        name: s._userName,
        rollNo: s.rollNo || "—",
        department: s._departmentName,
        className: s._className,
        attendancePercent: perf.attendancePercent,
        marksPercent: perf.marksPercent,
      };
    })
  );
}

async function getSemesterAnalysisData(req) {
  const deptObjectIds = resolveScopedDepartmentIds(req);
  const students = await getScopedStudents(deptObjectIds);
  const bySemester = {};
  for (const s of students) {
    const sem = s._semesterName || "Unknown";
    if (!bySemester[sem]) bySemester[sem] = [];
    bySemester[sem].push(s._id);
  }
  const rows = await Promise.all(
    Object.entries(bySemester).map(async ([semester, studentIds]) => {
      const perf = await computeStudentPerf(studentIds);
      return {
        semester,
        totalStudents: studentIds.length,
        attendancePercent: perf.attendancePercent,
        averageMarksPercent: perf.marksPercent,
      };
    })
  );
  rows.sort((a, b) => a.semester.localeCompare(b.semester));
  return rows;
}

// ─────────────────────────────────────────────────────────────
// GET /api/hod/reports/export?type=department|teachers|students|semester-analysis&format=pdf|excel
// ─────────────────────────────────────────────────────────────
export const exportReport = async (req, res) => {
  try {
    const { type } = req.query;
    const config = REPORT_BUILDERS[type];
    if (!config) {
      return res.status(400).json({
        success: false,
        message: `type must be one of: ${Object.keys(REPORT_BUILDERS).join(", ")}`,
      });
    }

    const rows = await config.build(req);
    const format = req.query.format === "excel" ? "excel" : "pdf";

    if (format === "excel") {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet(config.title);
      sheet.columns = config.columns;
      rows.forEach((r) => sheet.addRow(r));
      sheet.getRow(1).font = { bold: true };

      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="${type}-report.xlsx"`);
      await workbook.xlsx.write(res);
      return res.end();
    }

    // ── PDF ────────────────────────────────────────────────────
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${type}-report.pdf"`);

    const doc = new PDFDocument({ size: "A4", margin: 40, layout: "landscape" });
    doc.pipe(res);

    doc.fontSize(16).text(config.title, { align: "center" });
    doc.moveDown();

    const colWidth = Math.floor(700 / config.columns.length);
    doc.fontSize(9).font("Helvetica-Bold");
    let x = 40;
    for (const col of config.columns) {
      doc.text(col.header, x, doc.y, { width: colWidth });
      x += colWidth;
    }
    doc.moveDown(0.5);
    doc.font("Helvetica");

    rows.forEach((row) => {
      const y = doc.y;
      let colX = 40;
      for (const col of config.columns) {
        doc.text(String(row[col.key] ?? "—"), colX, y, { width: colWidth });
        colX += colWidth;
      }
      doc.moveDown(0.5);
      if (doc.y > 500) doc.addPage({ layout: "landscape" });
    });

    doc.end();
  } catch (err) {
    console.error("EXPORT REPORT ERROR:", err);
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
};
