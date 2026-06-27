import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import PDFDocument from "pdfkit";

import Student from "../models/Student.js";
import Class from "../models/Class.js";
import Faculty from "../models/Faculty.js";
import MarksRecord from "../models/MarksRecord.js";
import Attendance from "../models/Attendance.js";
import ReportCard from "../models/ReportCard.js";
import { calculateGrade, calculateSGPA } from "../utils/gradeUtils.js";
import {
  sendMail,
  reportCardEmail,
} from "../utils/mailer.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_DIR = path.join(__dirname, "../uploads/report-cards");

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

const COLLEGE_NAME = "ATSS CBSCA College";
const COLLEGE_TAGLINE = "Digital Learning";

// ─────────────────────────────────────────────────────────────
// Helper: builds the subject-wise performance table by combining
// MarksRecord (4 exam types) with Attendance analytics, per subject.
// ─────────────────────────────────────────────────────────────
const buildSubjectPerformance = async (studentId) => {
  const marks = await MarksRecord.find({ student: studentId }).populate("subject", "name");
  const attendanceRecords = await Attendance.find({ studentId });

  // Group marks by subject name
  const bySubject = new Map();
  for (const m of marks) {
    const name = m.subjectName || m.subject?.name || "Unknown Subject";
    if (!bySubject.has(name)) {
      bySubject.set(name, { subjectName: name, examTypes: {}, maxTotal: 0, obtainedTotal: 0 });
    }
    const entry = bySubject.get(name);
    entry.examTypes[m.examType] = m.marksObtained;
    entry.maxTotal += m.totalMarks;
    entry.obtainedTotal += m.marksObtained;
  }

  // Attendance % per subject (mirrors the logic already used in attendanceController)
  const attendanceBySubject = new Map();
  for (const rec of attendanceRecords) {
    const subj = rec.subject;
    if (!attendanceBySubject.has(subj)) {
      attendanceBySubject.set(subj, { total: 0, present: 0 });
    }
    const a = attendanceBySubject.get(subj);
    a.total += 1;
    if (rec.status === "Present") a.present += 1;
  }

  const subjects = [];
  for (const [name, data] of bySubject.entries()) {
    const att = attendanceBySubject.get(name);
    const attendancePercentage = att && att.total > 0 ? Math.round((att.present / att.total) * 1000) / 10 : 0;
    const percentage = data.maxTotal > 0 ? (data.obtainedTotal / data.maxTotal) * 100 : 0;

    subjects.push({
      subjectName: name,
      attendancePercentage,
      unitTest1: data.examTypes.UNIT_TEST_1 ?? null,
      unitTest2: data.examTypes.UNIT_TEST_2 ?? null,
      prelim: data.examTypes.PRELIM ?? null,
      semesterExam: data.examTypes.SEMESTER ?? null,
      totalMarks: data.obtainedTotal,
      maxMarks: data.maxTotal,
      grade: calculateGrade(percentage),
    });
  }

  return subjects;
};

