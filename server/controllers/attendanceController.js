import Attendance from "../models/Attendance.js";

// ─────────────────────────────────────────────────────────────
// POST /api/attendance/add
// Mark single attendance — prevents duplicate via unique index
// ─────────────────────────────────────────────────────────────
export const addAttendance = async (req, res) => {
  try {
    const { studentId, subject, date, status, markedBy } = req.body;

    const month = date?.substring(0, 7);

    const record = await Attendance.create({
      studentId,
      subject,
      date,
      month,
      status,
      markedBy,
    });

    return res.status(201).json({ success: true, message: "Attendance marked ✅", record });

  } catch (err) {
    // MongoDB duplicate key error code
    if (err.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Attendance already marked for this student on this date ❗",
      });
    }
    console.error("ADD ATTENDANCE ERROR:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/attendance/bulk
// Mark attendance for multiple students at once
// ─────────────────────────────────────────────────────────────
export const bulkAttendance = async (req, res) => {
  try {
    const { records } = req.body;

    if (!records || records.length === 0) {
      return res.status(400).json({ success: false, message: "No records provided" });
    }

    let inserted = 0;
    let duplicates = 0;
    const errors = [];

    for (const record of records) {
      try {
        await Attendance.create({
          studentId: record.studentId,
          subject:   record.subject,
          date:      record.date,
          month:     record.date?.substring(0, 7),
          status:    record.status || "Present",
          markedBy:  record.markedBy,
        });
        inserted++;
      } catch (err) {
        if (err.code === 11000) {
          duplicates++;
        } else {
          errors.push({ studentId: record.studentId, error: err.message });
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: `Attendance saved — ${inserted} inserted, ${duplicates} skipped (duplicates)`,
      inserted,
      duplicates,
      errors,
    });

  } catch (err) {
    console.error("BULK ATTENDANCE ERROR:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/attendance/student/:id
// Basic list of all attendance records for a student
// ─────────────────────────────────────────────────────────────
export const getStudentAttendance = async (req, res) => {
  try {
    const data = await Attendance.find({ studentId: req.params.id })
      .sort({ date: -1 });

    return res.json({ success: true, records: data });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/attendance/analytics/:studentId
// Full analytics — overall %, subject-wise, monthly breakdown
// ─────────────────────────────────────────────────────────────
export const getStudentAnalytics = async (req, res) => {
  try {
    const { studentId } = req.params;

    // ── 1. Overall attendance percentage ─────────────────────
    const overallResult = await Attendance.aggregate([
      { $match: { studentId: new mongoose.Types.ObjectId(studentId) } },
      {
        $group: {
          _id: null,
          total:   { $sum: 1 },
          present: {
            $sum: { $cond: [{ $eq: ["$status", "Present"] }, 1, 0] },
          },
        },
      },
      {
        $project: {
          total:      1,
          present:    1,
          absent:     { $subtract: ["$total", "$present"] },
          percentage: {
            $round: [
              { $multiply: [{ $divide: ["$present", "$total"] }, 100] },
              1,
            ],
          },
        },
      },
    ]);

    const overall = overallResult[0] || { total: 0, present: 0, absent: 0, percentage: 0 };

    // ── 2. Subject-wise attendance ────────────────────────────
    const subjectWise = await Attendance.aggregate([
      { $match: { studentId: new mongoose.Types.ObjectId(studentId) } },
      {
        $group: {
          _id:     "$subject",
          total:   { $sum: 1 },
          present: {
            $sum: { $cond: [{ $eq: ["$status", "Present"] }, 1, 0] },
          },
        },
      },
      {
        $project: {
          subject:    "$_id",
          total:      1,
          present:    1,
          absent:     { $subtract: ["$total", "$present"] },
          percentage: {
            $round: [
              { $multiply: [{ $divide: ["$present", "$total"] }, 100] },
              1,
            ],
          },
        },
      },
      { $sort: { percentage: 1 } }, // lowest first → warnings visible at top
    ]);

    // ── 3. Monthly attendance breakdown ───────────────────────
    const monthly = await Attendance.aggregate([
      { $match: { studentId: new mongoose.Types.ObjectId(studentId) } },
      {
        $group: {
          _id:     "$month",
          total:   { $sum: 1 },
          present: {
            $sum: { $cond: [{ $eq: ["$status", "Present"] }, 1, 0] },
          },
        },
      },
      {
        $project: {
          month:      "$_id",
          total:      1,
          present:    1,
          absent:     { $subtract: ["$total", "$present"] },
          percentage: {
            $round: [
              { $multiply: [{ $divide: ["$present", "$total"] }, 100] },
              1,
            ],
          },
        },
      },
      { $sort: { month: 1 } },
    ]);

    // ── 4. Warning — subjects below 75% ──────────────────────
    const warnings = subjectWise.filter((s) => s.percentage < 75);

    // ── 5. Classes needed to reach 75% (per warning subject) ─
    const warningsWithRequired = warnings.map((s) => {
      // Formula: (0.75 * (total + x)) = present + x  → x = (0.75*total - present) / 0.25
      const classesNeeded = Math.ceil((0.75 * s.total - s.present) / 0.25);
      return { ...s, classesNeeded: Math.max(0, classesNeeded) };
    });

    return res.status(200).json({
      success: true,
      overall,
      subjectWise,
      monthly,
      warnings: warningsWithRequired,
      hasWarning: warnings.length > 0,
    });

  } catch (err) {
    console.error("ANALYTICS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/attendance/all
// All records — for faculty/admin view with filters
// ─────────────────────────────────────────────────────────────
export const getAllAttendance = async (req, res) => {
  try {
    const { date, subject } = req.query;
    const filter = {};
    if (date)    filter.date    = date;
    if (subject) filter.subject = subject;

    const data = await Attendance.find(filter)
      .populate("studentId", "fullName name email rollNo course year")
      .sort({ date: -1 });

    return res.json({ success: true, records: data });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/attendance/update/:id
// Update a single record's status
// ─────────────────────────────────────────────────────────────
export const updateAttendance = async (req, res) => {
  try {
    const { status } = req.body;

    const updated = await Attendance.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Record not found" });
    }

    return res.json({ success: true, message: "Updated ✅", record: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// DELETE /api/attendance/delete/:id
// ─────────────────────────────────────────────────────────────
export const deleteAttendance = async (req, res) => {
  try {
    await Attendance.findByIdAndDelete(req.params.id);
    return res.json({ success: true, message: "Deleted ✅" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/attendance/class-analytics
// Faculty view — attendance summary for a subject on a date
// ─────────────────────────────────────────────────────────────
export const getClassAnalytics = async (req, res) => {
  try {
    const { subject, date } = req.query;
    const filter = {};
    if (subject) filter.subject = subject;
    if (date)    filter.date    = date;

    const result = await Attendance.aggregate([
      { $match: filter },
      {
        $group: {
          _id:     null,
          total:   { $sum: 1 },
          present: { $sum: { $cond: [{ $eq: ["$status", "Present"] }, 1, 0] } },
        },
      },
      {
        $project: {
          total:      1,
          present:    1,
          absent:     { $subtract: ["$total", "$present"] },
          percentage: {
            $round: [
              { $multiply: [{ $divide: ["$present", "$total"] }, 100] },
              1,
            ],
          },
        },
      },
    ]);

    return res.json({
      success: true,
      analytics: result[0] || { total: 0, present: 0, absent: 0, percentage: 0 },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// needed for aggregation $match with ObjectId
import mongoose from "mongoose";
