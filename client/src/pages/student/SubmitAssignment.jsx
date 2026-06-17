import React, { useEffect, useState } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";

const API = "http://localhost:5000/api/assignments";
const SUBMISSIONS_API = "http://localhost:5000/api/assignments/submissions";

function SubmitAssignment() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [assignment, setAssignment] = useState(null);
  const [history, setHistory] = useState([]);
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(true);

  const studentName = localStorage.getItem("studentName");
  const studentId = localStorage.getItem("studentId");

  useEffect(() => { fetchData(); }, [id]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch assignment details
      const student = JSON.parse(localStorage.getItem("student"));
      const course = student?.course || "";
      const aRes = await axios.get(`${API}?course=${encodeURIComponent(course)}`);
      const all = aRes.data.assignments || aRes.data || [];
      const found = all.find((a) => a._id === id);
      setAssignment(found || null);

      // Fetch submission history
      if (found) {
        const hRes = await axios.get(
          `${SUBMISSIONS_API}/history/${id}/${encodeURIComponent(studentName)}`
        );
        setHistory(hRes.data.history || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) { alert("Please select a PDF file"); return; }
    setSubmitting(true);

    try {
      const fd = new FormData();
      fd.append("assignmentId", id);
      fd.append("studentName", studentName);
      fd.append("studentId", studentId || "");
      fd.append("answerPdf", file);

      const res = await axios.post(SUBMISSIONS_API, fd);

      setSuccessMsg(res.data.message || "Submitted successfully 🎉");
      setFile(null);
      fetchData(); // refresh history

      setTimeout(() => {
        navigate("/student/assignments");
      }, 2500);
    } catch (err) {
      alert(err.response?.data?.message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Derived ───────────────────────────────────────────────
  const now = assignment ? new Date() : null;
  const deadline = assignment ? new Date(assignment.deadline) : null;
  const isPast = deadline && now > deadline;
  const timeLeft = deadline ? deadline - now : 0;
  const hoursLeft = Math.max(0, Math.floor(timeLeft / 3600000));
  const latestSub = history.length > 0 ? history[history.length - 1] : null;
  const nextVersion = `v${history.length + 1}`;

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" />
      </div>
    );
  }

  if (!assignment) {
    return <div className="container py-5 text-center text-muted">Assignment not found</div>;
  }

  return (
    <div style={{ background: "#f5f7fb", minHeight: "100vh", paddingTop: "30px" }}>
      <div className="container" style={{ maxWidth: "750px" }}>

        <button
          className="btn mb-4"
          style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)", color: "white", borderRadius: "12px", padding: "10px 18px" }}
          onClick={() => navigate("/student/assignments")}
        >
          ← Back to Assignments
        </button>

        {/* Success message */}
        {successMsg && (
          <div className="alert alert-success shadow text-center fw-bold mb-4" style={{ borderRadius: "15px", fontSize: "16px" }}>
            ✅ {successMsg}
          </div>
        )}

        {/* Assignment details card */}
        <div className="card shadow border-0 p-4 mb-4" style={{ borderRadius: "16px" }}>
          <div className="d-flex justify-content-between align-items-start">
            <div>
              <h4 className="fw-bold mb-1">{assignment.title}</h4>
              <p className="text-primary fw-semibold mb-1">{assignment.subject} — {assignment.course}</p>
              {assignment.description && <p className="text-muted mb-2" style={{ fontSize: "13px" }}>{assignment.description}</p>}
            </div>
            <span className={`badge ${isPast ? "bg-danger" : "bg-success"} p-2`}>
              {isPast ? "Closed" : "Active"}
            </span>
          </div>

          <div className="row g-3 mt-1">
            <div className="col-md-4">
              <div className="p-3 rounded text-center" style={{ background: "#f0f9ff" }}>
                <p className="text-muted mb-1" style={{ fontSize: "12px" }}>Deadline</p>
                <p className="fw-bold mb-0" style={{ fontSize: "13px", color: isPast ? "#ef4444" : "#1d4ed8" }}>
                  {new Date(assignment.deadline).toLocaleString()}
                </p>
              </div>
            </div>
            <div className="col-md-4">
              <div className="p-3 rounded text-center" style={{ background: "#fefce8" }}>
                <p className="text-muted mb-1" style={{ fontSize: "12px" }}>Time Remaining</p>
                <p className="fw-bold mb-0" style={{ color: isPast ? "#ef4444" : hoursLeft < 24 ? "#f59e0b" : "#16a34a" }}>
                  {isPast ? "Past deadline" : `${hoursLeft}h left`}
                </p>
              </div>
            </div>
            <div className="col-md-4">
              <div className="p-3 rounded text-center" style={{ background: "#f0fdf4" }}>
                <p className="text-muted mb-1" style={{ fontSize: "12px" }}>Total Marks</p>
                <p className="fw-bold mb-0" style={{ color: "#16a34a" }}>{assignment.totalMarks}</p>
              </div>
            </div>
          </div>

          <div className="mt-3">
            <a
              href={`http://localhost:5000/uploads/${assignment.questionPdf}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline-primary btn-sm"
            >
              📄 View Question Paper
            </a>
          </div>
        </div>

        {/* Latest feedback card */}
        {latestSub?.status === "Checked" && (
          <div className="card shadow border-0 p-4 mb-4" style={{ borderRadius: "16px", borderLeft: "4px solid #22c55e" }}>
            <h6 className="fw-bold mb-3">📊 Faculty Feedback</h6>
            <div className="d-flex gap-4">
              <div>
                <p className="text-muted mb-1" style={{ fontSize: "12px" }}>Marks</p>
                <h4 className="fw-bold text-success">{latestSub.marks} / {assignment.totalMarks}</h4>
              </div>
              <div style={{ flex: 1 }}>
                <p className="text-muted mb-1" style={{ fontSize: "12px" }}>Feedback</p>
                <p className="mb-0">{latestSub.feedback || <span className="text-muted">No feedback provided</span>}</p>
              </div>
            </div>
          </div>
        )}

        {/* Upload form */}
        {!isPast ? (
          <div className="card shadow border-0 p-4 mb-4" style={{ borderRadius: "16px" }}>
            <h6 className="fw-bold mb-1">
              {history.length > 0 ? `🔄 Resubmit Assignment (${nextVersion})` : "⬆ Submit Assignment"}
            </h6>
            {history.length > 0 && (
              <p className="text-muted mb-3" style={{ fontSize: "13px" }}>
                You have already submitted {history.length} time{history.length > 1 ? "s" : ""}. This will create a new version.
              </p>
            )}

            <form onSubmit={handleSubmit}>
              <label className="form-label fw-semibold">Upload Answer PDF</label>
              <input
                type="file"
                accept="application/pdf"
                className="form-control mb-3"
                onChange={(e) => setFile(e.target.files[0])}
                required
              />
              {file && (
                <div className="alert alert-info py-2 mb-3" style={{ fontSize: "13px" }}>
                  📄 Selected: {file.name} ({(file.size / 1024).toFixed(1)} KB)
                </div>
              )}

              <button
                type="submit"
                className="btn w-100 text-white fw-bold"
                style={{ background: "linear-gradient(90deg,#2f80ed,#bb6bd9)", padding: "12px", borderRadius: "25px" }}
                disabled={submitting}
              >
                {submitting
                  ? <><span className="spinner-border spinner-border-sm me-2" />Submitting...</>
                  : history.length > 0 ? `🔄 Resubmit (${nextVersion})` : "⬆ Submit Assignment"}
              </button>
            </form>
          </div>
        ) : (
          <div className="alert alert-danger text-center fw-bold" style={{ borderRadius: "12px" }}>
            ❌ Deadline has passed. Submissions are closed.
          </div>
        )}

        {/* Submission history */}
        {history.length > 0 && (
          <div className="card shadow border-0 p-4" style={{ borderRadius: "16px" }}>
            <h6 className="fw-bold mb-3">📋 Your Submission History</h6>
            <div className="table-responsive">
              <table className="table table-bordered align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Version</th>
                    <th>Submitted At</th>
                    <th className="text-center">Late?</th>
                    <th className="text-center">Status</th>
                    <th className="text-center">Marks</th>
                    <th>Feedback</th>
                    <th>File</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h._id}>
                      <td>{h.submissionNo}</td>
                      <td><span className="badge bg-secondary">{h.version}</span></td>
                      <td style={{ fontSize: "13px" }}>
                        {new Date(h.submittedAt || h.createdAt).toLocaleString()}
                      </td>
                      <td className="text-center">
                        {h.isLate
                          ? <span className="badge bg-danger">⏰ {h.minutesLate}m late</span>
                          : <span className="badge bg-success">✅ On time</span>}
                      </td>
                      <td className="text-center">
                        <span className={`badge ${h.status === "Checked" ? "bg-success" :
                          h.status === "Resubmitted" ? "bg-info" : "bg-warning text-dark"
                          }`}>
                          {h.status}
                        </span>
                      </td>
                      <td className="text-center fw-bold">
                        {h.marks !== null && h.marks !== undefined ? `${h.marks}/${assignment.totalMarks}` : "—"}
                      </td>
                      <td style={{ fontSize: "13px" }}>{h.feedback || "—"}</td>
                      <td>
                        <a
                          href={`http://localhost:5000/uploads/${h.answerPdf}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-sm btn-outline-primary"
                        >
                          📄
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default SubmitAssignment;