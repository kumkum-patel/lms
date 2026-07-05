import express from "express";
import User        from "../models/User.js";
import Student     from "../models/Student.js";
import Assignment  from "../models/Assignment.js";
import Submission  from "../models/Submission.js";
import Attendance  from "../models/Attendance.js";
import Exam        from "../models/Exam.js";
import ExamSubmission from "../models/ExamSubmission.js";
import MarksRecord from "../models/MarksRecord.js";
import Materials   from "../models/Materials.js";
import mongoose    from "mongoose";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

// ─────────────────────────────────────────────────────────────
// GET /api/students/all         (admin / faculty)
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
// GET /api/students/filter      (admin / faculty)
// ─────────────────────────────────────────────────────────────
router.get("/filter", protect, authorizeRoles("admin", "faculty"), async (req, res) => {
  try {
    const { course, year, classRef } = req.query;
    const filter = {};
    if (course)   filter.course   = course;
    if (year)     filter.year     = year;
    if (classRef) filter.classRef = classRef;
    const students = await Student.find(filter).populate("userId", "name email");
    res.json({ success: true, students });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/students/dashboard   (student — own data, LIVE)
// ─────────────────────────────────────────────────────────────
router.get("/dashboard", protect, authorizeRoles("student"), async (req, res) => {
  try {
    // ── 1. Get student profile ────────────────────────────────
    const student = await Student.findOne({ userId: req.user.id })
      .populate("userId", "name email");

    if (!student) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }

    const studentId  = student._id;
    const studentOId = new mongoose.Types.ObjectId(studentId);

    // ── 2. Stats — all real, no hardcoded values ──────────────

    // Pending assignments: assignments posted for this course/semester
    // that the student has NOT yet submitted
    const allAssignments = await Assignment.find({
      course:   student.course,
      ...(student.semester ? { subject: { $exists: true } } : {}),
    }).select("_id");

    const submittedIds = await Submission.distinct("assignmentId", {
      studentId: studentOId,
    });

    const pendingAssignments = allAssignments.filter(
      (a) => !submittedIds.map(String).includes(String(a._id))
    ).length;

    // Attendance percentage for this student
    const attResult = await Attendance.aggregate([
      { $match: { studentId: studentOId } },
      {
        $group: {
          _id:     null,
          total:   { $sum: 1 },
          present: { $sum: { $cond: [{ $eq: ["$status", "Present"] }, 1, 0] } },
        },
      },
    ]);
    const attData   = attResult[0] || { total: 0, present: 0 };
    const attendance = attData.total > 0
      ? Math.round((attData.present / attData.total) * 100)
      : 0;

    // Upcoming exams for this student's course + semester
    const upcomingExams = await Exam.countDocuments({
      course:    student.course,
      startTime: { $gte: new Date() },
    });

    // Enrolled courses count
    const enrolledCourses = student.courses?.length || (student.course ? 1 : 0);

    // ── 3. Live Activity (from real collections) ──────────────
    const [
      mySubmissions,
      myAttendance,
      myExamSubmissions,
      myMarks,
      newMaterials,
      newAssignments,
    ] = await Promise.all([
      // My assignment submissions
      Submission.find({ studentId: studentOId })
        .sort({ submittedAt: -1 })
        .limit(4)
        .populate("assignmentId", "title subject"),

      // My attendance records
      Attendance.find({ studentId: studentOId })
        .sort({ createdAt: -1 })
        .limit(4),

      // My exam submissions
      ExamSubmission.find({ studentId: studentOId })
        .sort({ submittedAt: -1 })
        .limit(3)
        .populate("examId", "title subject"),

      // Marks uploaded for me
      MarksRecord.find({ student: studentOId })
        .sort({ createdAt: -1 })
        .limit(3),

      // New study materials for my course/semester
      Materials.find({
        course:   student.course,
        ...(student.semester ? { semester: student.semester } : {}),
      })
        .sort({ createdAt: -1 })
        .limit(3),

      // New assignments posted for my course
      Assignment.find({ course: student.course })
        .sort({ createdAt: -1 })
        .limit(3),
    ]);

    // Convert to unified { message, time }
    const activityItems = [
      ...mySubmissions.map((s) => ({
        message: `📝 You submitted "${s.assignmentId?.title || "an assignment"}"${s.isLate ? " (late)" : ""}`,
        time: s.submittedAt || s.createdAt,
      })),
      ...myAttendance.map((a) => ({
        message: `${a.status === "Present" ? "✅" : "❌"} Attendance: ${a.status} in ${a.subject} on ${a.date}`,
        time: a.createdAt,
      })),
      ...myExamSubmissions.map((e) => ({
        message: `📄 Exam submitted: "${e.examId?.title || "an exam"}" — Score: ${e.score ?? "Pending"}`,
        time: e.submittedAt,
      })),
      ...myMarks.map((m) => ({
        message: `📊 Marks uploaded: ${m.subjectName || m.subject} — ${m.examType?.replace(/_/g, " ")} → ${m.marksObtained ?? "N/A"}`,
        time: m.createdAt,
      })),
      ...newMaterials.map((m) => ({
        message: `📁 New material available: "${m.title}" — ${m.subject}`,
        time: m.createdAt,
      })),
      ...newAssignments.map((a) => ({
        message: `📋 New assignment posted: "${a.title}" — ${a.subject} (Due: ${new Date(a.deadline).toLocaleDateString("en-IN")})`,
        time: a.createdAt,
      })),
    ];

    activityItems.sort((a, b) => new Date(b.time) - new Date(a.time));

    res.json({
      success: true,
      stats: {
        courses:     enrolledCourses,
        assignments: pendingAssignments,
        attendance,
        exams:       upcomingExams,
      },
      activities: activityItems.slice(0, 10).map((a) => ({
        message: a.message,
        time: new Date(a.time).toLocaleString("en-IN", {
          day: "numeric", month: "short", year: "numeric",
          hour: "2-digit", minute: "2-digit",
        }),
      })),
    });

  } catch (err) {
    console.error("STUDENT DASHBOARD ERROR:", err);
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
    if (!student) return res.status(404).json({ success: false, message: "Profile not found" });
    res.json({ success: true, student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/students/profile/:studentId   (admin)
// ─────────────────────────────────────────────────────────────
router.get("/profile/:studentId", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const student = await Student.findById(req.params.studentId)
      .populate("userId", "name email isActive createdAt");
    if (!student) return res.status(404).json({ success: false, message: "Student not found" });
    res.json({ success: true, student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// PUT /api/students/update      (student — own profile)
// ─────────────────────────────────────────────────────────────
router.put("/update", protect, authorizeRoles("student"), async (req, res) => {
  try {
    const allowed = ["phone", "address", "prn", "rollNo"];
    const updates = {};
    allowed.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
    if (req.body.name) await User.findByIdAndUpdate(req.user.id, { name: req.body.name });
    const student = await Student.findOneAndUpdate(
      { userId: req.user.id }, { $set: updates }, { new: true }
    ).populate("userId", "name email");
    res.json({ success: true, student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// PUT /api/students/update/:studentId   (admin)
// ─────────────────────────────────────────────────────────────
router.put("/update/:studentId", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const { name, email, ...profileFields } = req.body;
    const student = await Student.findById(req.params.studentId);
    if (!student) return res.status(404).json({ success: false, message: "Student not found" });
    if (name || email) await User.findByIdAndUpdate(student.userId, { name, email });
    const updated = await Student.findByIdAndUpdate(
      req.params.studentId, { $set: profileFields }, { new: true }
    ).populate("userId", "name email");
    res.json({ success: true, message: "Student updated", student: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// DELETE /api/students/delete/:studentId   (admin)
// ─────────────────────────────────────────────────────────────
router.delete("/delete/:studentId", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const student = await Student.findById(req.params.studentId);
    if (!student) return res.status(404).json({ success: false, message: "Student not found" });
    await User.findByIdAndDelete(student.userId);
    await Student.findByIdAndDelete(req.params.studentId);
    res.json({ success: true, message: "Student deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/students/my-courses  (student)
// ─────────────────────────────────────────────────────────────
router.get("/my-courses", protect, authorizeRoles("student"), async (req, res) => {
  try {
    const student = await Student.findOne({ userId: req.user.id });
    if (!student) return res.status(404).json({ success: false, message: "Student not found" });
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
    if (!student) return res.status(404).json({ success: false, message: "Student not found" });
    student.courses.push(req.body.course);
    await student.save();
    res.json({ success: true, message: "Course assigned" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/students/assign-class/:studentId   (admin)
// ─────────────────────────────────────────────────────────────
router.post("/assign-class/:studentId", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const { classId } = req.body;
    if (!classId) return res.status(400).json({ success: false, message: "classId is required" });
    const student = await Student.findByIdAndUpdate(
      req.params.studentId, { $set: { classRef: classId } }, { new: true }
    ).populate("userId", "name email").populate("classRef", "name");
    if (!student) return res.status(404).json({ success: false, message: "Student not found" });
    res.json({ success: true, message: "Student assigned to class", student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// DELETE /api/students/remove-class/:studentId   (admin)
// ─────────────────────────────────────────────────────────────
router.delete("/remove-class/:studentId", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.studentId, { $unset: { classRef: "" } }, { new: true }
    ).populate("userId", "name email");
    if (!student) return res.status(404).json({ success: false, message: "Student not found" });
    res.json({ success: true, message: "Student removed from class", student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/students/by-class/:classId   (admin / faculty)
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