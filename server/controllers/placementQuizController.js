import PlacementQuiz from "../models/PlacementQuiz.js";
import PlacementQuizAttempt from "../models/PlacementQuizAttempt.js";
import Student from "../models/Student.js";
import { pushPlacementNotification } from "./placementNotificationController.js";

const isStaffRole = (role) => ["tpo", "admin", "super_admin"].includes(role);

// ── GET /api/placement/quizzes ────────────────────────────────────
// Staff get full quizzes (with answers, for editing). Students get a
// list WITHOUT correctOptionIndex — see getQuizForAttempt for the
// actual take-quiz flow.
export const getQuizzes = async (req, res) => {
  try {
    const { category } = req.query;
    const filter = { isActive: true };
    if (category) filter.category = category;
    if (isStaffRole(req.user.role)) delete filter.isActive; // staff see inactive too

    const quizzes = await PlacementQuiz.find(filter).select("title category description durationMinutes questions isActive createdAt").sort({ createdAt: -1 });

    if (isStaffRole(req.user.role)) {
      return res.json({ success: true, count: quizzes.length, data: quizzes });
    }

    // Strip answers + question count only for the listing view.
    const shaped = quizzes.map((q) => ({
      _id: q._id,
      title: q.title,
      category: q.category,
      description: q.description,
      durationMinutes: q.durationMinutes,
      questionCount: q.questions.length,
    }));
    res.json({ success: true, count: shaped.length, data: shaped });
  } catch (err) {
    console.error("GET QUIZZES ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching quizzes" });
  }
};

// ── GET /api/placement/quizzes/:id/attempt ────────────────────────
// The actual "take quiz" payload — questions and options only, no answers.
export const getQuizForAttempt = async (req, res) => {
  try {
    const quiz = await PlacementQuiz.findById(req.params.id);
    if (!quiz || !quiz.isActive) {
      return res.status(404).json({ success: false, message: "Quiz not found" });
    }

    const sanitized = {
      _id: quiz._id,
      title: quiz.title,
      category: quiz.category,
      description: quiz.description,
      durationMinutes: quiz.durationMinutes,
      questions: quiz.questions.map((q, i) => ({ index: i, questionText: q.questionText, options: q.options })),
    };

    res.json({ success: true, data: sanitized });
  } catch (err) {
    console.error("GET QUIZ FOR ATTEMPT ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching quiz" });
  }
};

// ── POST /api/placement/quizzes ────────────────────────────────────
export const createQuiz = async (req, res) => {
  try {
    const { title, category, description, durationMinutes, questions } = req.body;
    if (!title || !category || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ success: false, message: "title, category and at least one question are required" });
    }

    const quiz = await PlacementQuiz.create({
      title,
      category,
      description,
      durationMinutes: Number(durationMinutes) || 15,
      questions,
      createdBy: req.user.id,
    });

    await pushPlacementNotification({
      type: "quiz_available",
      title: `New quiz: ${quiz.title}`,
      linkTo: "/placement/quizzes",
      audience: "atss",
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, message: "Quiz created", data: quiz });
  } catch (err) {
    console.error("CREATE QUIZ ERROR:", err);
    res.status(500).json({ success: false, message: err.message || "Server error creating quiz" });
  }
};

// ── PUT /api/placement/quizzes/:id ────────────────────────────────
export const updateQuiz = async (req, res) => {
  try {
    const quiz = await PlacementQuiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ success: false, message: "Quiz not found" });
    }
    const fields = ["title", "category", "description", "questions", "isActive"];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) quiz[f] = req.body[f];
    });
    if (req.body.durationMinutes !== undefined) quiz.durationMinutes = Number(req.body.durationMinutes);

    await quiz.save();
    res.json({ success: true, message: "Quiz updated", data: quiz });
  } catch (err) {
    console.error("UPDATE QUIZ ERROR:", err);
    res.status(500).json({ success: false, message: err.message || "Server error updating quiz" });
  }
};

// ── DELETE /api/placement/quizzes/:id ─────────────────────────────
export const deleteQuiz = async (req, res) => {
  try {
    const quiz = await PlacementQuiz.findByIdAndDelete(req.params.id);
    if (!quiz) {
      return res.status(404).json({ success: false, message: "Quiz not found" });
    }
    await PlacementQuizAttempt.deleteMany({ quiz: quiz._id });
    res.json({ success: true, message: "Quiz and its attempts deleted" });
  } catch (err) {
    console.error("DELETE QUIZ ERROR:", err);
    res.status(500).json({ success: false, message: "Server error deleting quiz" });
  }
};

// ── POST /api/placement/quizzes/:id/submit ────────────────────────
// Body: { answers: [{ questionIndex, selectedOptionIndex }] }
export const submitQuizAttempt = async (req, res) => {
  try {
    const quiz = await PlacementQuiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ success: false, message: "Quiz not found" });
    }
    const studentProfile = await Student.findOne({ userId: req.user.id });
    if (!studentProfile) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }

    const { answers } = req.body;
    const answerMap = new Map((answers || []).map((a) => [a.questionIndex, a.selectedOptionIndex]));

    let score = 0;
    quiz.questions.forEach((q, i) => {
      if (answerMap.get(i) === q.correctOptionIndex) score += 1;
    });

    const attempt = await PlacementQuizAttempt.create({
      quiz: quiz._id,
      student: studentProfile._id,
      answers: quiz.questions.map((_, i) => ({
        questionIndex: i,
        selectedOptionIndex: answerMap.has(i) ? answerMap.get(i) : -1,
      })),
      score,
      totalQuestions: quiz.questions.length,
    });

    res.status(201).json({
      success: true,
      message: "Quiz submitted",
      data: { score, totalQuestions: quiz.questions.length, attemptId: attempt._id },
    });
  } catch (err) {
    console.error("SUBMIT QUIZ ATTEMPT ERROR:", err);
    res.status(500).json({ success: false, message: "Server error submitting quiz" });
  }
};

// ── GET /api/placement/quizzes/my-results ─────────────────────────
export const getMyQuizResults = async (req, res) => {
  try {
    const studentProfile = await Student.findOne({ userId: req.user.id });
    if (!studentProfile) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }
    const attempts = await PlacementQuizAttempt.find({ student: studentProfile._id })
      .populate("quiz", "title category")
      .sort({ submittedAt: -1 });

    res.json({ success: true, count: attempts.length, data: attempts });
  } catch (err) {
    console.error("GET MY QUIZ RESULTS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching quiz results" });
  }
};
