import TeacherMessage from "../models/TeacherMessage.js";
import Student from "../models/Student.js";

// ─────────────────────────────────────────────────────────────
// POST /api/teacher-messages
// Body: { studentId, subject?, message }
// ─────────────────────────────────────────────────────────────
export const sendTeacherMessage = async (req, res) => {
  try {
    const { studentId, subject, message } = req.body;
    if (!studentId || !message?.trim()) {
      return res.status(400).json({ success: false, message: "studentId and message are required" });
    }

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }

    const teacherMessage = await TeacherMessage.create({
      student: studentId,
      classRef: student.classRef,
      sentBy: req.user?.id,
      senderName: req.user?.name,
      subject: subject?.trim() || "Message from Class Teacher",
      message: message.trim(),
    });

    return res.status(201).json({ success: true, message: "Message sent", teacherMessage });
  } catch (err) {
    console.error("SEND TEACHER MESSAGE ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/teacher-messages/student/:studentId
// ─────────────────────────────────────────────────────────────
export const getStudentMessages = async (req, res) => {
  try {
    const messages = await TeacherMessage.find({ student: req.params.studentId })
      .sort({ createdAt: -1 })
      .limit(50);

    return res.json({ success: true, messages });
  } catch (err) {
    console.error("GET STUDENT MESSAGES ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// PATCH /api/teacher-messages/:id/read
// ─────────────────────────────────────────────────────────────
export const markMessageRead = async (req, res) => {
  try {
    const updated = await TeacherMessage.findByIdAndUpdate(
      req.params.id,
      { readByParent: true, readAt: new Date() },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: "Message not found" });
    }
    return res.json({ success: true, message: "Marked as read", teacherMessage: updated });
  } catch (err) {
    console.error("MARK MESSAGE READ ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};
