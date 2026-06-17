import express from "express";
import User from "../models/User.js";
import Faculty from "../models/Faculty.js";
import Student from "../models/Student.js";
import Course from "../models/Course.js";
import Assignment from "../models/Assignment.js";
import Attendance from "../models/Attendance.js";
import Activity from "../models/Activity.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

// ─────────────────────────────────────────────────────────────
// GET /api/faculty/all          (admin)
// ─────────────────────────────────────────────────────────────
router.get("/all", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const faculty = await Faculty.find()
      .populate("userId", "name email isActive createdAt")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, faculty });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/faculty/profile      (faculty — own profile)
// ─────────────────────────────────────────────────────────────
router.get("/profile", protect, authorizeRoles("faculty"), async (req, res) => {
  try {
    const faculty = await Faculty.findOne({ userId: req.user.id })
      .populate("userId", "name email createdAt");

    if (!faculty) {
      return res.status(404).json({ success: false, message: "Faculty profile not found" });
    }

    res.json({ success: true, faculty });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/faculty/profile/:facultyId   (admin)
// ─────────────────────────────────────────────────────────────
router.get("/profile/:facultyId", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const faculty = await Faculty.findById(req.params.facultyId)
      .populate("userId", "name email isActive createdAt");

    if (!faculty) {
      return res.status(404).json({ success: false, message: "Faculty not found" });
    }

    res.json({ success: true, faculty });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// PUT /api/faculty/update       (faculty — own profile)
// ─────────────────────────────────────────────────────────────
router.put("/update", protect, authorizeRoles("faculty"), async (req, res) => {
  try {
    const allowed = ["phone", "currentAddress", "permanentAddress", "subjects"];
    const updates = {};
    allowed.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    if (req.body.name) {
      await User.findByIdAndUpdate(req.user.id, { name: req.body.name });
    }

    const faculty = await Faculty.findOneAndUpdate(
      { userId: req.user.id },
      { $set: updates },
      { new: true }
    ).populate("userId", "name email");

    res.json({ success: true, faculty });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// PUT /api/faculty/update/:facultyId   (admin)
// ─────────────────────────────────────────────────────────────
router.put("/update/:facultyId", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const { name, email, ...profileFields } = req.body;

    const faculty = await Faculty.findById(req.params.facultyId);
    if (!faculty) {
      return res.status(404).json({ success: false, message: "Faculty not found" });
    }

    if (name || email) {
      await User.findByIdAndUpdate(faculty.userId, { name, email });
    }

    const updated = await Faculty.findByIdAndUpdate(
      req.params.facultyId,
      { $set: profileFields },
      { new: true }
    ).populate("userId", "name email");

    res.json({ success: true, message: "Faculty updated", faculty: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// DELETE /api/faculty/delete/:facultyId   (admin)
// ─────────────────────────────────────────────────────────────
router.delete("/delete/:facultyId", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const faculty = await Faculty.findById(req.params.facultyId);
    if (!faculty) {
      return res.status(404).json({ success: false, message: "Faculty not found" });
    }

    await User.findByIdAndDelete(faculty.userId);
    await Faculty.findByIdAndDelete(req.params.facultyId);

    res.json({ success: true, message: "Faculty deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/faculty/dashboard    (faculty)
// ─────────────────────────────────────────────────────────────
router.get("/dashboard", protect, authorizeRoles("faculty"), async (req, res) => {
  try {
    const totalStudents    = await Student.countDocuments();
    const totalCourses     = await Course.countDocuments();
    const totalAssignments = await Assignment.countDocuments();

    const attendanceData = await Attendance.find();
    const attendance =
      attendanceData.length > 0
        ? Math.round(
            attendanceData.reduce((sum, a) => sum + a.percentage, 0) /
              attendanceData.length
          )
        : 0;

    const activities = await Activity.find().sort({ createdAt: -1 }).limit(5);

    res.json({
      success: true,
      stats: { courses: totalCourses, students: totalStudents, assignments: totalAssignments, attendance },
      activities,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
