import ExcelJS from "exceljs";
import crypto from "crypto";
import Student from "../models/Student.js";
import Subject from "../models/Subject.js";
import Class from "../models/Class.js";
import MarksRecord, { MARKS_EXAM_TYPES } from "../models/MarksRecord.js";
import SubjectExamConfig from "../models/SubjectExamConfig.js";

// ─────────────────────────────────────────────────────────────
// SUBJECT EXAM CONFIG — set total marks per subject/class/examType
// before any upload can happen for that combination.
// ─────────────────────────────────────────────────────────────

// POST /api/marks/config
// Body: { subjectId, classId, examType, totalMarks }
export const setSubjectExamConfig = async (req, res) => {
  try {
    const { subjectId, classId, examType, totalMarks } = req.body;

    if (!subjectId || !classId || !examType || !totalMarks) {
      return res.status(400).json({ success: false, message: "subjectId, classId, examType, and totalMarks are required" });
    }
    if (!MARKS_EXAM_TYPES.includes(examType)) {
      return res.status(400).json({ success: false, message: "Invalid exam type" });
    }
    if (totalMarks <= 0) {
      return res.status(400).json({ success: false, message: "Total marks must be greater than 0" });
    }

    const config = await SubjectExamConfig.findOneAndUpdate(
      { subject: subjectId, classRef: classId, examType },
      { totalMarks, setBy: req.user?.id },
      { new: true, upsert: true, runValidators: true }
    );

    return res.json({ success: true, message: "Exam config saved", config });
  } catch (err) {
    console.error("SET SUBJECT EXAM CONFIG ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// GET /api/marks/config?classId=&examType=
export const getSubjectExamConfigs = async (req, res) => {
  try {
    const { classId, examType } = req.query;
    const filter = {};
    if (classId) filter.classRef = classId;
    if (examType) filter.examType = examType;

    const configs = await SubjectExamConfig.find(filter).populate("subject", "name code");
    return res.json({ success: true, configs });
  } catch (err) {
    console.error("GET SUBJECT EXAM CONFIGS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// MARKS UPLOAD (Excel)
//
// Required template:
//   Column A: "Student ID" (matches Student.studentId, e.g. STU-2026-0001)
//   Column B onwards: one column per subject, header = exact Subject name
//
// Each subject column must already have a SubjectExamConfig entry
// for (subject, class, examType) — otherwise that column is rejected
// with a clear error telling the officer which subject is missing
// its total-marks setup.
// ─────────────────────────────────────────────────────────────

// GET /api/marks/template?classId=&examType=
// Returns the exact column headers expected, so the frontend can
// generate a downloadable template with the right subject columns.
export const getUploadTemplate = async (req, res) => {
  try {
    const { classId, examType } = req.query;
    if (!classId || !examType) {
      return res.status(400).json({ success: false, message: "classId and examType are required" });
    }

    const configs = await SubjectExamConfig.find({ classRef: classId, examType }).populate("subject", "name");

    if (configs.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No subjects have been configured for this class and exam type yet. Set total marks for each subject first.",
      });
    }

    return res.json({
      success: true,
      columns: ["Student ID", ...configs.map((c) => c.subject.name)],
      subjects: configs.map((c) => ({ id: c.subject._id, name: c.subject.name, totalMarks: c.totalMarks })),
    });
  } catch (err) {
    console.error("GET UPLOAD TEMPLATE ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// POST /api/marks/upload
// multipart/form-data: file=<xlsx>, classId, examType
export const uploadMarks = async (req, res) => {
  try {
    const { classId, examType } = req.body;

    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }
    if (!classId || !examType) {
      return res.status(400).json({ success: false, message: "classId and examType are required" });
    }
    if (!MARKS_EXAM_TYPES.includes(examType)) {
      return res.status(400).json({ success: false, message: "Invalid exam type" });
    }

    const classDoc = await Class.findById(classId);
    if (!classDoc) {
      return res.status(404).json({ success: false, message: "Class not found" });
    }

    // ── Parse the Excel file ─────────────────────────────────
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    const worksheet = workbook.worksheets[0];

    if (!worksheet) {
      return res.status(400).json({ success: false, message: "The uploaded file has no sheets" });
    }

    // ── Read header row ───────────────────────────────────────
    const headerRow = worksheet.getRow(1);
    const headers = [];
    headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
      headers[colNumber] = String(cell.value || "").trim();
    });

    if (!headers[1] || !/student\s*id/i.test(headers[1])) {
      return res.status(400).json({
        success: false,
        message: 'First column must be "Student ID" — please use the provided template.',
      });
    }

    const subjectColumns = headers
      .map((name, colNumber) => ({ name, colNumber }))
      .filter((h) => h.colNumber > 1 && h.name);

    if (subjectColumns.length === 0) {
      return res.status(400).json({ success: false, message: "No subject columns found after Student ID" });
    }

    // ── Match each subject column to a real Subject + its config ──
    const subjects = await Subject.find({
      name: { $in: subjectColumns.map((c) => c.name) },
    });
    const subjectByName = new Map(subjects.map((s) => [s.name, s]));

    const configs = await SubjectExamConfig.find({
      classRef: classId,
      examType,
      subject: { $in: subjects.map((s) => s._id) },
    });
    const configBySubjectId = new Map(configs.map((c) => [c.subject.toString(), c]));

    const unconfiguredColumns = [];
    for (const col of subjectColumns) {
      const subject = subjectByName.get(col.name);
      if (!subject || !configBySubjectId.has(subject._id.toString())) {
        unconfiguredColumns.push(col.name);
      }
    }
    if (unconfiguredColumns.length > 0) {
      return res.status(400).json({
        success: false,
        message: `These subject columns have no total-marks configured for this class/exam type: ${unconfiguredColumns.join(", ")}. Set them up first, or check for typos in column headers.`,
      });
    }

    // ── Walk every data row ───────────────────────────────────
    const batchId = crypto.randomUUID();
    const errors = [];
    const toUpsert = [];
    let rowsProcessed = 0;

    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
      const row = worksheet.getRow(rowNumber);
      const studentIdCell = row.getCell(1).value;
      const studentIdValue = studentIdCell ? String(studentIdCell).trim() : "";

      if (!studentIdValue) continue; // skip blank rows

      const student = await Student.findOne({ studentId: studentIdValue }).select("_id studentId");
      if (!student) {
        errors.push(`Row ${rowNumber}: Student ID "${studentIdValue}" not found`);
        continue;
      }

      rowsProcessed++;

      for (const col of subjectColumns) {
        const subject = subjectByName.get(col.name);
        const config = configBySubjectId.get(subject._id.toString());
        const rawScore = row.getCell(col.colNumber).value;

        if (rawScore === null || rawScore === undefined || rawScore === "") {
          continue; // no score entered for this subject — skip, don't error
        }

        const score = Number(rawScore);
        if (isNaN(score)) {
          errors.push(`Row ${rowNumber} (${studentIdValue}), ${col.name}: "${rawScore}" is not a number`);
          continue;
        }
        if (score < 0 || score > config.totalMarks) {
          errors.push(`Row ${rowNumber} (${studentIdValue}), ${col.name}: ${score} is out of range (0–${config.totalMarks})`);
          continue;
        }

        toUpsert.push({
          student: student._id,
          subject: subject._id,
          subjectName: subject.name,
          classRef: classId,
          examType,
          marksObtained: score,
          totalMarks: config.totalMarks,
          uploadedBy: req.user?.id,
          uploadBatchId: batchId,
        });
      }
    }

    if (toUpsert.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid marks could be extracted from this file",
        errors,
      });
    }

    // ── Bulk upsert — re-uploading the same exam updates existing records ──
    const bulkOps = toUpsert.map((record) => ({
      updateOne: {
        filter: { student: record.student, subject: record.subject, examType: record.examType },
        update: { $set: record },
        upsert: true,
      },
    }));

    const result = await MarksRecord.bulkWrite(bulkOps);

    return res.status(201).json({
      success: true,
      message: `Processed ${rowsProcessed} student row(s), ${toUpsert.length} mark(s) saved`,
      batchId,
      rowsProcessed,
      marksSaved: toUpsert.length,
      errors, // partial errors don't block the rest — surfaced for the officer to review
      result: {
        inserted: result.upsertedCount,
        updated: result.modifiedCount,
      },
    });
  } catch (err) {
    console.error("UPLOAD MARKS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/marks/student/:studentId
// Returns all marks for a student, grouped by exam type — used by
// the student's own view, parent view, and class teacher review.
// ─────────────────────────────────────────────────────────────
export const getStudentMarks = async (req, res) => {
  try {
    const records = await MarksRecord.find({ student: req.params.studentId })
      .populate("subject", "name code")
      .sort({ examType: 1, subjectName: 1 });

    const grouped = MARKS_EXAM_TYPES.reduce((acc, type) => {
      acc[type] = records.filter((r) => r.examType === type);
      return acc;
    }, {});

    return res.json({ success: true, marks: grouped });
  } catch (err) {
    console.error("GET STUDENT MARKS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};
