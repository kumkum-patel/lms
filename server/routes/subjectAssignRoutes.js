import express from "express";
import SubjectAssignment from "../models/SubjectAssignment.js";
import Faculty           from "../models/Faculty.js";
import Department        from "../models/Department.js";
import Year              from "../models/Year.js";
import Semester          from "../models/Semester.js";
import Subject           from "../models/Subject.js";

const router = express.Router();

// ─────────────────────────────────────────────────────────────
// GET /api/subject-assign/courses
// Returns all departments (courses) for the dropdown
// ─────────────────────────────────────────────────────────────
router.get("/courses", async (req, res) => {
  try {
    const departments = await Department.find().sort({ name: 1 });
    res.json({ success: true, courses: departments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/subject-assign/years/:departmentId
// Returns years for a department
// ─────────────────────────────────────────────────────────────
router.get("/years/:departmentId", async (req, res) => {
  try {
    const years = await Year.find({ departmentId: req.params.departmentId });
    res.json({ success: true, years });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/subject-assign/semesters/:yearId
// ─────────────────────────────────────────────────────────────
router.get("/semesters/:yearId", async (req, res) => {
  try {
    const semesters = await Semester.find({ yearId: req.params.yearId });
    res.json({ success: true, semesters });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/subject-assign/subjects/:semesterId
// ─────────────────────────────────────────────────────────────
router.get("/subjects/:semesterId", async (req, res) => {
  try {
    const subjects = await Subject.find({ semester: req.params.semesterId });
    res.json({ success: true, subjects });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/subject-assign/faculty
// All faculty for the dropdown
// ─────────────────────────────────────────────────────────────
router.get("/faculty", async (req, res) => {
  try {
    // Support both old Faculty model and new User-based Faculty model
    const faculty = await Faculty.find()
      .populate("userId", "name email")
      .sort({ createdAt: -1 });

    res.json({ success: true, faculty });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/subject-assign/assign
// Admin assigns a subject to a faculty member
// Body: { facultyId, subjectId, course, year, semester }
// ─────────────────────────────────────────────────────────────
router.post("/assign", async (req, res) => {
  try {
    const {
      facultyId, subjectId,
      course, year, semester,
      facultyName, subjectName,
    } = req.body;

    // Check duplicate
    const exists = await SubjectAssignment.findOne({ facultyId, subjectId });
    if (exists) {
      return res.status(400).json({
        success: false,
        message: "This subject is already assigned to this faculty",
      });
    }

    const assignment = await SubjectAssignment.create({
      facultyId,
      subjectId,
      facultyName,
      subjectName,
      course,
      year,
      semester,
      assignedBy: req.user?.id,
    });

    return res.status(201).json({
      success: true,
      message: `"${subjectName}" assigned to ${facultyName} ✅`,
      assignment,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Subject already assigned to this faculty",
      });
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/subject-assign/all
// All assignments — for admin view
// ─────────────────────────────────────────────────────────────
router.get("/all", async (req, res) => {
  try {
    const assignments = await SubjectAssignment.find()
      .populate("facultyId", "department teacherId userId")
      .populate("subjectId", "name code")
      .sort({ createdAt: -1 });

    res.json({ success: true, assignments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/subject-assign/faculty/:facultyId
// All subjects assigned to a specific faculty
// Used by faculty dashboard → MyCourses page
// ─────────────────────────────────────────────────────────────
router.get("/faculty/:facultyId", async (req, res) => {
  try {
    const assignments = await SubjectAssignment.find({
      facultyId: req.params.facultyId,
    }).populate("subjectId", "name code credits");

    res.json({
      success:      true,
      assignments,
      totalSubjects: assignments.length,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// DELETE /api/subject-assign/remove/:id
// Admin removes an assignment
// ─────────────────────────────────────────────────────────────
router.delete("/remove/:id", async (req, res) => {
  try {
    await SubjectAssignment.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Assignment removed ✅" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;