import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API             = "http://localhost:5000/api/assignments";
const SUBMISSIONS_API = "http://localhost:5000/api/assignments/submissions";

function Assignments() {
  const navigate    = useNavigate();
  const [assignments,  setAssignments]  = useState([]);
  const [mySubmissions, setMySubmissions] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [filter,       setFilter]       = useState("all");

  const studentName = localStorage.getItem("studentName");

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
  setLoading(true);
  try {
    // Get student's course from localStorage
    const student = JSON.parse(localStorage.getItem("student")|| "{}");  // ← add this
    const course  = student?.course || "";

    const [aRes, sRes] = await Promise.all([
      axios.get(`${API}?course=${encodeURIComponent(course)}`),  // ← filter by course
      axios.get(`${SUBMISSIONS_API}/student/${encodeURIComponent(studentName)}`),
    ]);
    setAssignments(aRes.data.assignments || aRes.data || []);
    setMySubmissions(sRes.data.submissions || sRes.data || []);
  } catch (err) {
    console.error(err);
  } finally {
    setLoading(false);
  }
};

  // ── Helpers ───────────────────────────────────────────────
  const now = new Date();

  // latest submission for this assignment
  const getMySubmission = (assignmentId) =>
    mySubmissions
      .filter((s) => s.assignmentId?._id === assignmentId)
      .sort((a, b) => b.submissionNo - a.submissionNo)[0];

  const isPastDeadline = (deadline) => new Date(deadline) < now;

  const deadlineLabel = (deadline) => {
    const d    = new Date(deadline);
    const diff = d - now;
    if (diff < 0) return { text: "Deadline passed", color: "#ef4444" };
    const hours = Math.floor(diff / 3600000);
    const days  = Math.floor(hours / 24);
    if (hours < 1)  return { text: "< 1 hour left!", color: "#ef4444" };
    if (hours < 24) return { text: `${hours}h left`,  color: "#f59e0b" };
    return { text: `${days}d left`, color: "#22c55e" };
  };

  const filtered = assignments.filter((a) => {
    const sub  = getMySubmission(a._id);
    const past = isPastDeadline(a.deadline);
    if (filter === "pending")   return !sub && !past;
    if (filter === "submitted") return !!sub;
    if (filter === "late")      return sub?.isLate;
    if (filter === "checked")   return sub?.status === "Checked";
    return true;
  });

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" />
        <p className="mt-2 text-muted">Loading assignments...</p>
      </div>
    );
  }

  return (
    <div className="container py-4" style={{ maxWidth: "900px" }}>

      <h3 className="fw-bold mb-1">📚 My Assignments</h3>
      <p className="text-muted mb-4">{assignments.length} assignments total</p>

      {/* Filter tabs */}
      <div className="d-flex gap-2 mb-4 flex-wrap">
        {[
          { key: "all",       label: "All" },
          { key: "pending",   label: "⏳ Pending" },
          { key: "submitted", label: "✅ Submitted" },
          { key: "late",      label: "⏰ Late" },
          { key: "checked",   label: "📊 Checked" },
        ].map((f) => (
          <button
            key={f.key}
            className={`btn btn-sm ${filter === f.key ? "btn-primary" : "btn-outline-primary"}`}
            style={{ borderRadius: "20px" }}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-5 text-muted">No assignments found</div>
      ) : (
        filtered.map((a) => {
          const sub      = getMySubmission(a._id);
          const past     = isPastDeadline(a.deadline);
          const dlLabel  = deadlineLabel(a.deadline);
          const allSubs  = mySubmissions.filter((s) => s.assignmentId?._id === a._id);

          return (
            <div
              className="card shadow-sm p-4 mb-3"
              key={a._id}
              style={{ borderRadius: "16px", borderLeft: sub ? "4px solid #22c55e" : past ? "4px solid #ef4444" : "4px solid #6366f1" }}
            >
              <div className="d-flex justify-content-between align-items-start">
                <div style={{ flex: 1 }}>

                  {/* Title + badges */}
                  <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                    <h5 className="fw-bold mb-0">{a.title}</h5>
                    {sub?.isLate && <span className="badge bg-danger">⏰ Late</span>}
                    {sub?.status === "Checked" && <span className="badge bg-success">✅ Checked</span>}
                    {a.assignmentType && <span className="badge bg-light text-dark border">{a.assignmentType}</span>}
                  </div>

                  <p className="text-primary fw-semibold mb-1">{a.subject} — {a.course}</p>
                  {a.description && <p className="text-muted mb-2" style={{ fontSize: "13px" }}>{a.description}</p>}

                  {/* Deadline */}
                  <div className="d-flex gap-3 flex-wrap mb-2" style={{ fontSize: "13px" }}>
                    <span>⏰ Deadline: <strong style={{ color: dlLabel.color }}>{new Date(a.deadline).toLocaleString()}</strong></span>
                    <span style={{ color: dlLabel.color, fontWeight: 600 }}>{dlLabel.text}</span>
                    <span>🏆 Marks: <strong>{a.totalMarks}</strong></span>
                  </div>

                  {/* Submission info */}
                  {sub && (
                    <div className="p-2 rounded mt-2" style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", fontSize: "13px" }}>
                      <div className="d-flex gap-3 flex-wrap">
                        <span>📤 Submitted: <strong>{sub.version}</strong></span>
                        <span>🕐 {new Date(sub.submittedAt || sub.createdAt).toLocaleString()}</span>
                        {allSubs.length > 1 && <span>📋 {allSubs.length} submissions total</span>}
                      </div>

                      {/* Marks & feedback */}
                      {sub.status === "Checked" && (
                        <div className="mt-2 p-2 rounded" style={{ background: "#ecfdf5" }}>
                          <span className="fw-bold text-success">
                            📊 Marks: {sub.marks} / {a.totalMarks}
                          </span>
                          {sub.feedback && (
                            <div className="mt-1">
                              💬 Feedback: <em>{sub.feedback}</em>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="d-flex flex-column gap-2 ms-3">
                  <a
                    href={`http://localhost:5000/uploads/${a.questionPdf}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-sm btn-outline-primary"
                  >
                    📄 View
                  </a>

                  {!past && (
                    <button
                      className="btn btn-sm text-white"
                      style={{ background: "linear-gradient(90deg,#2f80ed,#bb6bd9)" }}
                      onClick={() => navigate(`/student/submit/${a._id}`)}
                    >
                      {sub ? "🔄 Resubmit" : "⬆ Submit"}
                    </button>
                  )}

                  {past && !sub && (
                    <span className="badge bg-danger p-2">Closed</span>
                  )}
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

export default Assignments;