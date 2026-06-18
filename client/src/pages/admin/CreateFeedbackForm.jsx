import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { FaPlus, FaTrash } from "react-icons/fa";

const API = "http://localhost:5000/api/feedback";

const STUDENT_TEMPLATES = [
  { question: "Was the syllabus completed on time?",            type: "rating" },
  { question: "Was the pace of teaching appropriate?",          type: "rating" },
  { question: "Teacher explains concepts clearly.",             type: "rating" },
  { question: "Teacher is punctual.",                           type: "rating" },
  { question: "Teacher encourages questions.",                  type: "rating" },
  { question: "Classroom cleanliness",                          type: "rating" },
  { question: "Projector availability",                         type: "rating" },
  { question: "Lab facilities",                                 type: "rating" },
  { question: "Internet availability",                          type: "rating" },
  { question: "Overall satisfaction with the subject",          type: "rating" },
];

const FACULTY_TEMPLATES = [
  { question: "Is syllabus completion on schedule?",            type: "rating" },
  { question: "Student attendance quality",                     type: "rating" },
  { question: "Student discipline",                             type: "rating" },
  { question: "Student participation",                          type: "rating" },
  { question: "Overall class performance",                      type: "rating" },
  { question: "Average marks of students",                      type: "rating" },
  { question: "Are students facing learning difficulties?",     type: "mcq", options: ["Yes", "No", "Partially"] },
];

