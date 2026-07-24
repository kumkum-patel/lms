import Faculty from "../models/Faculty.js";
import Student from "../models/Student.js";
import Class from "../models/Class.js";
import Year from "../models/Year.js";
import Semester from "../models/Semester.js";
import Subject from "../models/Subject.js";
import MarksRecord from "../models/MarksRecord.js";
import { resolveScopedDepartmentIds } from "../utils/hodScope.js";

// resolveScopedDepartmentIds is now shared via utils/hodScope.js (also
// used by hodAttendanceResultsController.js) so the department-ownership
// check can't drift between the two controllers.

// ─────────────────────────────────────────────────────────────
// GET /api/hod/teachers?departmentId=&search=
// Faculty.department is stored as a plain name string (see
// hodAccessMiddleware notes), so this filters by NAME, resolved
// from whichever department id(s) are in scope.
// View / search / filter only — no delete, no salary, no create,
// per the HOD module spec.
// ─────────────────────────────────────────────────────────────
export const getHODTeachers = async (req, res) => {
  try {
    const deptObjectIds = resolveScopedDepartmentIds(req);
    const { search } = req.query;

    // Map the in-scope department ids -> their names, since Faculty
    // stores department as a name string.
    const Department = (await import("../models/Department.js")).default;
    const scopedDepts = await Department.find({ _id: { $in: deptObjectIds } }).select("name");
    const deptNames = scopedDepts.map((d) => d.name);

    const filter = { department: { $in: deptNames } };

    let teachers = await Faculty.find(filter)
      .populate("userId", "name email isActive")
      .sort({ createdAt: -1 })
      .lean();

    if (search && search.trim()) {
      const term = search.trim().toLowerCase();
      teachers = teachers.filter(
        (t) =>
          t.userId?.name?.toLowerCase().includes(term) ||
          t.userId?.email?.toLowerCase().includes(term) ||
          t.teacherId?.toLowerCase().includes(term)
      );
    }

    res.json({ success: true, teachers });
  } catch (err) {
    console.error("GET HOD TEACHERS ERROR:", err);
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/hod/students?departmentId=&year=&semester=&section=&search=
// View / search / filter only — no delete.
// ─────────────────────────────────────────────────────────────
export const getHODStudents = async (req, res) => {
  try {
    const deptObjectIds = resolveScopedDepartmentIds(req);
    const { year, semester, section, search } = req.query;

    // Resolve classIds in scope (optionally narrowed by year/semester/section)
    const classFilter = { department: { $in: deptObjectIds } };
    if (section && section.trim()) classFilter.section = section.trim();

    let classesInScope = await Class.find(classFilter)
      .populate("year", "name")
      .populate("semester", "name")
      .lean();

    if (year && year.trim()) {
      classesInScope = classesInScope.filter((c) => c.year?.name === year.trim());
    }
    if (semester && semester.trim()) {
      classesInScope = classesInScope.filter((c) => c.semester?.name === semester.trim());
    }
    const classIds = classesInScope.map((c) => c._id);

    const studentFilter = {
      $or: [
        { departmentRef: { $in: deptObjectIds } },
        { classRef: { $in: classIds } },
      ],
    };

    let students = await Student.find(studentFilter)
      .populate("userId", "name email isActive")
      .populate("classRef", "name section")
      .populate("departmentRef", "name")
      .sort({ createdAt: -1 })
      .lean();

    // If year/semester/section filters were applied, narrow further to
    // students whose classRef is actually one of the filtered classes.
    if ((year && year.trim()) || (semester && semester.trim()) || (section && section.trim())) {
      const classIdSet = new Set(classIds.map((id) => id.toString()));
      students = students.filter((s) => s.classRef && classIdSet.has(s.classRef._id.toString()));
    }

    if (search && search.trim()) {
      const term = search.trim().toLowerCase();
      students = students.filter(
        (s) =>
          s.userId?.name?.toLowerCase().includes(term) ||
          s.userId?.email?.toLowerCase().includes(term) ||
          s.rollNo?.toLowerCase().includes(term) ||
          s.prn?.toLowerCase().includes(term)
      );
    }

    res.json({ success: true, students });
  } catch (err) {
    console.error("GET HOD STUDENTS ERROR:", err);
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/hod/classes?departmentId=
// ─────────────────────────────────────────────────────────────
export const getHODClasses = async (req, res) => {
  try {
    const deptObjectIds = resolveScopedDepartmentIds(req);

    const classes = await Class.find({ department: { $in: deptObjectIds } })
      .populate("department", "name departmentCode")
      .populate("year", "name")
      .populate("semester", "name")
      .populate({
        path: "classTeacher",
        select: "userId",
        populate: { path: "userId", select: "name email" },
      })
      .sort({ createdAt: -1 })
      .lean();

    // Attach a quick student headcount per class
    const classIds = classes.map((c) => c._id);
    const counts = await Student.aggregate([
      { $match: { classRef: { $in: classIds } } },
      { $group: { _id: "$classRef", count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(counts.map((c) => [c._id.toString(), c.count]));

    const withCounts = classes.map((c) => ({
      ...c,
      studentCount: countMap[c._id.toString()] || 0,
    }));

    res.json({ success: true, classes: withCounts });
  } catch (err) {
    console.error("GET HOD CLASSES ERROR:", err);
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/hod/subjects?departmentId=
// Chain: Department -> Year -> Semester -> Subject.
// Includes a lightweight stat per subject: how many marks records
// exist and the average % across them (scoped to this department).
// ─────────────────────────────────────────────────────────────
export const getHODSubjects = async (req, res) => {
  try {
    const deptObjectIds = resolveScopedDepartmentIds(req);

    const years = await Year.find({ departmentId: { $in: deptObjectIds } }).select("_id name departmentId");
    const yearIds = years.map((y) => y._id);

    const semesters = await Semester.find({ yearId: { $in: yearIds } }).select("_id name yearId");
    const semesterIds = semesters.map((s) => s._id);

    const subjects = await Subject.find({ semester: { $in: semesterIds } })
      .populate("semester", "name")
      .lean();

    const subjectIds = subjects.map((s) => s._id);
    const stats = await MarksRecord.aggregate([
      { $match: { subject: { $in: subjectIds } } },
      {
        $project: {
          subject: 1,
          pct: { $multiply: [{ $divide: ["$marksObtained", "$totalMarks"] }, 100] },
        },
      },
      { $group: { _id: "$subject", avgPct: { $avg: "$pct" }, count: { $sum: 1 } } },
    ]);
    const statMap = Object.fromEntries(
      stats.map((s) => [s._id.toString(), { avgPct: Math.round(s.avgPct || 0), recordCount: s.count }])
    );

    const withStats = subjects.map((s) => ({
      ...s,
      stats: statMap[s._id.toString()] || { avgPct: null, recordCount: 0 },
    }));

    res.json({ success: true, subjects: withStats });
  } catch (err) {
    console.error("GET HOD SUBJECTS ERROR:", err);
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
};
