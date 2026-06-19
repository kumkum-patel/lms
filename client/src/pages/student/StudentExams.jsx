import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API = "http://localhost:5000/api/exam";

export default function StudentExams() {
  const navigate = useNavigate();
  const [exams,   setExams]   = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab,     setTab]     = useState("exams");

  const student     = JSON.parse(localStorage.getItem("student") || "{}");
  const studentName = localStorage.getItem("studentName") || "";
  const course      = student?.course || "";
  const token       = localStorage.getItem("token") || "";
  const headers     = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchExams();
    fetchResults();
  }, []);

  const fetchExams = async () => {
    setLoading(true);
    try {
      const res = await axios.get(
        `${API}/student/list?course=${encodeURIComponent(course)}`,
        { headers }
      );
      setExams(res.data.exams || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchResults = async () => {
    if (!studentName) return;
    try {
      const res = await axios.get(
        `${API}/student/${encodeURIComponent(studentName)}/results`,
        { headers }
      );
      setResults(res.data.results || []);
    } catch (err) {
      console.error(err);
    }
  };

  // ── Helpers ───────────────────────────────────────────────
  const now = new Date();

  const getExamStatus = (exam) => {
    const start = new Date(exam.startTime);
    const end   = new Date(exam.endTime);
    if (now < start) return { label: "Upcoming", color: "#6366f1", canAttempt: false };
    if (now > end)   return { label: "Ended",    color: "#6b7280", canAttempt: false };
    return               { label: "Live 🔴",    color: "#ef4444", canAttempt: true  };
  };

  const hasAttempted = (examId) =>
    results.some((r) => r.examId?._id === examId || r.examId === examId);

  const getResult = (examId) =>
    results.find((r) => r.examId?._id === examId || r.examId === examId);

  const gradeColor = (grade) => {
    if (grade === "A+" || grade === "A") return "success";
    if (grade === "B") return "primary";
    if (grade === "C") return "warning";
    return "danger";
  };

  const timeLeft = (endTime) => {
    const diff  = new Date(endTime) - now;
    if (diff <= 0) return "Ended";
    const hours = Math.floor(diff / 3600000);
    const mins  = Math.floor((diff % 3600000) / 60000);
    if (hours > 0) return `${hours}h ${mins}m left`;
    return `${mins}m left`;
  };

  return (
    <div className="container-fluid py-4 px-4" style={{ maxWidth: "900px" }}>

      {/* Header */}
      <div className="mb-4">
        <h3 className="fw-bold mb-1">📝 Exams</h3>
        <p className="text-muted mb-0">
          {exams.length} exam{exams.length !== 1 ? "s" : ""} for your course
          {course && <strong> — {course}</strong>}
        </p>
      </div>

      {/* Stats */}
      <div className="row g-3 mb-4">
        {[
          { label: "Total Exams",   value: exams.length,                              color: "#6366f1" },
          { label: "Attempted",     value: results.length,                            color: "#22c55e" },
          { label: "Pending",       value: exams.filter((e) => !hasAttempted(e._id) && new Date(e.endTime) > now).length, color: "#f59e0b" },
          { label: "Passed",        value: results.filter((r) => r.passed).length,   color: "#06b6d4" },
        ].map((s) => (
          <div className="col-6 col-md-3" key={s.label}>
            <div className="card shadow-sm p-3 text-center" style={{ borderRadius: "12px" }}>
              <h3 className="fw-bold mb-0" style={{ color: s.color }}>{s.value}</h3>
              <p className="text-muted mb-0" style={{ fontSize: "12px" }}>{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <ul className="nav nav-tabs mb-4">
        {[
          { key: "exams",   label: "📋 Available Exams" },
          { key: "results", label: `📊 My Results (${results.length})` },
        ].map((t) => (
          <li className="nav-item" key={t.key}>
            <button
              className={`nav-link ${tab === t.key ? "active fw-semibold" : ""}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          </li>
        ))}
      </ul>

      {/* ── EXAMS TAB ── */}
      {tab === "exams" && (
        <>
          {loading ? (
            <div className="text-center py-5"><div className="spinner-border text-primary" /></div>
          ) : exams.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <div style={{ fontSize: "48px" }}>📝</div>
              <p className="mt-3">No exams available for your course</p>
            </div>
          ) : (
            exams.map((exam) => {
              const status    = getExamStatus(exam);
              const attempted = hasAttempted(exam._id);
              const result    = getResult(exam._id);

              return (
                <div
                  className="card shadow-sm p-4 mb-3"
                  key={exam._id}
                  style={{
                    borderRadius: "16px",
                    borderLeft: attempted
                      ? "4px solid #22c55e"
                      : status.canAttempt
                      ? "4px solid #ef4444"
                      : "4px solid #6366f1",
                  }}
                >
                  <div className="d-flex justify-content-between align-items-start">
                    <div style={{ flex: 1 }}>
                      <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                        <h5 className="fw-bold mb-0">{exam.title}</h5>
                        <span
                          className="badge"
                          style={{ background: status.color, color: "white" }}
                        >
                          {status.label}
                        </span>
                        <span className="badge bg-light text-dark border">{exam.examType}</span>
                        {attempted && (
                          <span className={`badge bg-${result?.passed ? "success" : "danger"}`}>
                            {result?.passed ? "✅ Passed" : "❌ Failed"}
                          </span>
                        )}
                      </div>

                      <p className="text-primary fw-semibold mb-1">
                        {exam.subject} — {exam.course}
                      </p>

                      <div className="d-flex gap-3 flex-wrap" style={{ fontSize: "13px" }}>
                        <span>🕐 Starts: <strong>{new Date(exam.startTime).toLocaleString()}</strong></span>
                        <span>⏰ Ends: <strong>{new Date(exam.endTime).toLocaleString()}</strong></span>
                        <span>⏱ Duration: <strong>{exam.duration} mins</strong></span>
                        <span>❓ Questions: <strong>{exam.questions?.length || 0}</strong></span>
                        <span>🏆 Marks: <strong>{exam.totalMarks}</strong></span>
                        {status.canAttempt && !attempted && (
                          <span style={{ color: "#ef4444", fontWeight: 600 }}>
                            ⏳ {timeLeft(exam.endTime)}
                          </span>
                        )}
                      </div>

                      {/* Result preview */}
                      {attempted && result && (
                        <div
                          className="mt-2 p-2 rounded d-flex gap-3"
                          style={{ background: "#f0fdf4", fontSize: "13px" }}
                        >
                          <span>Score: <strong>{result.score}/{result.totalMarks}</strong></span>
                          <span>Percentage: <strong>{result.percentage}%</strong></span>
                          <span>Grade: <strong className={`text-${gradeColor(result.grade)}`}>{result.grade}</strong></span>
                          {result.feedback && <span>💬 {result.feedback}</span>}
                        </div>
                      )}

                      {exam.instructions && (
                        <p className="text-muted mt-1 mb-0" style={{ fontSize: "12px" }}>
                          📋 {exam.instructions}
                        </p>
                      )}
                    </div>

                    {/* Action button */}
                    <div className="ms-3">
                      {attempted ? (
                        <button
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => setTab("results")}
                        >
                          📊 View Result
                        </button>
                      ) : status.canAttempt ? (
                        <button
                          className="btn btn-sm text-white fw-bold"
                          style={{
                            background:   "linear-gradient(90deg,#ef4444,#f97316)",
                            borderRadius: "20px",
                            padding:      "8px 16px",
                          }}
                          onClick={() => navigate(`/student/exam/${exam._id}`)}
                        >
                          ▶ Start Exam
                        </button>
                      ) : new Date(exam.startTime) > now ? (
                        <span className="badge bg-primary p-2">Upcoming</span>
                      ) : (
                        <span className="badge bg-secondary p-2">Ended</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </>
      )}

      {/* ── RESULTS TAB ── */}
      {tab === "results" && (
        <>
          {results.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <div style={{ fontSize: "48px" }}>📊</div>
              <p className="mt-3">No exam results yet</p>
            </div>
          ) : (
            results.map((r) => (
              <div
                className="card shadow-sm p-4 mb-3"
                key={r._id}
                style={{
                  borderRadius: "16px",
                  borderLeft: `4px solid ${r.passed ? "#22c55e" : "#ef4444"}`,
                }}
              >
                <div className="d-flex justify-content-between align-items-start">
                  <div style={{ flex: 1 }}>
                    <h5 className="fw-bold mb-1">{r.examId?.title || "Exam"}</h5>
                    <p className="text-primary fw-semibold mb-2">
                      {r.examId?.subject} — {r.examId?.course}
                    </p>

                    <div className="row g-2 mb-2">
                      {[
                        { label: "Score",      value: `${r.score} / ${r.totalMarks}`, color: "#6366f1" },
                        { label: "Percentage", value: `${r.percentage}%`,             color: r.percentage >= 75 ? "#22c55e" : "#f59e0b" },
                        { label: "Grade",      value: r.grade,                        color: r.passed ? "#22c55e" : "#ef4444" },
                        { label: "Time Taken", value: `${r.timeTaken} mins`,          color: "#6b7280" },
                      ].map((s) => (
                        <div className="col-6 col-md-3" key={s.label}>
                          <div className="p-2 rounded text-center" style={{ background: "#f9fafb" }}>
                            <div className="fw-bold" style={{ color: s.color, fontSize: "16px" }}>{s.value}</div>
                            <div style={{ fontSize: "11px", color: "#6b7280" }}>{s.label}</div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="d-flex gap-2 align-items-center">
                      <span className={`badge bg-${r.passed ? "success" : "danger"}`}>
                        {r.passed ? "✅ Passed" : "❌ Failed"}
                      </span>
                      <span style={{ fontSize: "12px", color: "#9ca3af" }}>
                        Submitted {new Date(r.submittedAt).toLocaleString()}
                      </span>
                    </div>

                    {r.feedback && (
                      <div
                        className="mt-2 p-2 rounded"
                        style={{ background: "#ede9fe", fontSize: "13px" }}
                      >
                        💬 Faculty Feedback: <em>{r.feedback}</em>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </>
      )}
    </div>
  );
}