export default function CreateFeedbackForm() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title:          "",
    description:    "",
    targetAudience: "both",
    academicYear:   "",
    semester:       "",
    course:         "",
    startDate:      "",
    endDate:        "",
  });

  const [questions, setQuestions] = useState([
    { question: "", type: "rating", options: [] },
  ]);

  const handleFormChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // ── Question helpers ──────────────────────────────────────
  const addQuestion = () => {
    setQuestions([...questions, { question: "", type: "rating", options: [] }]);
  };

  const removeQuestion = (i) => {
    setQuestions(questions.filter((_, idx) => idx !== i));
  };

  const updateQuestion = (i, field, value) => {
    setQuestions(questions.map((q, idx) =>
      idx !== i ? q : { ...q, [field]: value }
    ));
  };

  const addOption = (i) => {
    setQuestions(questions.map((q, idx) =>
      idx !== i ? q : { ...q, options: [...(q.options || []), ""] }
    ));
  };

  const updateOption = (qi, oi, value) => {
    setQuestions(questions.map((q, idx) =>
      idx !== qi ? q : {
        ...q,
        options: q.options.map((o, oidx) => oidx === oi ? value : o),
      }
    ));
  };

  const removeOption = (qi, oi) => {
    setQuestions(questions.map((q, idx) =>
      idx !== qi ? q : {
        ...q,
        options: q.options.filter((_, oidx) => oidx !== oi),
      }
    ));
  };

  // Load template questions
  const loadTemplate = (type) => {
    const templates = type === "student" ? STUDENT_TEMPLATES : FACULTY_TEMPLATES;
    setQuestions(templates.map((t) => ({
      question: t.question,
      type:     t.type,
      options:  t.options || [],
    })));
    setForm((prev) => ({ ...prev, targetAudience: type }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (questions.length === 0) { alert("Add at least one question"); return; }
    setSaving(true);
    try {
      await axios.post(`${API}/create`, { ...form, questions });
      alert("Feedback form created ✅");
      navigate("/admin/feedback");
    } catch (err) {
      alert(err.response?.data?.message || "Error creating form");
    } finally {
      setSaving(false);
    }
  };

  const semesters    = ["Semester 1","Semester 2","Semester 3","Semester 4","Semester 5","Semester 6"];
  const academicYears = ["2023-24","2024-25","2025-26","2026-27"];
  const courses      = ["BCA","BBA","BBA (CA)","BCom (CA)","BSc (CS)","BSc (AI & ML)","MSc (CS)","All"];

  return (
    <div style={{ background: "#f5f7fb", minHeight: "100vh", paddingTop: "30px" }}>
      <div className="container" style={{ maxWidth: "850px" }}>

        <button
          className="btn mb-4"
          style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)", color: "white", borderRadius: "12px", padding: "10px 18px" }}
          onClick={() => navigate("/admin/feedback")}
        >
          ← Back to Feedback
        </button>

        <div className="card shadow border-0 p-4" style={{ borderRadius: "18px" }}>
          <h4 className="fw-bold mb-1">Create Feedback Form</h4>
          <p className="text-muted mb-4">Build a feedback form for students or faculty</p>

          <form onSubmit={handleSubmit}>

            {/* ── Basic Info ── */}
            <div className="row g-3 mb-4">
              <div className="col-12">
                <label className="form-label fw-semibold">Form Title</label>
                <input name="title" type="text" className="form-control" placeholder="e.g. Mid-Semester Student Feedback" value={form.title} onChange={handleFormChange} required />
              </div>

              <div className="col-12">
                <label className="form-label fw-semibold">Description <span className="text-muted fw-normal">(optional)</span></label>
                <textarea name="description" className="form-control" rows={2} placeholder="Brief description..." value={form.description} onChange={handleFormChange} />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Target Audience</label>
                <select name="targetAudience" className="form-select" value={form.targetAudience} onChange={handleFormChange}>
                  <option value="both">Both (Student + Faculty)</option>
                  <option value="student">Students Only</option>
                  <option value="faculty">Faculty Only</option>
                </select>
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Academic Year</label>
                <select name="academicYear" className="form-select" value={form.academicYear} onChange={handleFormChange}>
                  <option value="">Select Year</option>
                  {academicYears.map((y) => <option key={y}>{y}</option>)}
                </select>
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Semester</label>
                <select name="semester" className="form-select" value={form.semester} onChange={handleFormChange}>
                  <option value="">All Semesters</option>
                  {semesters.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Course</label>
                <select name="course" className="form-select" value={form.course} onChange={handleFormChange}>
                  <option value="">All Courses</option>
                  {courses.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Start Date</label>
                <input name="startDate" type="date" className="form-control" value={form.startDate} onChange={handleFormChange} required />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">End Date</label>
                <input name="endDate" type="date" className="form-control" value={form.endDate} onChange={handleFormChange} required />
              </div>
            </div>

            {/* ── Template loader ── */}
            <div className="mb-4 p-3 rounded" style={{ background: "#ede9fe" }}>
              <p className="fw-semibold mb-2" style={{ fontSize: "13px" }}>⚡ Quick Load Template:</p>
              <div className="d-flex gap-2">
                <button type="button" className="btn btn-sm btn-primary" onClick={() => loadTemplate("student")}>
                  Load Student Template
                </button>
                <button type="button" className="btn btn-sm btn-info text-white" onClick={() => loadTemplate("faculty")}>
                  Load Faculty Template
                </button>
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setQuestions([{ question: "", type: "rating", options: [] }])}>
                  Clear All
                </button>
              </div>
            </div>

            {/* ── Questions ── */}
            <div className="mb-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold mb-0">Questions ({questions.length})</h6>
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={addQuestion}>
                  <FaPlus className="me-1" /> Add Question
                </button>
              </div>

              {questions.map((q, i) => (
                <div key={i} className="card border p-3 mb-3" style={{ borderRadius: "12px" }}>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="fw-semibold" style={{ fontSize: "13px", color: "#6366f1" }}>
                      Question {i + 1}
                    </span>
                    {questions.length > 1 && (
                      <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeQuestion(i)}>
                        <FaTrash size={12} />
                      </button>
                    )}
                  </div>

                  <div className="row g-2">
                    <div className="col-md-8">
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Enter question..."
                        value={q.question}
                        onChange={(e) => updateQuestion(i, "question", e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <select
                        className="form-select"
                        value={q.type}
                        onChange={(e) => updateQuestion(i, "type", e.target.value)}
                      >
                        <option value="rating">⭐ Rating (1-5)</option>
                        <option value="mcq">🔘 Multiple Choice</option>
                        <option value="text">📝 Text Answer</option>
                      </select>
                    </div>
                  </div>

                  {/* MCQ options */}
                  {q.type === "mcq" && (
                    <div className="mt-2">
                      <label className="form-label" style={{ fontSize: "12px", color: "#6b7280" }}>Options:</label>
                      {(q.options || []).map((opt, oi) => (
                        <div key={oi} className="d-flex gap-2 mb-1">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder={`Option ${oi + 1}`}
                            value={opt}
                            onChange={(e) => updateOption(i, oi, e.target.value)}
                          />
                          <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeOption(i, oi)}>
                            ✕
                          </button>
                        </div>
                      ))}
                      <button type="button" className="btn btn-sm btn-outline-primary mt-1" onClick={() => addOption(i)}>
                        + Add Option
                      </button>
                    </div>
                  )}

                  {/* Rating preview */}
                  {q.type === "rating" && (
                    <div className="mt-2 d-flex gap-2">
                      {[1,2,3,4,5].map((n) => (
                        <span key={n} style={{ fontSize: "20px", color: "#f59e0b" }}>★</span>
                      ))}
                      <span className="text-muted" style={{ fontSize: "12px", alignSelf: "center" }}>
                        Students will rate 1-5
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <button
              type="submit"
              className="btn w-100 fw-bold text-white"
              style={{ background: "linear-gradient(135deg,#4f46e5,#9333ea)", padding: "14px", borderRadius: "12px", fontSize: "16px" }}
              disabled={saving}
            >
              {saving ? <><span className="spinner-border spinner-border-sm me-2" />Creating...</> : "💬 Create Feedback Form"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
