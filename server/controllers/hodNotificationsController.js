import Faculty from "../models/Faculty.js";
import Student from "../models/Student.js";
import Department from "../models/Department.js";
import MarksRecord from "../models/MarksRecord.js";
import Attendance from "../models/Attendance.js";
import { resolveScopedDepartmentIds, getScopedStudents } from "../utils/hodScope.js";

// ─────────────────────────────────────────────────────────────
// GET /api/hod/notifications?days=14
//
// IMPORTANT — design note (flagged, not hidden):
// This project has no persisted Notification model or per-user
// read/unread state. Rather than bolt a whole new notification
// pipeline onto admission/faculty-creation/marks-upload flows
// (which would mean touching several already-working controllers
// outside the HOD module), this endpoint DERIVES the four
// notification types straight from existing data, computed fresh
// on every request:
//   • New Teacher Joined   → Faculty docs created recently in scope
//   • Student Admission    → Student docs created recently in scope
//   • Attendance Shortage  → students below the attendance threshold
//   • Result Published     → recent MarksRecord upload batches
// There is no "mark as read" — it's a rolling feed, not an inbox.
// If a true push/read-state notification system is wanted later,
// that's a bigger, separate feature spanning multiple modules.
// ─────────────────────────────────────────────────────────────
const ATTENDANCE_SHORTAGE_THRESHOLD = 75;

export const getHODNotifications = async (req, res) => {
  try {
    const deptObjectIds = resolveScopedDepartmentIds(req);
    const days = Number(req.query.days) > 0 ? Number(req.query.days) : 14;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const departments = await Department.find({ _id: { $in: deptObjectIds } }).select("name").lean();
    const deptNames = departments.map((d) => d.name);

    const students = await getScopedStudents(deptObjectIds);
    const studentObjectIds = students.map((s) => s._id);
    const studentMap = Object.fromEntries(students.map((s) => [s._id.toString(), s]));

    // ── New Teacher Joined ───────────────────────────────────
    const newTeachers = await Faculty.find({
      department: { $in: deptNames },
      createdAt: { $gte: since },
    })
      .populate("userId", "name")
      .sort({ createdAt: -1 })
      .lean();

    // ── Student Admission ────────────────────────────────────
    const newStudents = await Student.find({
      _id: { $in: studentObjectIds },
      createdAt: { $gte: since },
    })
      .populate("userId", "name")
      .sort({ createdAt: -1 })
      .lean();

    // ── Attendance Shortage ──────────────────────────────────
    let shortageStudents = [];
    if (studentObjectIds.length > 0) {
      const perStudentAttendance = await Attendance.aggregate([
        { $match: { studentId: { $in: studentObjectIds } } },
        {
          $group: {
            _id: "$studentId",
            total: { $sum: 1 },
            present: { $sum: { $cond: [{ $eq: ["$status", "Present"] }, 1, 0] } },
          },
        },
      ]);

      shortageStudents = perStudentAttendance
        .map((a) => ({
          studentId: a._id.toString(),
          percent: a.total > 0 ? Math.round((a.present / a.total) * 100) : 0,
        }))
        .filter((a) => a.percent < ATTENDANCE_SHORTAGE_THRESHOLD)
        .map((a) => ({
          ...a,
          name: studentMap[a.studentId]?._userName || "Unknown",
          rollNo: studentMap[a.studentId]?.rollNo || "—",
        }))
        .sort((a, b) => a.percent - b.percent);
    }

    // ── Result Published (recent marks upload batches) ───────
    let recentBatches = [];
    if (studentObjectIds.length > 0) {
      recentBatches = await MarksRecord.aggregate([
        { $match: { student: { $in: studentObjectIds }, createdAt: { $gte: since } } },
        {
          $group: {
            _id: "$uploadBatchId",
            examType: { $first: "$examType" },
            subjectName: { $first: "$subjectName" },
            count: { $sum: 1 },
            latest: { $max: "$createdAt" },
          },
        },
        { $sort: { latest: -1 } },
        { $limit: 10 },
      ]);
    }

    // ── Assemble a single chronological feed ─────────────────
    const items = [
      ...newTeachers.map((t) => ({
        type: "new_teacher",
        message: `${t.userId?.name || "A new teacher"} joined the ${t.department} department`,
        time: t.createdAt,
      })),
      ...newStudents.map((s) => ({
        type: "student_admission",
        message: `${s.userId?.name || "A new student"} was admitted (${studentMap[s._id.toString()]?._departmentName || "—"})`,
        time: s.createdAt,
      })),
      ...shortageStudents.slice(0, 15).map((s) => ({
        type: "attendance_shortage",
        message: `${s.name} (${s.rollNo}) is at ${s.percent}% attendance — below the ${ATTENDANCE_SHORTAGE_THRESHOLD}% threshold`,
        time: null, // this is a current-state alert, not a dated event
      })),
      ...recentBatches.map((b) => ({
        type: "result_published",
        message: `Results published: ${b.subjectName || "a subject"} — ${b.examType} (${b.count} student${b.count !== 1 ? "s" : ""})`,
        time: b.latest,
      })),
    ];

    // Dated items sorted newest-first; undated (shortage alerts) pinned to top
    items.sort((a, b) => {
      if (!a.time && !b.time) return 0;
      if (!a.time) return -1;
      if (!b.time) return 1;
      return new Date(b.time) - new Date(a.time);
    });

    res.json({ success: true, items, thresholdPercent: ATTENDANCE_SHORTAGE_THRESHOLD, sinceDays: days });
  } catch (err) {
    console.error("GET HOD NOTIFICATIONS ERROR:", err);
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
};
