import express from "express";
import Student     from "../models/Student.js";
import Faculty     from "../models/Faculty.js";
import Course      from "../models/Course.js";
import Assignment  from "../models/Assignment.js";
import Submission  from "../models/Submission.js";
import Attendance  from "../models/Attendance.js";
import Exam        from "../models/Exam.js";
import Materials   from "../models/Materials.js";
import Announcement from "../models/Announcement.js";
import AdmissionForm from "../models/AdmissionForm.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

// ─────────────────────────────────────────────────────────────
// GET /api/admin/dashboard
// ─────────────────────────────────────────────────────────────
router.get("/dashboard", protect, authorizeRoles("admin"), async (req, res) => {
  try {

    // ── Stats (all real, no hardcoded values) ─────────────────
    const [totalStudents, totalFaculty, totalCourses, totalAssignments] =
      await Promise.all([
        Student.countDocuments(),
        Faculty.countDocuments(),
        Course.countDocuments(),
        Assignment.countDocuments(),
      ]);

    // ── Live Activity (built from real collections) ────────────
    const [
      recentStudents,
      recentSubmissions,
      recentAttendance,
      recentAssignments,
      recentExams,
      recentMaterials,
      recentAnnouncements,
      recentAdmissions,
    ] = await Promise.all([
      // New student registrations
      Student.find()
        .sort({ createdAt: -1 })
        .limit(4)
        .populate("userId", "name"),

      // Assignment submissions
      Submission.find()
        .sort({ submittedAt: -1 })
        .limit(4)
        .populate("assignmentId", "title subject"),

      // Attendance entries
      Attendance.find()
        .sort({ createdAt: -1 })
        .limit(4),

      // New assignments posted
      Assignment.find()
        .sort({ createdAt: -1 })
        .limit(4),

      // New exams created
      Exam.find()
        .sort({ createdAt: -1 })
        .limit(3),

      // Study materials uploaded
      Materials.find()
        .sort({ createdAt: -1 })
        .limit(3),

      // Announcements made
      Announcement.find()
        .sort({ date: -1 })
        .limit(3),

      // Admission form submissions
      AdmissionForm.find()
        .sort({ createdAt: -1 })
        .limit(3),
    ]);

    // Convert to unified { message, time }
    const activityItems = [
      ...recentStudents.map((s) => ({
        message: `🎓 New student registered: ${s.userId?.name || s.prn || "Unknown"}`,
        time: s.createdAt,
      })),
      ...recentSubmissions.map((s) => ({
        message: `📝 ${s.studentName} submitted "${s.assignmentId?.title || "an assignment"}"${s.isLate ? " (late)" : ""}`,
        time: s.submittedAt || s.createdAt,
      })),
      ...recentAttendance.map((a) => ({
        message: `✅ Attendance marked for ${a.subject} on ${a.date}`,
        time: a.createdAt,
      })),
      ...recentAssignments.map((a) => ({
        message: `📋 Assignment posted: "${a.title}" — ${a.subject} (${a.course})`,
        time: a.createdAt,
      })),
      ...recentExams.map((e) => ({
        message: `📄 Exam scheduled: "${e.title}" — ${e.subject} (${e.course})`,
        time: e.createdAt,
      })),
      ...recentMaterials.map((m) => ({
        message: `📁 Material uploaded: "${m.title}" — ${m.subject} (${m.course})`,
        time: m.createdAt,
      })),
      ...recentAnnouncements.map((a) => ({
        message: `📢 Announcement: "${a.title}" → ${a.audience || "All"}`,
        time: a.date || a.createdAt,
      })),
      ...recentAdmissions.map((f) => ({
        message: `📬 Admission form submitted by ${f.fullName || "a student"}`,
        time: f.createdAt,
      })),
    ];

    // Sort newest first, return top 10
    activityItems.sort((a, b) => new Date(b.time) - new Date(a.time));

    res.json({
      success: true,
      stats: {
        students:    totalStudents,
        faculty:     totalFaculty,
        courses:     totalCourses,
        assignments: totalAssignments,
      },
      activities: activityItems.slice(0, 10).map((a) => ({
        message: a.message,
        time: new Date(a.time).toLocaleString("en-IN", {
          day:    "numeric",
          month:  "short",
          year:   "numeric",
          hour:   "2-digit",
          minute: "2-digit",
        }),
      })),
    });

  } catch (err) {
    console.error("ADMIN DASHBOARD ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;