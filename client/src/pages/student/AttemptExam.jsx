import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";

const API = "http://localhost:5000/api/exam";

export default function AttemptExam() {
  const { id }    = useParams();
  const navigate  = useNavigate();

  const [exam,        setExam]        = useState(null);
  const [answers,     setAnswers]     = useState({});
  const [loading,     setLoading]     = useState(true);
  const [submitting,  setSubmitting]  = useState(false);
  const [result,      setResult]      = useState(null);
  const [timeLeft,    setTimeLeft]    = useState(0);
  const [startedAt]                   = useState(new Date());
  const [currentQ,    setCurrentQ]    = useState(0);
  const [error,       setError]       = useState("");

  const timerRef = useRef(null);
  const token    = localStorage.getItem("token")     || "";
  const headers  = { Authorization: `Bearer ${token}` };
  const studentName = localStorage.getItem("studentName") || "";
  const studentId   = localStorage.getItem("studentId")   || "";

  useEffect(() => {
    fetchExam();
    return () => clearInterval(timerRef.current);
  }, [id]);

  const fetchExam = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/${id}`, { headers });
      const e   = res.data.exam;
      setExam(e);

      // Init answers
      const init = {};
      e.questions.forEach((q, i) => { init[i] = ""; });
      setAnswers(init);

      // Start countdown timer
      const endTime  = new Date(e.endTime);
      const now      = new Date();
      const remaining = Math.max(0, Math.floor((endTime - now) / 1000));
      const maxSecs   = e.duration * 60;
      setTimeLeft(Math.min(remaining, maxSecs));

      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            handleAutoSubmit(e, init);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

    } catch (err) {
      setError(err.response?.data?.message || "Failed to load exam");
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (questionIndex, value) => {
    setAnswers((prev) => ({ ...prev, [questionIndex]: value }));
  };

  const handleAutoSubmit = async (examData, currentAnswers) => {
    await doSubmit(examData || exam, currentAnswers || answers);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!window.confirm("Submit exam? You cannot change answers after submission.")) return;
    clearInterval(timerRef.current);
    await doSubmit(exam, answers);
  };

  const doSubmit = async (examData, currentAnswers) => {
    setSubmitting(true);
    try {
      const answersArray = examData.questions.map((q, i) => currentAnswers[i] || "");

      const res = await axios.post(`${API}/submit`, {
        examId:     examData._id,
        studentName,
        studentId,
        answers:    answersArray,
        startedAt:  startedAt.toISOString(),
      }, { headers });

      setResult(res.data.result);
    } catch (err) {
      setError(err.response?.data?.message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Timer display ─────────────────────────────────────────
  const formatTime = (secs) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const timerColor = timeLeft < 300 ? "#ef4444" : timeLeft < 600 ? "#f59e0b" : "#22c55e";

  const answeredCount = Object.values(answers).filter((a) => a !== "").length;

  // ── Result screen ─────────────────────────────────────────
  if (result) {
    const gradeColor = result.grade === "A+" || result.grade === "A" ? "#22c55e"
      : result.grade === "B" ? "#6366f1"
      : result.grade === "C" ? "#f59e0b" : "#ef4444";

    return (
      <div style={{ background: "#f5f7fb", minHeight: "100vh", paddingTop: "40px" }}>
        <div className="container" style={{ maxWidth: "600px" }}>
          <div className="card shadow border-0 p-5 text-center" style={{ borderRadius: "24px" }}>
            <div style={{ fontSize: "64px", marginBottom: "16px" }}>
              {result.passed ? "🎉" : "😔"}
            </div>
            <h3 className="fw-bold mb-1">
              {result.passed ? "Congratulations!" : "Better luck next time!"}
            </h3>
            <p className="text-muted mb-4">Exam submitted successfully</p>

            {/* Score circle */}
            <div
              className="mx-auto mb-4 d-flex align-items-center justify-content-center"
              style={{
                width:      "120px",
                height:     "120px",
                borderRadius: "50%",
                background: `conic-gradient(${gradeColor} ${result.percentage * 3.6}deg, #e5e7eb 0deg)`,
              }}
            >
              <div
                style={{
                  width:        "90px",
                  height:       "90px",
                  borderRadius: "50%",
                  background:   "white",
                  display:      "flex",
                  alignItems:   "center",
                  justifyContent: "center",
                  flexDirection: "column",
                }}
              >
                <div className="fw-bold" style={{ fontSize: "22px", color: gradeColor }}>
                  {result.percentage}%
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="row g-3 mb-4">
              {[
                { label: "Score",      value: `${result.score} / ${result.totalMarks}` },
                { label: "Grade",      value: result.grade },
                { label: "Correct",    value: result.answers?.filter((a) => a.isCorrect).length || 0 },
                { label: "Time Taken", value: `${result.timeTaken} mins` },
              ].map((s) => (
                <div className="col-6" key={s.label}>
                  <div className="p-3 rounded" style={{ background: "#f9fafb" }}>
                    <div className="fw-bold" style={{ fontSize: "18px", color: gradeColor }}>{s.value}</div>
                    <div style={{ fontSize: "12px", color: "#6b7280" }}>{s.label}</div>
                  </div>
                </div>
              ))}
            </div>

            <span className={`badge p-3 mb-4 ${result.passed ? "bg-success" : "bg-danger"}`} style={{ fontSize: "16px" }}>
              {result.passed ? "✅ PASSED" : "❌ FAILED"}
            </span>

            {/* Answer review */}
            <div className="text-start mb-4">
              <h6 className="fw-bold mb-3">Answer Review</h6>
              {result.answers?.map((a, i) => (
                <div
                  key={i}
                  className="p-3 rounded mb-2"
                  style={{
                    background: a.isCorrect ? "#f0fdf4" : "#fef2f2",
                    borderLeft: `3px solid ${a.isCorrect ? "#22c55e" : "#ef4444"}`,
                  }}
                >
                  <p className="fw-semibold mb-1" style={{ fontSize: "13px" }}>
                    Q{i + 1}: {a.question}
                  </p>
                  <div style={{ fontSize: "12px" }}>
                    <span className={a.isCorrect ? "text-success" : "text-danger"}>
                      Your answer: <strong>{a.selected || "Not answered"}</strong>
                    </span>
                    {!a.isCorrect && (
                      <span className="text-success ms-3">
                        Correct: <strong>{a.correct}</strong>
                      </span>
                    )}
                    <span className="ms-3 fw-semibold">
                      {a.isCorrect ? `+${a.marksAwarded}` : "0"} marks
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <button
              className="btn btn-primary w-100"
              style={{ borderRadius: "12px", padding: "12px" }}
              onClick={() => navigate("/student/exams")}
            >
              Back to Exams
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Error screen ──────────────────────────────────────────
  if (error) {
    return (
      <div className="container py-5 text-center">
        <div style={{ fontSize: "48px" }}>⚠️</div>
        <h5 className="mt-3 text-danger">{error}</h5>
        <button className="btn btn-primary mt-3" onClick={() => navigate("/student/exams")}>
          Back to Exams
        </button>
      </div>
    );
  }

  if (loading) {
    return <div className="text-center py-5"><div className="spinner-border text-primary" /></div>;
  }

  // ── Exam attempt UI ───────────────────────────────────────
  const currentQuestion = exam?.questions?.[currentQ];

  return (
    <div style={{ background: "#f5f7fb", minHeight: "100vh" }}>

      {/* Fixed top bar */}
      <div
        className="d-flex justify-content-between align-items-center px-4 py-3 shadow-sm"
        style={{ background: "white", position: "sticky", top: 0, zIndex: 100 }}
      >
        <div>
          <h6 className="fw-bold mb-0">{exam.title}</h6>
          <small className="text-muted">{exam.subject} — {exam.course}</small>
        </div>

        {/* Timer */}
        <div
          className="px-4 py-2 rounded fw-bold"
          style={{
            background:   timeLeft < 300 ? "#fef2f2" : "#f0fdf4",
            color:        timerColor,
            fontSize:     "20px",
            border:       `2px solid ${timerColor}`,
            minWidth:     "100px",
            textAlign:    "center",
          }}
        >
          ⏱ {formatTime(timeLeft)}
        </div>

        <div className="text-end">
          <div style={{ fontSize: "13px", color: "#6b7280" }}>
            {answeredCount} / {exam.questions.length} answered
          </div>
          <div
            className="progress mt-1"
            style={{ height: "6px", width: "120px" }}
          >
            <div
              className="progress-bar bg-success"
              style={{ width: `${(answeredCount / exam.questions.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="container py-4" style={{ maxWidth: "900px" }}>
        <div className="row g-4">

          {/* ── Question panel ── */}
          <div className="col-md-8">
            {currentQuestion && (
              <div className="card shadow-sm border-0 p-4" style={{ borderRadius: "16px" }}>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="badge bg-primary" style={{ fontSize: "13px" }}>
                    Question {currentQ + 1} of {exam.questions.length}
                  </span>
                  <span className="badge bg-light text-dark border">
                    {currentQuestion.marks || 1} mark{currentQuestion.marks > 1 ? "s" : ""}
                  </span>
                </div>

                <h5 className="fw-bold mb-4">{currentQuestion.question}</h5>

                {/* MCQ Options */}
                <div className="d-flex flex-column gap-3">
                  {currentQuestion.options?.map((opt, oi) => (
                    <label
                      key={oi}
                      className="d-flex align-items-center gap-3 p-3 rounded"
                      style={{
                        cursor:     "pointer",
                        border:     `2px solid ${answers[currentQ] === opt ? "#6366f1" : "#e5e7eb"}`,
                        background: answers[currentQ] === opt ? "#ede9fe" : "white",
                        borderRadius: "12px",
                        transition: "all 0.15s",
                      }}
                    >
                      <input
                        type="radio"
                        name={`q-${currentQ}`}
                        value={opt}
                        checked={answers[currentQ] === opt}
                        onChange={() => handleAnswer(currentQ, opt)}
                        style={{ display: "none" }}
                      />
                      <div
                        style={{
                          width:        "28px",
                          height:       "28px",
                          borderRadius: "50%",
                          border:       `2px solid ${answers[currentQ] === opt ? "#6366f1" : "#d1d5db"}`,
                          background:   answers[currentQ] === opt ? "#6366f1" : "white",
                          display:      "flex",
                          alignItems:   "center",
                          justifyContent: "center",
                          flexShrink:   0,
                          color:        "white",
                          fontSize:     "12px",
                          fontWeight:   "bold",
                        }}
                      >
                        {answers[currentQ] === opt ? "✓" : String.fromCharCode(65 + oi)}
                      </div>
                      <span className="fw-semibold">{opt}</span>
                    </label>
                  ))}
                </div>

                {/* Navigation */}
                <div className="d-flex justify-content-between mt-4">
                  <button
                    className="btn btn-outline-secondary"
                    onClick={() => setCurrentQ((prev) => Math.max(0, prev - 1))}
                    disabled={currentQ === 0}
                  >
                    ← Previous
                  </button>
                  {currentQ < exam.questions.length - 1 ? (
                    <button
                      className="btn btn-primary"
                      onClick={() => setCurrentQ((prev) => prev + 1)}
                    >
                      Next →
                    </button>
                  ) : (
                    <button
                      className="btn btn-success fw-bold"
                      onClick={handleSubmit}
                      disabled={submitting}
                    >
                      {submitting
                        ? <><span className="spinner-border spinner-border-sm me-2" />Submitting...</>
                        : "Submit Exam ✅"}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ── Question navigator panel ── */}
          <div className="col-md-4">
            <div className="card shadow-sm border-0 p-3" style={{ borderRadius: "16px" }}>
              <h6 className="fw-bold mb-3">Question Navigator</h6>
              <div className="d-flex flex-wrap gap-2 mb-3">
                {exam.questions.map((_, i) => (
                  <button
                    key={i}
                    className="btn btn-sm"
                    style={{
                      width:      "36px",
                      height:     "36px",
                      padding:    0,
                      borderRadius: "8px",
                      background: i === currentQ
                        ? "#6366f1"
                        : answers[i]
                        ? "#22c55e"
                        : "#f3f4f6",
                      color: i === currentQ || answers[i] ? "white" : "#374151",
                      border: "none",
                      fontWeight: 600,
                      fontSize: "13px",
                    }}
                    onClick={() => setCurrentQ(i)}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>

              {/* Legend */}
              <div className="d-flex flex-column gap-1" style={{ fontSize: "12px" }}>
                <div className="d-flex align-items-center gap-2">
                  <div style={{ width: "16px", height: "16px", borderRadius: "4px", background: "#6366f1" }} />
                  <span>Current</span>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <div style={{ width: "16px", height: "16px", borderRadius: "4px", background: "#22c55e" }} />
                  <span>Answered ({answeredCount})</span>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <div style={{ width: "16px", height: "16px", borderRadius: "4px", background: "#f3f4f6", border: "1px solid #e5e7eb" }} />
                  <span>Not answered ({exam.questions.length - answeredCount})</span>
                </div>
              </div>

              <hr />

              {/* Exam info */}
              <div style={{ fontSize: "12px", color: "#6b7280" }}>
                <div>📋 {exam.instructions || "No special instructions"}</div>
                <div className="mt-1">🏆 Passing marks: {exam.passingMarks}</div>
              </div>

              {/* Submit button */}
              <button
                className="btn btn-success w-100 mt-3 fw-bold"
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting
                  ? <><span className="spinner-border spinner-border-sm me-2" />Submitting...</>
                  : `Submit Exam (${answeredCount}/${exam.questions.length})`}
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