// ─────────────────────────────────────────────────────────────
// Helper: draws the actual PDF document given assembled data.
// Kept separate from the controller logic so the layout can be
// iterated on without touching the data-assembly code above.
// ─────────────────────────────────────────────────────────────
const drawReportCardPDF = (doc, data) => {
  const ML = doc.page.margins.left;
  const MR = doc.page.margins.right;
  const pageWidth = doc.page.width - ML - MR;
  const colW = pageWidth / 3;

  // ── Helper: draw a full-width horizontal rule ───────────────
  const hr = (y) => {
    doc.strokeColor("#e5e7eb").lineWidth(0.5)
      .moveTo(ML, y).lineTo(doc.page.width - MR, y).stroke();
  };

  // ── Helper: section heading ─────────────────────────────────
  const sectionHeading = (label) => {
    doc.moveDown(0.5);
    doc.fontSize(10).font("Helvetica-Bold").fillColor("#1e40af")
      .text(label, ML, doc.y, { width: pageWidth });
    doc.moveDown(0.2);
    hr(doc.y);
    doc.moveDown(0.4);
  };

  // ── Helper: left-aligned key/value row ─────────────────────
  const kv = (label, value, x, y, w) => {
    doc.fontSize(8).font("Helvetica-Bold").fillColor("#374151")
      .text(label, x, y, { width: w, continued: true });
    doc.font("Helvetica").fillColor("#111827")
      .text(` ${value || "-"}`, { width: w });
  };

  // ════════════════════════════════════════════════════════════
  // 1. HEADER
  // ════════════════════════════════════════════════════════════
  // Blue top banner
  doc.rect(0, 0, doc.page.width, 60).fill("#1e40af");
  doc.fontSize(18).font("Helvetica-Bold").fillColor("white")
    .text(COLLEGE_NAME, ML, 14, { width: pageWidth, align: "center" });
  doc.fontSize(9).font("Helvetica").fillColor("#bfdbfe")
    .text(COLLEGE_TAGLINE, ML, 36, { width: pageWidth, align: "center" });

  doc.y = 72;

  // Report card title row
  doc.fontSize(13).font("Helvetica-Bold").fillColor("#111827")
    .text("SEMESTER REPORT CARD", ML, doc.y, { width: pageWidth, align: "center" });
  doc.fontSize(9).font("Helvetica").fillColor("#6b7280")
    .text(`Academic Year: ${data.academicYear || "-"}`, ML, doc.y + 2, { width: pageWidth, align: "center" });

  doc.moveDown(1.0);
  hr(doc.y);
  doc.moveDown(0.6);

  // ════════════════════════════════════════════════════════════
  // 2. STUDENT / PARENT / CLASS TEACHER — 3-column info block
  //    All three columns are drawn at FIXED y positions so they
  //    never interfere with doc.y cursor tracking.
  // ════════════════════════════════════════════════════════════
  const infoTop = doc.y;
  const lineH  = 13; // px per line

  // Column 1 — Student
  doc.fontSize(8).font("Helvetica-Bold").fillColor("#1e40af")
    .text("STUDENT DETAILS", ML, infoTop, { width: colW });
  doc.fontSize(8).font("Helvetica-Bold").fillColor("#374151");
  kv("Name:",       data.studentName,           ML, infoTop + lineH,       colW);
  kv("Roll No:",    data.rollNo,                 ML, infoTop + lineH * 2,   colW);
  kv("Student ID:", data.studentIdSnapshot,      ML, infoTop + lineH * 3,   colW);
  kv("Department:", data.departmentName,          ML, infoTop + lineH * 4,   colW);

  // Column 2 — Parent
  doc.fontSize(8).font("Helvetica-Bold").fillColor("#1e40af")
    .text("PARENT DETAILS", ML + colW, infoTop, { width: colW });
  kv("Name:",    data.parentName,    ML + colW, infoTop + lineH,     colW);
  kv("Contact:", data.parentContact, ML + colW, infoTop + lineH * 2, colW);
  kv("Email:",   data.parentEmail,   ML + colW, infoTop + lineH * 3, colW);

  // Column 3 — Class Teacher
  doc.fontSize(8).font("Helvetica-Bold").fillColor("#1e40af")
    .text("CLASS TEACHER", ML + colW * 2, infoTop, { width: colW });
  kv("Name:",    data.classTeacherName,    ML + colW * 2, infoTop + lineH,     colW);
  kv("Contact:", data.classTeacherContact, ML + colW * 2, infoTop + lineH * 2, colW);
  kv("Email:",   data.classTeacherEmail,   ML + colW * 2, infoTop + lineH * 3, colW);

  // Advance cursor past the tallest column (5 lines)
  doc.y = infoTop + lineH * 5 + 8;
  hr(doc.y);

  // ════════════════════════════════════════════════════════════
  // 3. SUBJECT PERFORMANCE TABLE
  // ════════════════════════════════════════════════════════════
  sectionHeading("Subject Performance");

  const ROW_H = 18;
  const HEAD_H = 20;

  const cols = [
    { label: "Subject",  width: pageWidth * 0.26 },
    { label: "Att %",   width: pageWidth * 0.08 },
    { label: "UT 1",    width: pageWidth * 0.09 },
    { label: "UT 2",    width: pageWidth * 0.09 },
    { label: "Prelim",  width: pageWidth * 0.10 },
    { label: "Sem",     width: pageWidth * 0.10 },
    { label: "Total",   width: pageWidth * 0.14 },
    { label: "Grade",   width: pageWidth * 0.14 },
  ];

  // Header row
  let tableTop = doc.y;
  doc.rect(ML, tableTop, pageWidth, HEAD_H).fill("#1e40af");

  let cx = ML;
  doc.fontSize(8).font("Helvetica-Bold").fillColor("white");
  for (const col of cols) {
    doc.text(col.label, cx + 4, tableTop + 6, { width: col.width - 6, lineBreak: false });
    cx += col.width;
  }

  // Data rows — each row is drawn at an EXPLICIT y, never via doc.y
  let rowTop = tableTop + HEAD_H;
  doc.fontSize(8).font("Helvetica").fillColor("#111827");

  data.subjects.forEach((s, idx) => {
    // Alternate row background
    if (idx % 2 === 0) {
      doc.rect(ML, rowTop, pageWidth, ROW_H).fill("#f0f4ff");
    } else {
      doc.rect(ML, rowTop, pageWidth, ROW_H).fill("#ffffff");
    }

    // Light bottom border for each row
    doc.strokeColor("#e5e7eb").lineWidth(0.3)
      .moveTo(ML, rowTop + ROW_H).lineTo(ML + pageWidth, rowTop + ROW_H).stroke();

    const rowValues = [
      s.subjectName,
      `${s.attendancePercentage}%`,
      s.unitTest1 != null ? String(s.unitTest1) : "-",
      s.unitTest2 != null ? String(s.unitTest2) : "-",
      s.prelim     != null ? String(s.prelim)    : "-",
      s.semesterExam != null ? String(s.semesterExam) : "-",
      `${s.totalMarks} / ${s.maxMarks}`,
      s.grade || "-",
    ];

    cx = ML;
    doc.fillColor("#111827");
    rowValues.forEach((val, i) => {
      doc.text(String(val), cx + 4, rowTop + 5, {
        width: cols[i].width - 6,
        lineBreak: false,
      });
      cx += cols[i].width;
    });

    rowTop += ROW_H;
  });

  // Bottom border of table
  doc.strokeColor("#1e40af").lineWidth(1)
    .moveTo(ML, rowTop).lineTo(ML + pageWidth, rowTop).stroke();

  // CRITICAL FIX: explicitly reset doc.y to below the table
  // before writing any more content. Without this, PDFKit still
  // thinks the cursor is wherever the last text() call left it
  // (inside the rightmost column), which causes the "Overall Per-
  // formance" heading to render crammed into the last column.
  doc.y = rowTop + 14;

  // ════════════════════════════════════════════════════════════
  // 4. OVERALL PERFORMANCE — 3-column summary boxes
  // ════════════════════════════════════════════════════════════
  sectionHeading("Overall Performance");

  const summaryTop = doc.y;
  const boxW = pageWidth / 4;
  const boxH = 42;

  const summaryItems = [
    { label: "Total Marks", value: `${data.totalMarksObtained} / ${data.totalMaxMarks}` },
    { label: "Percentage",  value: `${data.overallPercentage}%` },
    { label: "SGPA",        value: data.sgpa != null ? String(data.sgpa) : "-" },
    { label: "Attendance",  value: `${data.overallAttendancePercentage ?? 0}%` },
  ];

  summaryItems.forEach((item, i) => {
    const bx = ML + i * boxW;
    // Box background
    doc.rect(bx, summaryTop, boxW - 6, boxH).fill(i % 2 === 0 ? "#eff6ff" : "#f0fdf4");
    // Value (large)
    doc.fontSize(14).font("Helvetica-Bold").fillColor("#1e40af")
      .text(item.value, bx + 4, summaryTop + 5, { width: boxW - 14, align: "center", lineBreak: false });
    // Label (small, below)
    doc.fontSize(7).font("Helvetica").fillColor("#6b7280")
      .text(item.label, bx + 4, summaryTop + 25, { width: boxW - 14, align: "center", lineBreak: false });
  });

  if (data.rank) {
    doc.y = summaryTop + boxH + 6;
    doc.fontSize(9).font("Helvetica-Bold").fillColor("#374151")
      .text(`Class Rank: `, ML, doc.y, { continued: true });
    doc.font("Helvetica").fillColor("#111827").text(String(data.rank));
  }

  doc.y = summaryTop + boxH + 14;

  // ════════════════════════════════════════════════════════════
  // 5. REMARKS
  // ════════════════════════════════════════════════════════════
  sectionHeading("Remarks");

  const remarkTop = doc.y;
  const halfW = (pageWidth - 10) / 2;

  // Left box — Class Teacher Remarks
  doc.rect(ML, remarkTop, halfW, 50).fill("#fffbeb");
  doc.fontSize(8).font("Helvetica-Bold").fillColor("#92400e")
    .text("Class Teacher Remarks", ML + 6, remarkTop + 6, { width: halfW - 12 });
  doc.fontSize(8).font("Helvetica").fillColor("#111827")
    .text(data.teacherRemarks || "No remarks provided.", ML + 6, remarkTop + 19, {
      width: halfW - 12,
      height: 28,
    });

  // Right box — HOD Remarks
  const rhx = ML + halfW + 10;
  doc.rect(rhx, remarkTop, halfW, 50).fill("#f0fdf4");
  doc.fontSize(8).font("Helvetica-Bold").fillColor("#065f46")
    .text("HOD Remarks", rhx + 6, remarkTop + 6, { width: halfW - 12 });
  doc.fontSize(8).font("Helvetica").fillColor("#111827")
    .text(data.hodRemarks || "No remarks provided.", rhx + 6, remarkTop + 19, {
      width: halfW - 12,
      height: 28,
    });

  doc.y = remarkTop + 62;

  // ════════════════════════════════════════════════════════════
  // 6. SIGNATURES
  // ════════════════════════════════════════════════════════════
  doc.moveDown(0.8);
  hr(doc.y);
  doc.moveDown(1.0);

  const sigTop = doc.y;
  const sigLabels = ["Class Teacher", "Principal", "College Seal"];

  sigLabels.forEach((label, i) => {
    const sx = ML + i * colW;
    doc.fontSize(9).font("Helvetica").fillColor("#374151")
      .text("____________________", sx, sigTop, { width: colW, align: "center" });
    doc.fontSize(8).fillColor("#6b7280")
      .text(label, sx, sigTop + 16, { width: colW, align: "center" });
  });

  // ── Footer ─────────────────────────────────────────────────
  const footerY = doc.page.height - 30;
  doc.fontSize(7).font("Helvetica").fillColor("#9ca3af")
    .text(
      `Generated on ${new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}  ·  ${COLLEGE_NAME}  ·  Confidential`,
      ML, footerY, { width: pageWidth, align: "center" }
    );
};

