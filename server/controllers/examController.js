import Exam from "../models/Exam.js";
import ExamSubmission from "../models/ExamSubmission.js";

// ─────────────────────────────────────────────────────────────
// POST /api/exam/create   (faculty)
// ─────────────────────────────────────────────────────────────
export const createExam = async (req, res) => {
  try {
    const {
      title, description, subject, course, year, semester,
      examType, startTime, endTime, duration,
      totalMarks, passingMarks, questions, instructions,
    } = req.body;

    // Total marks MUST reflect the actual questions, not a form default.
    const computedTotal = (questions || []).reduce(
      (t, q) => t + (Number(q.marks) || 1), 0
    );

    if (Number(passingMarks) > computedTotal) {
      return res.status(400).json({
        success: false,
        message: `Passing marks (${passingMarks}) cannot exceed total marks from questions (${computedTotal}).`,
      });
    }

    const exam = await Exam.create({
      title, description, subject, course, year, semester,
      examType, startTime, endTime,
      duration: duration || 60,
      totalMarks: computedTotal,
      passingMarks: passingMarks || Math.round(computedTotal * 0.4),
      questions: questions || [],
      instructions: instructions || "",
      createdBy: req.user?.id,
      facultyName: req.body.facultyName || "",
    });

    return res.status(201).json({
      success: true,
      message: "Exam created successfully ✅",
      exam,
    });
  } catch (err) {
    console.error("CREATE EXAM ERROR:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/exam/all   (faculty / admin)
// ?subject=&course=
// ─────────────────────────────────────────────────────────────
export const getAllExams = async (req, res) => {
  try {
    const { subject, course } = req.query;
    const filter = {};
    if (subject) filter.subject = subject;
    if (course) filter.course = course;

    const exams = await Exam.find(filter).sort({ startTime: -1 });

    // Attach submission count
    const withCounts = await Promise.all(
      exams.map(async (e) => {
        const count = await ExamSubmission.countDocuments({ examId: e._id });
        return { ...e.toJSON(), submissionCount: count };
      })
    );

    return res.json({ success: true, exams: withCounts });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/exam/student   (student)
// ?course=&year=   — filters by student's course
// ─────────────────────────────────────────────────────────────
export const getStudentExams = async (req, res) => {
  try {
    const { course, year } = req.query;
    const filter = {};
    if (course) filter.course = course;
    if (year) filter.year = year;

    const exams = await Exam.find({ ...filter, isActive: true })
      .select("-questions.correctAnswer")  // hide answers
      .sort({ startTime: -1 });

    return res.json({ success: true, exams });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/exam/:id   (get single exam with questions)
// For student attempting exam — hide correct answers
// ─────────────────────────────────────────────────────────────
export const getExamById = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id)
      .select("-questions.correctAnswer");

    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam not found" });
    }

    // Check if exam is live
    const now = new Date();
    if (now < new Date(exam.startTime)) {
      return res.status(400).json({ success: false, message: "Exam has not started yet" });
    }
    if (now > new Date(exam.endTime)) {
      return res.status(400).json({ success: false, message: "Exam has ended" });
    }

    return res.json({ success: true, exam });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/exam/:id/full   (faculty — with correct answers)
// ─────────────────────────────────────────────────────────────
export const getExamFull = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam not found" });
    }
    return res.json({ success: true, exam });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/exam/submit   (student)
// ─────────────────────────────────────────────────────────────
export const submitExam = async (req, res) => {
  try {
    const { examId, studentName, studentId, answers, startedAt } = req.body;

    // Check duplicate
    const already = await ExamSubmission.findOne({ examId, studentName });
    if (already) {
      return res.status(400).json({
        success: false,
        message: "You have already submitted this exam",
      });
    }

    // Load exam with correct answers
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam not found" });
    }

    // Check deadline
    if (new Date() > new Date(exam.endTime)) {
      return res.status(400).json({ success: false, message: "Exam deadline has passed" });
    }

    // Auto-grade MCQ
    let score = 0;
    const gradedAnswers = exam.questions.map((q, i) => {
      const studentAnswer = (answers?.[i] || "").toString().trim();
      const correctAnswer = (q.correctAnswer || "").toString().trim();
      const isCorrect = studentAnswer !== "" && studentAnswer === correctAnswer;
      const marksAwarded = isCorrect ? (q.marks || 1) : 0;
      if (isCorrect) score += marksAwarded;

      return {
        questionIndex: i,
        question: q.question,
        selected: studentAnswer,
        correct: correctAnswer,
        isCorrect,
        marksAwarded,
      };
    });

    const totalMarks = exam.questions.reduce((t, q) => t + (q.marks || 1), 0);
    const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;

    // passingMarks is stored as a raw mark value set at creation time —
    // convert it to a percentage of the ACTUAL computed total so it lines
    // up with however marks were distributed across questions.
    const passingPercentage = exam.totalMarks > 0
      ? Math.round((exam.passingMarks / exam.totalMarks) * 100)
      : 40; // sane fallback

    const passed = percentage >= passingPercentage;
    const grade = getGrade(percentage);

    const now = new Date();
    const timeTaken = startedAt
      ? Math.round((now - new Date(startedAt)) / 60000)
      : exam.duration;

    const submission = await ExamSubmission.create({
      examId,
      studentId: studentId || req.user?.id,
      studentName,
      answers: gradedAnswers,
      score,
      totalMarks,
      percentage,
      passed,
      grade,
      startedAt: startedAt ? new Date(startedAt) : null,
      submittedAt: now,
      timeTaken,
    });

    return res.status(201).json({
      success: true,
      message: "Exam submitted successfully ✅",
      result: {
        score,
        totalMarks,
        percentage,
        passed,
        grade,
        timeTaken,
        answers: gradedAnswers,
      },
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "You have already submitted this exam",
      });
    }
    console.error("SUBMIT EXAM ERROR:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/exam/:id/submissions   (faculty)
// ─────────────────────────────────────────────────────────────
export const getExamSubmissions = async (req, res) => {
  try {
    const submissions = await ExamSubmission.find({ examId: req.params.id })
      .sort({ submittedAt: -1 });

    return res.json({ success: true, submissions });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/exam/student/:studentName/results   (student)
// All exam results for a student
// ─────────────────────────────────────────────────────────────
export const getStudentResults = async (req, res) => {
  try {
    const results = await ExamSubmission.find({
      studentName: req.params.studentName,
    })
      .populate("examId", "title subject course totalMarks passingMarks")
      .sort({ submittedAt: -1 });

    return res.json({ success: true, results });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/exam/submission/:id/feedback   (faculty)
// ─────────────────────────────────────────────────────────────
export const giveFeedback = async (req, res) => {
  try {
    const { feedback } = req.body;

    const submission = await ExamSubmission.findByIdAndUpdate(
      req.params.id,
      { feedback, status: "Reviewed", reviewedAt: new Date(), reviewedBy: req.user?.id },
      { new: true }
    );

    if (!submission) {
      return res.status(404).json({ success: false, message: "Submission not found" });
    }

    return res.json({ success: true, message: "Feedback saved ✅", submission });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// DELETE /api/exam/:id   (faculty / admin)
// ─────────────────────────────────────────────────────────────
export const deleteExam = async (req, res) => {
  try {
    await Exam.findByIdAndDelete(req.params.id);
    await ExamSubmission.deleteMany({ examId: req.params.id });
    return res.json({ success: true, message: "Exam deleted ✅" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ── Helper ────────────────────────────────────────────────────
const getGrade = (pct) => {
  if (pct >= 90) return "A+";
  if (pct >= 75) return "A";
  if (pct >= 50) return "B";
  if (pct >= 35) return "C";
  return "F";
};