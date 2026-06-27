import Student from "../models/Student.js";
import Attendance from "../models/Attendance.js";
import {
  sendMail,
  attendanceShortageEmail,
  academicWarningEmail,
} from "../utils/mailer.js";

const ATTENDANCE_THRESHOLD = 75;

// ─────────────────────────────────────────────────────────────
// POST /api/notifications/attendance-shortage
// Body: { classId }
// Scans every student in the class, checks overall attendance %,
// and emails parents of anyone below 75% — the spec's automated
// "Attendance Shortage Alert".
// ─────────────────────────────────────────────────────────────
export const sendAttendanceShortageAlerts = async (req, res) => {
  try {
    const { classId } = req.body;
    if (!classId) {
      return res.status(400).json({ success: false, message: "classId is required" });
    }

    const students = await Student.find({ classRef: classId }).populate("userId", "name");

    const results = [];

    for (const student of students) {
      const records = await Attendance.find({ studentId: student._id });
      if (records.length === 0) continue;

      const present = records.filter((r) => r.status === "Present").length;
      const percentage = Math.round((present / records.length) * 1000) / 10;

      if (percentage < ATTENDANCE_THRESHOLD) {
        if (!student.parent?.email) {
          results.push({ student: student.userId?.name, sent: false, reason: "No parent email on file" });
          continue;
        }

        const { subject, html } = attendanceShortageEmail({
          parentName: student.parent?.name,
          studentName: student.userId?.name || "Student",
          attendancePercentage: percentage,
        });

        const sent = await sendMail({ to: student.parent.email, subject, html });
        results.push({ student: student.userId?.name, sent, percentage });
      }
    }

    return res.json({
      success: true,
      message: `Checked ${students.length} student(s). ${results.length} below ${ATTENDANCE_THRESHOLD}% threshold.`,
      results,
    });
  } catch (err) {
    console.error("SEND ATTENDANCE SHORTAGE ALERTS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/notifications/academic-warning
// Body: { studentId, message }
// ─────────────────────────────────────────────────────────────
export const sendAcademicWarning = async (req, res) => {
  try {
    const { studentId, message } = req.body;
    if (!studentId || !message?.trim()) {
      return res.status(400).json({ success: false, message: "studentId and message are required" });
    }

    const student = await Student.findById(studentId).populate("userId", "name");
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }
    if (!student.parent?.email) {
      return res.status(400).json({ success: false, message: "No parent email on file for this student" });
    }

    const { subject, html } = academicWarningEmail({
      parentName: student.parent?.name,
      studentName: student.userId?.name || "Student",
      message: message.trim(),
    });

    const sent = await sendMail({ to: student.parent.email, subject, html });

    return res.json({
      success: sent,
      message: sent ? "Academic warning sent to parent" : "Failed to send email — check mail server configuration",
    });
  } catch (err) {
    console.error("SEND ACADEMIC WARNING ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};