// ─────────────────────────────────────────────────────────────
// POST /api/report-cards/generate
// Body: { studentId, classId, teacherRemarks?, hodRemarks?, rank? }
// Assembles all data, generates the PDF, saves the ReportCard record.
// ─────────────────────────────────────────────────────────────
export const generateReportCard = async (req, res) => {
  try {
    const { studentId, classId, teacherRemarks, hodRemarks, rank } = req.body;

    if (!studentId || !classId) {
      return res.status(400).json({ success: false, message: "studentId and classId are required" });
    }

    const student = await Student.findById(studentId).populate("userId", "name email").populate("departmentRef", "name");
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }

    const classDoc = await Class.findById(classId)
      .populate("department", "name")
      .populate("classTeacher", "name email phone");
    if (!classDoc) {
      return res.status(404).json({ success: false, message: "Class not found" });
    }

    const classTeacherUser = classDoc.classTeacher
      ? await Faculty.findById(classDoc.classTeacher).populate("userId", "name email")
      : null;

    const subjects = await buildSubjectPerformance(studentId);

    const totalMaxMarks = subjects.reduce((sum, s) => sum + s.maxMarks, 0);
    const totalMarksObtained = subjects.reduce((sum, s) => sum + s.totalMarks, 0);
    const overallPercentage = totalMaxMarks > 0 ? Math.round((totalMarksObtained / totalMaxMarks) * 1000) / 10 : 0;
    const overallAttendancePercentage =
      subjects.length > 0
        ? Math.round((subjects.reduce((sum, s) => sum + s.attendancePercentage, 0) / subjects.length) * 10) / 10
        : 0;

    const reportData = {
      studentName: student.userId?.name || "Unknown Student",
      rollNo: student.rollNo,
      studentIdSnapshot: student.studentId,
      departmentName: classDoc.department?.name || student.departmentRef?.name || "-",
      academicYear: classDoc.academicYear,

      parentName: student.parent?.name,
      parentContact: student.parent?.contact,
      parentEmail: student.parent?.email,

      classTeacherName: classTeacherUser?.userId?.name,
      classTeacherContact: classTeacherUser?.phone,
      classTeacherEmail: classTeacherUser?.userId?.email,

      subjects,
      overallAttendancePercentage,
      totalMarksObtained,
      totalMaxMarks,
      overallPercentage,
      sgpa: calculateSGPA(overallPercentage),
      rank: rank ? Number(rank) : undefined,

      teacherRemarks,
      hodRemarks,
    };

    // ── Generate the PDF ────────────────────────────────────────
    const filename = `report-card-${student.studentId || student._id}-${Date.now()}.pdf`;
    const filepath = path.join(OUTPUT_DIR, filename);

    const doc = new PDFDocument({ size: "A4", margin: 40 });
    const writeStream = fs.createWriteStream(filepath);
    doc.pipe(writeStream);
    drawReportCardPDF(doc, reportData);
    doc.end();

    await new Promise((resolve, reject) => {
      writeStream.on("finish", resolve);
      writeStream.on("error", reject);
    });

    const pdfPath = `/uploads/report-cards/${filename}`;

    // ── Save/update the ReportCard record (one per student+class) ──
    const reportCard = await ReportCard.findOneAndUpdate(
      { student: studentId, classRef: classId },
      {
        classRef: classId,
        ...reportData,
        pdfPath,
        generatedBy: req.user?.id,
      },
      { new: true, upsert: true, runValidators: true }
    );

    return res.status(201).json({
      success: true,
      message: "Report card generated successfully",
      reportCard,
    });
  } catch (err) {
    console.error("GENERATE REPORT CARD ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/report-cards/student/:studentId
// Returns all report cards for a student (across classes/semesters).
// ─────────────────────────────────────────────────────────────
export const getStudentReportCards = async (req, res) => {
  try {
    const reportCards = await ReportCard.find({ student: req.params.studentId })
      .populate("classRef", "name academicYear")
      .sort({ createdAt: -1 });

    return res.json({ success: true, reportCards });
  } catch (err) {
    console.error("GET STUDENT REPORT CARDS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/report-cards/:id/whatsapp
// Returns a wa.me deep-link the faculty can open to send the
// report card PDF link + summary to the parent's WhatsApp.
//
// WhatsApp Business API is not used here — instead we build a
// pre-filled wa.me link with:
//  • the student's name, overall %, SGPA, and grade
//  • a direct download URL to the PDF served by this server
//
// The faculty clicks the link → WhatsApp opens on their device
// pre-filled with the message → they hit Send to the parent.
// ─────────────────────────────────────────────────────────────
export const whatsAppReportCard = async (req, res) => {
  try {
    const reportCard = await ReportCard.findById(req.params.id);
    if (!reportCard) {
      return res.status(404).json({ success: false, message: "Report card not found" });
    }
    if (!reportCard.pdfPath) {
      return res.status(400).json({ success: false, message: "No PDF generated yet for this report card" });
    }

    const student = await Student.findById(reportCard.student);
    const parentContact = reportCard.parentContact || student?.parent?.contact;

    if (!parentContact) {
      return res.status(400).json({
        success: false,
        message: "No parent contact number on file — cannot generate WhatsApp link",
      });
    }

    // Sanitise: strip spaces, dashes, leading zeros; add country code if missing
    const rawPhone = String(parentContact).replace(/[\s\-()]/g, "");
    const phone = rawPhone.startsWith("+") ? rawPhone.replace("+", "") : `91${rawPhone}`;

    // Build the PDF download URL using the incoming request's host so it
    // works whether the server is localhost or a production domain
    const serverOrigin = `${req.protocol}://${req.get("host")}`;
    const pdfUrl = `${serverOrigin}${reportCard.pdfPath}`;

    // Determine grade label for the message
    const pct = reportCard.overallPercentage ?? 0;
    let gradeLabel = "Pass";
    if (pct >= 75) gradeLabel = "Distinction";
    else if (pct >= 60) gradeLabel = "First Class";
    else if (pct >= 50) gradeLabel = "Second Class";
    else if (pct < 35) gradeLabel = "Fail";

    const message =
      `📊 *Semester Report Card — ${reportCard.studentName}*\n\n` +
      `Dear ${reportCard.parentName || "Parent/Guardian"},\n\n` +
      `Please find your ward's semester report card details below:\n\n` +
      `🎓 *Student:* ${reportCard.studentName}\n` +
      (reportCard.rollNo ? `📋 *Roll No:* ${reportCard.rollNo}\n` : "") +
      (reportCard.departmentName ? `🏫 *Department:* ${reportCard.departmentName}\n` : "") +
      (reportCard.academicYear ? `📅 *Academic Year:* ${reportCard.academicYear}\n` : "") +
      `\n📈 *Performance Summary:*\n` +
      `• Overall Marks: ${reportCard.totalMarksObtained}/${reportCard.totalMaxMarks}\n` +
      `• Percentage: ${pct}%\n` +
      `• SGPA: ${reportCard.sgpa ?? "-"}\n` +
      `• Result: ${gradeLabel}\n` +
      `• Attendance: ${reportCard.overallAttendancePercentage ?? 0}%\n` +
      (reportCard.rank ? `• Rank: ${reportCard.rank}\n` : "") +
      `\n📄 *Download Report Card PDF:*\n${pdfUrl}\n\n` +
      `For any queries, please contact the class teacher.\n\n` +
      `— ${reportCard.classTeacherName || "Class Teacher"}, ATSS College`;

    const waLink = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

    return res.json({
      success: true,
      waLink,
      phone,
      message: "WhatsApp link generated — open it to send the report card to the parent",
    });
  } catch (err) {
    console.error("WHATSAPP REPORT CARD ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/report-cards/:id/email
// Emails the generated PDF (as an attachment) to the student and parent.
// ─────────────────────────────────────────────────────────────
export const emailReportCard = async (req, res) => {
  try {
    const reportCard = await ReportCard.findById(req.params.id);
    if (!reportCard) {
      return res.status(404).json({ success: false, message: "Report card not found" });
    }
    if (!reportCard.pdfPath) {
      return res.status(400).json({ success: false, message: "No PDF generated yet for this report card" });
    }

    const student = await Student.findById(reportCard.student).populate("userId", "name email");
    if (!student?.userId?.email) {
      return res.status(404).json({ success: false, message: "Student email not found" });
    }

    const fullPdfPath = path.join(__dirname, "..", reportCard.pdfPath);
    const attachments = [{ filename: "Report-Card.pdf", path: fullPdfPath }];

    const recipients = [student.userId.email];
    if (reportCard.parentEmail) recipients.push(reportCard.parentEmail);

    const { subject, html } = reportCardEmail({
      studentName: reportCard.studentName,
      overallPercentage: reportCard.overallPercentage,
    });

    let allSent = true;
    for (const to of recipients) {
      const sent = await sendMail({ to, subject, html, attachments });
      if (!sent) allSent = false;
    }

    return res.json({
      success: allSent,
      message: allSent
        ? `Report card emailed to ${recipients.join(", ")}`
        : "Some emails failed to send — check mail server configuration",
    });
  } catch (err) {
    console.error("EMAIL REPORT CARD ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};