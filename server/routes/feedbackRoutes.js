import express from "express";
import FeedbackForm from "../models/FeedbackForm.js";
import FeedbackResponse from "../models/FeedbackResponse.js";

const router = express.Router();

// ─────────────────────────────────────────────────────────────
// ADMIN — POST /api/feedback/create
// ─────────────────────────────────────────────────────────────
router.post("/create", async (req, res) => {
  try {
    const form = await FeedbackForm.create({
      ...req.body,
      createdBy: req.user?.id,
    });
    res.status(201).json({ success: true, message: "Feedback form created ✅", form });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// ADMIN — GET /api/feedback/forms
// ─────────────────────────────────────────────────────────────
router.get("/forms", async (req, res) => {
  try {
    const forms = await FeedbackForm.find().sort({ createdAt: -1 });

    // Attach response count to each form
    const withCounts = await Promise.all(
      forms.map(async (f) => {
        const count = await FeedbackResponse.countDocuments({ formId: f._id });
        return { ...f.toJSON(), responseCount: count };
      })
    );

    res.json({ success: true, forms: withCounts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// ADMIN — GET /api/feedback/responses/:formId
// All responses for a specific form with analytics
// ─────────────────────────────────────────────────────────────
router.get("/responses/:formId", async (req, res) => {
  try {
    const form = await FeedbackForm.findById(req.params.formId);
    const responses = await FeedbackResponse.find({ formId: req.params.formId })
      .sort({ submittedAt: -1 });

    // ── Analytics: per question averages ─────────────────────
    const analytics = {};

    if (form) {
      form.questions.forEach((q) => {
        const qId = q._id.toString();
        const type = q.type;

        if (type === "rating") {
          const vals = responses
            .map((r) => r.answers.find((a) => a.questionId?.toString() === qId)?.answer)
            .filter((v) => v !== undefined && v !== null);

          analytics[qId] = {
            question: q.question,
            type,
            average: vals.length ? (vals.reduce((s, v) => s + Number(v), 0) / vals.length).toFixed(1) : 0,
            count: vals.length,
          };
        } else if (type === "mcq") {
          const counts = {};
          responses.forEach((r) => {
            const ans = r.answers.find((a) => a.questionId?.toString() === qId)?.answer;
            if (ans) counts[ans] = (counts[ans] || 0) + 1;
          });
          analytics[qId] = { question: q.question, type, counts };
        } else {
          const textAnswers = responses
            .map((r) => r.answers.find((a) => a.questionId?.toString() === qId)?.answer)
            .filter(Boolean);
          analytics[qId] = { question: q.question, type, answers: textAnswers };
        }
      });
    }

    res.json({ success: true, form, responses, analytics });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// ADMIN — DELETE /api/feedback/:id
// ─────────────────────────────────────────────────────────────
router.delete("/:id", async (req, res) => {
  try {
    await FeedbackForm.findByIdAndDelete(req.params.id);
    await FeedbackResponse.deleteMany({ formId: req.params.id });
    res.json({ success: true, message: "Feedback form deleted ✅" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// STUDENT / FACULTY — GET /api/feedback/active
// Returns active forms for the user's role
// ?role=student&course=BCA&semester=Semester 1
// ─────────────────────────────────────────────────────────────
router.get("/active", async (req, res) => {
  try {
    const { role, course, semester } = req.query;
    const now = new Date();

    const filter = {
      isActive: true,
      startDate: { $lte: now },
      endDate: { $gte: now },
    };

    if (role) {
      filter.targetAudience = { $in: [role, "both"] };
    }

    const forms = await FeedbackForm.find(filter).sort({ endDate: 1 });
    res.json({ success: true, forms });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// STUDENT / FACULTY — POST /api/feedback/submit
// ─────────────────────────────────────────────────────────────
router.post("/submit", async (req, res) => {
  try {
    const { formId, submittedBy, submittedById, role, course, semester } = req.body;
    const answers = typeof req.body.answers === "string"
      ? JSON.parse(req.body.answers)
      : req.body.answers;
      
    // Check form exists and is still active
    const form = await FeedbackForm.findById(formId);
    if (!form) {
      return res.status(404).json({ success: false, message: "Feedback form not found" });
    }
    if (new Date() > new Date(form.endDate)) {
      return res.status(400).json({ success: false, message: "Feedback form has expired" });
    }

    const response = await FeedbackResponse.create({
      formId, submittedBy, submittedById,
      role, answers, course, semester,
    });

    res.status(201).json({
      success: true,
      message: "Feedback submitted successfully ✅",
      response,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "You have already submitted this feedback",
      });
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// STUDENT / FACULTY — GET /api/feedback/myresponses
// ?submittedBy=name
// ─────────────────────────────────────────────────────────────
router.get("/myresponses", async (req, res) => {
  try {
    const { submittedBy } = req.query;
    const responses = await FeedbackResponse.find({ submittedBy })
      .populate("formId", "title startDate endDate targetAudience")
      .sort({ submittedAt: -1 });

    res.json({ success: true, responses });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
