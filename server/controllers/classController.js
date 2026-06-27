import Class from "../models/Class.js";
import Faculty from "../models/Faculty.js";

// POST /api/classes   (admin only — creates a new class/cohort)
// Body: { name, department, year, semester, section, academicYear, classTeacher }
export const createClass = async (req, res) => {
  try {
    const { name, department, year, semester, section, academicYear, classTeacher } = req.body;

    if (!name || !department || !year || !semester) {
      return res.status(400).json({ success: false, message: "name, department, year, and semester are required" });
    }

    const newClass = await Class.create({
      name,
      department,
      year,
      semester,
      section: section || "A",
      academicYear,
      classTeacher,
    });

    // If a class teacher was assigned, flag their Faculty profile accordingly
    if (classTeacher) {
      await Faculty.findByIdAndUpdate(classTeacher, { isClassTeacher: true });
    }

    return res.status(201).json({ success: true, message: "Class created", class: newClass });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: "A class with this department/year/semester/section/academic year already exists" });
    }
    console.error("CREATE CLASS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// GET /api/classes   — list all classes, optionally filtered
// Query params: department, year, semester, classTeacher
export const getClasses = async (req, res) => {
  try {
    const { department, year, semester, classTeacher } = req.query;
    const filter = {};
    if (department) filter.department = department;
    if (year) filter.year = year;
    if (semester) filter.semester = semester;
    if (classTeacher) filter.classTeacher = classTeacher;

    const classes = await Class.find(filter)
      .populate("department", "name")
      .populate("year", "name")
      .populate("semester", "name")
      .populate("classTeacher", "name email")
      .sort({ name: 1 });

    return res.json({ success: true, classes });
  } catch (err) {
    console.error("GET CLASSES ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// GET /api/classes/my-classes   — classes where the logged-in faculty is the class teacher
export const getMyClasses = async (req, res) => {
  try {
    const faculty = await Faculty.findOne({ userId: req.user.id });
    if (!faculty) {
      return res.status(404).json({ success: false, message: "Faculty profile not found" });
    }

    const classes = await Class.find({ classTeacher: faculty._id })
      .populate("department", "name")
      .populate("year", "name")
      .populate("semester", "name")
      .sort({ name: 1 });

    return res.json({ success: true, classes });
  } catch (err) {
    console.error("GET MY CLASSES ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// PUT /api/classes/:id   (admin only)
export const updateClass = async (req, res) => {
  try {
    const updated = await Class.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      return res.status(404).json({ success: false, message: "Class not found" });
    }

    if (req.body.classTeacher) {
      await Faculty.findByIdAndUpdate(req.body.classTeacher, { isClassTeacher: true });
    }

    return res.json({ success: true, message: "Class updated", class: updated });
  } catch (err) {
    console.error("UPDATE CLASS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// DELETE /api/classes/:id   (admin only)
export const deleteClass = async (req, res) => {
  try {
    const deleted = await Class.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Class not found" });
    }
    return res.json({ success: true, message: "Class deleted" });
  } catch (err) {
    console.error("DELETE CLASS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/classes/:id/students   (admin / faculty)
// Lists every student whose classRef points to this class.
// Used by the admin "Assign Students to Class" panel and by
// the PTM controller's preview before scheduling.
// ─────────────────────────────────────────────────────────────
export const getStudentsByClass = async (req, res) => {
  try {
    // Lazy-import to avoid circular deps (Student → Class → Student)
    const { default: Student } = await import("../models/Student.js");

    const classDoc = await Class.findById(req.params.id);
    if (!classDoc) {
      return res.status(404).json({ success: false, message: "Class not found" });
    }

    const students = await Student.find({ classRef: req.params.id })
      .populate("userId", "name email")
      .sort({ createdAt: -1 });

    return res.json({ success: true, students });
  } catch (err) {
    console.error("GET STUDENTS BY CLASS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};