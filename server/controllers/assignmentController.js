import Assignment from "../models/Assignment.js";
import Submission  from "../models/Submission.js";

// ─────────────────────────────────────────────────────────────
// ASSIGNMENT CONTROLLERS
// ─────────────────────────────────────────────────────────────

// POST /api/assignments
export const createAssignment = async (req, res) => {
  try {
    const {
      course, subject, title, description,
      assignmentType, startDate, deadline, totalMarks,
    } = req.body;

    if (!req.file) {
      return res.status(400).json({ success: false, message: "Question PDF is required" });
    }

    const assignment = await Assignment.create({
      course, subject, title, description,
      assignmentType, startDate,
      deadline:    deadline || req.body.endDate,  // backward compat
      totalMarks:  totalMarks || 100,
      questionPdf: req.file.filename,
      createdBy:   req.user?.id,
    });

    return res.status(201).json({
      success: true,
      message: "Assignment created successfully ✅",
      assignment,
    });
  } catch (err) {
    console.error("CREATE ASSIGNMENT ERROR:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/assignments
export const getAllAssignments = async (req, res) => {
  try {
    const { course, subject } = req.query;
    const filter = {};
    if (course)  filter.course  = course;
    if (subject) filter.subject = subject;

    const assignments = await Assignment.find(filter).sort({ deadline: 1 });

    // Attach submission count to each assignment
    const withCounts = await Promise.all(
      assignments.map(async (a) => {
        const count = await Submission.countDocuments({ assignmentId: a._id });
        return { ...a.toJSON(), submissionCount: count };
      })
    );

    return res.json({ success: true, assignments: withCounts });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/assignments/:id
export const deleteAssignment = async (req, res) => {
  try {
    await Assignment.findByIdAndDelete(req.params.id);
    await Submission.deleteMany({ assignmentId: req.params.id });
    return res.json({ success: true, message: "Assignment deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// SUBMISSION CONTROLLERS
// ─────────────────────────────────────────────────────────────

// POST /api/submissions
// Student submits — supports resubmission (versioning)
export const submitAssignment = async (req, res) => {
  try {
    const { assignmentId, studentName, studentId } = req.body;

    if (!req.file) {
      return res.status(400).json({ success: false, message: "Answer PDF is required" });
    }

    // Load assignment to check deadline
    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ success: false, message: "Assignment not found" });
    }

    // Check deadline
    const now          = new Date();
    const deadline     = new Date(assignment.deadline);
    const isLate       = now > deadline;
    const minutesLate  = isLate ? Math.round((now - deadline) / 60000) : 0;

    // Check previous submissions for versioning
    const prevSubmissions = await Submission.find({
      assignmentId,
      studentName,
    }).sort({ submissionNo: -1 });

    const submissionNo = prevSubmissions.length + 1;
    const version      = `v${submissionNo}`;

    // Update previous submissions status to "Resubmitted"
    if (prevSubmissions.length > 0) {
      await Submission.updateMany(
        { assignmentId, studentName, status: "Pending" },
        { status: "Resubmitted" }
      );
    }

    const submission = await Submission.create({
      assignmentId,
      studentId:   studentId || req.user?.id,
      studentName,
      answerPdf:   req.file.filename,
      submittedAt: now,
      submissionNo,
      version,
      isLate,
      minutesLate,
      status: "Pending",
    });

    return res.status(201).json({
      success: true,
      message: isLate
        ? `Submitted ⚠️ (${minutesLate} minutes late)`
        : "Assignment submitted successfully ✅",
      submission,
      isLate,
      minutesLate,
    });

  } catch (err) {
    console.error("SUBMIT ERROR:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/submissions
// Faculty — all submissions with assignment info
export const getAllSubmissions = async (req, res) => {
  try {
    const { assignmentId, status } = req.query;
    const filter = {};
    if (assignmentId) filter.assignmentId = assignmentId;
    if (status)       filter.status       = status;

    const submissions = await Submission.find(filter)
      .populate("assignmentId")
      .sort({ submittedAt: -1 });

    return res.json({ success: true, submissions });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/submissions/history/:assignmentId/:studentName
// Full submission history for one student on one assignment
export const getSubmissionHistory = async (req, res) => {
  try {
    const { assignmentId, studentName } = req.params;

    const history = await Submission.find({ assignmentId, studentName })
      .populate("assignmentId", "title subject deadline totalMarks")
      .sort({ submissionNo: 1 });

    return res.json({ success: true, history });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/submissions/student/:studentName
// All submissions by a student
export const getStudentSubmissions = async (req, res) => {
  try {
    const submissions = await Submission.find({
      studentName: req.params.studentName,
    })
      .populate("assignmentId")
      .sort({ submittedAt: -1 });

    return res.json({ success: true, submissions });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/submissions/:id/feedback
// Faculty gives marks + feedback
export const giveFeedback = async (req, res) => {
  try {
    const { marks, feedback } = req.body;

    const submission = await Submission.findByIdAndUpdate(
      req.params.id,
      {
        marks,
        feedback,
        status:    "Checked",
        checkedAt: new Date(),
        checkedBy: req.user?.id,
      },
      { new: true }
    ).populate("assignmentId");

    if (!submission) {
      return res.status(404).json({ success: false, message: "Submission not found" });
    }

    return res.json({
      success: true,
      message: "Feedback saved ✅",
      submission,
    });
  } catch (err) {
    console.error("FEEDBACK ERROR:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};