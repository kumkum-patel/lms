import PTM from "../models/PTM.js";
import Student from "../models/Student.js";
import Class from "../models/Class.js";
import Faculty from "../models/Faculty.js";
import { sendMail, ptmInvitationEmail } from "../utils/mailer.js";

// ─────────────────────────────────────────────────────────────
// POST /api/ptm
// Body: { classId, title?, agenda, meetingDate, meetingTime, location? }
// Creates the PTM, then immediately emails every parent in the class
// (best-effort — failures are tracked per-student, not thrown).
// ─────────────────────────────────────────────────────────────
export const schedulePTM = async (req, res) => {
  try {
    const { classId, title, agenda, meetingDate, meetingTime, location } = req.body;

    if (!classId || !agenda || !meetingDate || !meetingTime) {
      return res.status(400).json({ success: false, message: "classId, agenda, meetingDate, and meetingTime are required" });
    }

    const classDoc = await Class.findById(classId).populate("classTeacher");
    if (!classDoc) {
      return res.status(404).json({ success: false, message: "Class not found" });
    }

    const classTeacher = classDoc.classTeacher
      ? await Faculty.findById(classDoc.classTeacher).populate("userId", "name email")
      : null;

    const students = await Student.find({ classRef: classId }).populate("userId", "name");

    const ptm = await PTM.create({
      classRef: classId,
      title: title || "Parent-Teacher Meeting",
      agenda,
      meetingDate,
      meetingTime,
      location: location || "College Campus",
      scheduledBy: req.user?.id,
      notifications: students.map((s) => ({
        student: s._id,
        parentEmail: s.parent?.email,
        emailSent: false,
      })),
    });

    const formattedDate = new Date(meetingDate).toLocaleDateString("en-IN", {
      weekday: "long", year: "numeric", month: "long", day: "numeric",
    });

    for (const notif of ptm.notifications) {
      if (!notif.parentEmail) continue;

      const student = students.find((s) => s._id.toString() === notif.student.toString());

      const { subject, html } = ptmInvitationEmail({
        parentName: student?.parent?.name,
        studentName: student?.userId?.name || "Student",
        title: ptm.title,
        agenda: ptm.agenda,
        meetingDate: formattedDate,
        meetingTime: ptm.meetingTime,
        location: ptm.location,
        teacherName: classTeacher?.userId?.name,
        teacherContact: classTeacher?.phone,
        teacherEmail: classTeacher?.userId?.email,
      });

      const sent = await sendMail({ to: notif.parentEmail, subject, html });
      notif.emailSent = sent;
      if (sent) notif.sentAt = new Date();
    }

    await ptm.save();

    const sentCount = ptm.notifications.filter((n) => n.emailSent).length;
    const totalWithEmail = ptm.notifications.filter((n) => n.parentEmail).length;

    return res.status(201).json({
      success: true,
      message: `PTM scheduled. Notified ${sentCount}/${totalWithEmail} parent(s) with an email on file (${ptm.notifications.length - totalWithEmail} student(s) have no parent email).`,
      ptm,
    });
  } catch (err) {
    console.error("SCHEDULE PTM ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/ptm/class/:classId   — list PTMs for a class (faculty/admin)
// ─────────────────────────────────────────────────────────────
export const getClassPTMs = async (req, res) => {
  try {
    const ptms = await PTM.find({ classRef: req.params.classId }).sort({ meetingDate: -1 });
    return res.json({ success: true, ptms });
  } catch (err) {
    console.error("GET CLASS PTMS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/ptm/student/:studentId   — upcoming PTMs relevant to a student
// (used by the parent dashboard's "Upcoming PTM" widget)
// ─────────────────────────────────────────────────────────────
export const getStudentPTMs = async (req, res) => {
  try {
    const student = await Student.findById(req.params.studentId);
    if (!student?.classRef) {
      return res.json({ success: true, ptms: [] });
    }

    const ptms = await PTM.find({
      classRef: student.classRef,
      status: "SCHEDULED",
      meetingDate: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
    }).sort({ meetingDate: 1 });

    return res.json({ success: true, ptms });
  } catch (err) {
    console.error("GET STUDENT PTMS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// PATCH /api/ptm/:id/status   — mark completed/cancelled
// ─────────────────────────────────────────────────────────────
export const updatePTMStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["SCHEDULED", "COMPLETED", "CANCELLED"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    const ptm = await PTM.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!ptm) {
      return res.status(404).json({ success: false, message: "PTM not found" });
    }

    return res.json({ success: true, message: "PTM status updated", ptm });
  } catch (err) {
    console.error("UPDATE PTM STATUS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};
