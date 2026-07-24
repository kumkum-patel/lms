import mongoose from "mongoose";
import Class from "../models/Class.js";
import Student from "../models/Student.js";
import Faculty from "../models/Faculty.js";
import Attendance from "../models/Attendance.js";
import MarksRecord from "../models/MarksRecord.js";

// ─────────────────────────────────────────────────────────────
// GET /api/hod/my-departments
// Lightweight endpoint the frontend uses for headers/breadcrumbs/
// the department switcher — just the HOD's own assigned departments.
// ─────────────────────────────────────────────────────────────
export const getMyDepartments = async (req, res) => {
  res.json({ success: true, departments: req.hodFaculty.hodDepartments });
};

// ─────────────────────────────────────────────────────────────
// GET /api/hod/profile
// The HOD's own profile — Faculty spec has no stored "designation"
// field, so it's derived here from the role flags rather than
// invented as fake stored data.
// ─────────────────────────────────────────────────────────────
export const getHODProfile = async (req, res) => {
  try {
    const f = req.hodFaculty;

    let designation = "Teacher";
    if (f.isHOD && f.isClassTeacher) designation = "Head of Department & Class Teacher";
    else if (f.isHOD) designation = "Head of Department";
    else if (f.isClassTeacher) designation = "Class Teacher";

    res.json({
      success: true,
      profile: {
        name: f.userId?.name,
        email: f.userId?.email,
        phone: f.phone || "—",
        teacherId: f.teacherId || "—",
        qualification: f.qualification || "—",
        experience: f.experience || "—",
        joiningDate: f.joiningDate || "—",
        designation,
        departmentsAssigned: f.hodDepartments,
      },
    });
  } catch (err) {
    console.error("GET HOD PROFILE ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};
// Everything below is scoped to req.hodDepartmentIds /
// req.hodDepartmentNames (set by the requireHOD middleware) —
// an HOD only ever sees data for departments assigned to them.
// ─────────────────────────────────────────────────────────────
export const getHODDashboard = async (req, res) => {
  try {
    const deptIds = req.hodDepartmentIds;
    const deptObjectIds = deptIds.map((id) => new mongoose.Types.ObjectId(id));
    const deptNames = req.hodDepartmentNames;

    // ── Classes in scope ─────────────────────────────────────
    const classes = await Class.find({ department: { $in: deptObjectIds } })
      .select("_id name section department")
      .lean();
    const classIds = classes.map((c) => c._id);

    // ── Students in scope ────────────────────────────────────
    // Student.departmentRef is the "proper" reference, but older
    // records may only have classRef set — match on either so
    // nothing is silently missed.
    const studentFilter = {
      $or: [
        { departmentRef: { $in: deptObjectIds } },
        { classRef: { $in: classIds } },
      ],
    };
    const studentIds = await Student.find(studentFilter).select("_id").lean();
    const studentObjectIds = studentIds.map((s) => s._id);
    const totalStudents = studentObjectIds.length;

    // ── Teachers in scope ────────────────────────────────────
    // Faculty.department is stored as a plain name string
    // (same convention used by DepartmentFacultyList.jsx), so we
    // match against department NAMES, not ids.
    const totalTeachers = await Faculty.countDocuments({ department: { $in: deptNames } });

    // ── Classes count ────────────────────────────────────────
    const totalClasses = classes.length;

    // ── Attendance % (overall, across all marked records for
    //    students in scope) ───────────────────────────────────
    let attendancePercent = 0;
    if (studentObjectIds.length > 0) {
      const attendanceAgg = await Attendance.aggregate([
        { $match: { studentId: { $in: studentObjectIds } } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            present: { $sum: { $cond: [{ $eq: ["$status", "Present"] }, 1, 0] } },
          },
        },
      ]);
      if (attendanceAgg.length > 0 && attendanceAgg[0].total > 0) {
        attendancePercent = Math.round((attendanceAgg[0].present / attendanceAgg[0].total) * 100);
      }
    }

    // ── Average marks % (across all MarksRecord rows for
    //    students in scope) ──────────────────────────────────
    let averageMarksPercent = 0;
    if (studentObjectIds.length > 0) {
      const marksAgg = await MarksRecord.aggregate([
        { $match: { student: { $in: studentObjectIds } } },
        {
          $project: {
            pct: { $multiply: [{ $divide: ["$marksObtained", "$totalMarks"] }, 100] },
          },
        },
        { $group: { _id: null, avgPct: { $avg: "$pct" } } },
      ]);
      if (marksAgg.length > 0) {
        averageMarksPercent = Math.round(marksAgg[0].avgPct || 0);
      }
    }

    // ── Pending Approvals ─────────────────────────────────────
    // No approval-workflow model exists yet in this project (no
    // leave requests / sign-off queue tied to HOD). Wired up as 0
    // for now rather than fabricating a number — this is the hook
    // point to plug in a real "PendingApproval" collection later
    // if/when that workflow gets built.
    const pendingApprovals = 0;

    // ── Recent activity, scoped to department ────────────────
    const [recentAttendance, recentMarks] = await Promise.all([
      Attendance.find({ studentId: { $in: studentObjectIds } })
        .sort({ createdAt: -1 })
        .limit(5)
        .select("subject date status createdAt"),
      MarksRecord.find({ student: { $in: studentObjectIds } })
        .sort({ createdAt: -1 })
        .limit(5)
        .select("subjectName examType marksObtained totalMarks createdAt"),
    ]);

    const activities = [
      ...recentAttendance.map((a) => ({
        message: `Attendance marked for ${a.subject} on ${a.date}`,
        time: a.createdAt,
      })),
      ...recentMarks.map((m) => ({
        message: `Marks uploaded: ${m.subjectName || "Subject"} — ${m.examType} (${m.marksObtained}/${m.totalMarks})`,
        time: m.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .slice(0, 10);

    res.json({
      success: true,
      departments: req.hodFaculty.hodDepartments,
      stats: {
        totalStudents,
        totalTeachers,
        totalClasses,
        attendancePercent,
        averageMarksPercent,
        pendingApprovals,
      },
      activities,
    });
  } catch (err) {
    console.error("HOD DASHBOARD ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};
