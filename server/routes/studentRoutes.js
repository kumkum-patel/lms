import express from "express";
import User from "../models/User.js";
import Student from "../models/Student.js";
import Activity from "../models/Activity.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

// ─────────────────────────────────────────────────────────────
// GET /api/students/all         (admin)
// Returns students with their User info populated
// ─────────────────────────────────────────────────────────────
router.get("/all", protect, authorizeRoles("admin", "faculty"), async (req, res) => {
  try {
    const students = await Student.find()
      .populate("userId", "name email isActive createdAt")
      .sort({ createdAt: -1 });

    res.json({ success: true, students });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/students/filter?course=&year=&classRef=   (admin / faculty)
// ─────────────────────────────────────────────────────────────
router.get("/filter", protect, authorizeRoles("admin", "faculty"), async (req, res) => {
  try {
    const { course, year, classRef } = req.query;
    const filter = {};
    if (course) filter.course = course;
    if (year)   filter.year = year;
    if (classRef) filter.classRef = classRef;

    const students = await Student.find(filter)
      .populate("userId", "name email");

    res.json({ success: true, students });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/students/dashboard   (student — own data)
// ─────────────────────────────────────────────────────────────
router.get("/dashboard", protect, authorizeRoles("student"), async (req, res) => {
  try {
    // req.user.id is the User._id from JWT
    const student = await Student.findOne({ userId: req.user.id })
      .populate("userId", "name email");

    if (!student) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }

    const activities = await Activity.find().sort({ createdAt: -1 }).limit(5);

    res.json({
      success: true,
      stats: {
        courses:     student.courses?.length || 0,
        assignments: 0,   // wire up later
        attendance:  85,
        grade:       "A",
      },
      activities,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/students/profile     (student — own profile)
// ─────────────────────────────────────────────────────────────
router.get("/profile", protect, authorizeRoles("student"), async (req, res) => {
  try {
    const student = await Student.findOne({ userId: req.user.id })
      .populate("userId", "name email createdAt");

    if (!student) {
      return res.status(404).json({ success: false, message: "Profile not found" });
    }

    res.json({ success: true, student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/students/profile/:studentId   (admin — view any student)
// ─────────────────────────────────────────────────────────────
router.get("/profile/:studentId", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const student = await Student.findById(req.params.studentId)
      .populate("userId", "name email isActive createdAt");

    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }

    res.json({ success: true, student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// PUT /api/students/update      (student — update own profile)
// ─────────────────────────────────────────────────────────────
router.put("/update", protect, authorizeRoles("student"), async (req, res) => {
  try {
    // Fields the student is allowed to update on their own profile
    const allowed = ["phone", "address", "prn", "rollNo"];
    const updates = {};
    allowed.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    // Allow name update on the User document
    if (req.body.name) {
      await User.findByIdAndUpdate(req.user.id, { name: req.body.name });
    }

    const student = await Student.findOneAndUpdate(
      { userId: req.user.id },
      { $set: updates },
      { new: true }
    ).populate("userId", "name email");

    res.json({ success: true, student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// PUT /api/students/update/:studentId   (admin — update any student)
// ─────────────────────────────────────────────────────────────
router.put("/update/:studentId", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const { name, email, ...profileFields } = req.body;

    const student = await Student.findById(req.params.studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }

    // Update User fields if provided
    if (name || email) {
      await User.findByIdAndUpdate(student.userId, { name, email });
    }

    const updated = await Student.findByIdAndUpdate(
      req.params.studentId,
      { $set: profileFields },
      { new: true }
    ).populate("userId", "name email");

    res.json({ success: true, message: "Student updated", student: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// DELETE /api/students/delete/:studentId   (admin)
// Deletes both Student profile AND User account
// ─────────────────────────────────────────────────────────────
router.delete("/delete/:studentId", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const student = await Student.findById(req.params.studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }

    await User.findByIdAndDelete(student.userId);
    await Student.findByIdAndDelete(req.params.studentId);
    await Activity.create({ message: "Student account deleted" });

    res.json({ success: true, message: "Student deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/students/my-courses    (student)
// ─────────────────────────────────────────────────────────────
router.get("/my-courses", protect, authorizeRoles("student"), async (req, res) => {
  try {
    const student = await Student.findOne({ userId: req.user.id });
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }
    res.json({ success: true, courses: student.courses || [] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/students/assign-course/:studentId   (admin / faculty)
// ─────────────────────────────────────────────────────────────
router.post("/assign-course/:studentId", protect, authorizeRoles("admin", "faculty"), async (req, res) => {
  try {
    const student = await Student.findById(req.params.studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }

    student.courses.push(req.body.course);
    await student.save();

    res.json({ success: true, message: "Course assigned" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/students/assign-class/:studentId   (admin)
// Body: { classId }
// Sets student.classRef — the link PTM and attendance use.
// ─────────────────────────────────────────────────────────────
router.post("/assign-class/:studentId", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const { classId } = req.body;
    if (!classId) {
      return res.status(400).json({ success: false, message: "classId is required" });
    }

    const student = await Student.findByIdAndUpdate(
      req.params.studentId,
      { $set: { classRef: classId } },
      { new: true }
    ).populate("userId", "name email").populate("classRef", "name");

    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }

    res.json({ success: true, message: "Student assigned to class", student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// DELETE /api/students/remove-class/:studentId   (admin)
// Clears student.classRef (unassign from class).
// ─────────────────────────────────────────────────────────────
router.delete("/remove-class/:studentId", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.studentId,
      { $unset: { classRef: "" } },
      { new: true }
    ).populate("userId", "name email");

    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }

    res.json({ success: true, message: "Student removed from class", student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/students/by-class/:classId   (admin / faculty)
// Returns all students assigned to the given class, with parent
// email info — used by PTM preview and admin assignment UI.
// ─────────────────────────────────────────────────────────────
router.get("/by-class/:classId", protect, authorizeRoles("admin", "faculty"), async (req, res) => {
  try {
    const students = await Student.find({ classRef: req.params.classId })
      .populate("userId", "name email")
      .sort({ createdAt: -1 });

    res.json({ success: true, students });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;