import React, { useEffect, useState } from "react";
import axios from "axios";
import { useSearchParams } from "react-router-dom";

const SUBMISSIONS_API = "http://localhost:5000/api/assignments/submissions";

const FacultySubmissions = () => {
  const [searchParams]   = useSearchParams();
  const filterAssignmentId = searchParams.get("assignmentId");

  const [submissions,  setSubmissions]  = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [activeHistory, setActiveHistory] = useState(null); // { assignmentId, studentName }
  const [history,      setHistory]      = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [feedback,     setFeedback]     = useState({}); // { [id]: { marks, feedback } }
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => { fetchSubmissions(); }, [filterAssignmentId]);

  const fetchSubmissions = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterAssignmentId) params.assignmentId = filterAssignmentId;
      const res = await axios.get(SUBMISSIONS_API, { params });
      setSubmissions(res.data.submissions || res.data || []);
    } catch (err) {
      console.error(err);
      alert("Error fetching submissions");
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async (assignmentId, studentName) => {
    setHistoryLoading(true);
    setActiveHistory({ assignmentId, studentName });
    try {
      const res = await axios.get(
        `${SUBMISSIONS_API}/history/${assignmentId}/${encodeURIComponent(studentName)}`
      );
      setHistory(res.data.history || []);
    } catch (err) {
      console.error(err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleFeedbackChange = (id, field, value) => {
    setFeedback((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));
  };

  const submitFeedback = async (id) => {
    const { marks, feedback: fb } = feedback[id] || {};
    if (marks === undefined || marks === "") {
      alert("Please enter marks");
      return;
    }
    try {
      await axios.put(`${SUBMISSIONS_API}/${id}/feedback`, {
        marks:    Number(marks),
        feedback: fb || "",
      });
      alert("Feedback saved ✅");
      fetchSubmissions();
    } catch (err) {
      alert(err.response?.data?.message || "Error saving feedback");
    }
  };

  // Filter by status
  const filtered = submissions.filter((s) => {
    if (statusFilter === "all")         return true;
    if (statusFilter === "pending")     return s.status === "Pending";
    if (statusFilter === "checked")     return s.status === "Checked";
    if (statusFilter === "late")        return s.isLate;
    if (statusFilter === "resubmitted") return s.status === "Resubmitted";
    return true;
  });

  const counts = {
    all:         submissions.length,
    pending:     submissions.filter((s) => s.status === "Pending").length,
    checked:     submissions.filter((s) => s.status === "Checked").length,
    late:        submissions.filter((s) => s.isLate).length,
    resubmitted: submissions.filter((s) => s.status === "Resubmitted").length,
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" />
        <p className="mt-2 text-muted">Loading submissions...</p>
      </div>
    );
  }

  return (
    <div className="container-fluid py-4 px-4" style={{ maxWidth: "1200px" }}>

      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">📚 Student Submissions</h3>
          <p className="text-muted mb-0">{submissions.length} total submissions</p>
        </div>
        <button className="btn btn-outline-secondary btn-sm" onClick={fetchSubmissions}>
          🔄 Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="row g-3 mb-4">
        {[
          { key: "all",         label: "Total",       color: "#6366f1" },
          { key: "pending",     label: "Pending",     color: "#f59e0b" },
          { key: "checked",     label: "Checked",     color: "#22c55e" },
          { key: "late",        label: "Late",        color: "#ef4444" },
          { key: "resubmitted", label: "Resubmitted", color: "#06b6d4" },
        ].map((s) => (
          <div className="col" key={s.key}>
            <div
              className="card shadow-sm p-3 text-center"
              style={{ borderRadius: "12px", cursor: "pointer", border: statusFilter === s.key ? `2px solid ${s.color}` : "1px solid #e5e7eb" }}
              onClick={() => setStatusFilter(s.key)}
            >
              <h4 className="fw-bold mb-0" style={{ color: s.color }}>{counts[s.key]}</h4>
              <p className="text-muted mb-0" style={{ fontSize: "12px" }}>{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="text-center py-5 text-muted">No submissions found</div>
      ) : (
        <div className="card shadow-sm" style={{ borderRadius: "16px", overflow: "hidden" }}>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead style={{ background: "#1e1b4b", color: "white" }}>
                <tr>
                  <th>Student</th>
                  <th>Assignment</th>
                  <th className="text-center">Version</th>
                  <th>Submitted At</th>
                  <th className="text-center">Status</th>
                  <th className="text-center">Marks</th>
                  <th>Feedback</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s._id} style={{ background: s.isLate ? "#fff5f5" : "inherit" }}>

                    {/* Student */}
                    <td>
                      <div className="fw-semibold">{s.studentName}</div>
                      {s.isLate && (
                        <span className="badge bg-danger" style={{ fontSize: "10px" }}>
                          ⏰ {s.minutesLate}m late
                        </span>
                      )}
                    </td>

                    {/* Assignment */}
                    <td>
                      <div style={{ fontSize: "13px", fontWeight: 600 }}>{s.assignmentId?.title}</div>
                      <div style={{ fontSize: "12px", color: "#6b7280" }}>{s.assignmentId?.subject}</div>
                    </td>

                    {/* Version */}
                    <td className="text-center">
                      <span className="badge bg-secondary">{s.version || "v1"}</span>
                      {s.submissionNo > 1 && (
                        <div style={{ fontSize: "11px", color: "#6b7280" }}>#{s.submissionNo}</div>
                      )}
                    </td>

                    {/* Submitted At */}
                    <td style={{ fontSize: "13px" }}>
                      {new Date(s.submittedAt || s.createdAt).toLocaleString()}
                    </td>

                    {/* Status */}
                    <td className="text-center">
                      <span className={`badge ${
                        s.status === "Checked"     ? "bg-success" :
                        s.status === "Resubmitted" ? "bg-info"    : "bg-warning text-dark"
                      }`}>
                        {s.status}
                      </span>
                    </td>

                    {/* Marks */}
                    <td className="text-center">
                      {s.status === "Checked" ? (
                        <span className="fw-bold text-success">
                          {s.marks} / {s.assignmentId?.totalMarks || 100}
                        </span>
                      ) : (
                        <input
                          type="number"
                          className="form-control form-control-sm"
                          style={{ width: "70px", margin: "auto" }}
                          placeholder="—"
                          min={0}
                          max={s.assignmentId?.totalMarks || 100}
                          value={feedback[s._id]?.marks ?? ""}
                          onChange={(e) => handleFeedbackChange(s._id, "marks", e.target.value)}
                        />
                      )}
                    </td>

                    {/* Feedback */}
                    <td>
                      {s.status === "Checked" ? (
                        <span style={{ fontSize: "13px", color: "#374151" }}>
                          {s.feedback || <span className="text-muted">No feedback</span>}
                        </span>
                      ) : (
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Write feedback..."
                          style={{ minWidth: "160px" }}
                          value={feedback[s._id]?.feedback ?? ""}
                          onChange={(e) => handleFeedbackChange(s._id, "feedback", e.target.value)}
                        />
                      )}
                    </td>

                    {/* Actions */}
                    <td className="text-center">
                      <div className="d-flex flex-column gap-1 align-items-center">
                        <a
                          href={`http://localhost:5000/uploads/${s.answerPdf}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-sm btn-outline-primary"
                        >
                          📄 View
                        </a>

                        {s.status !== "Checked" && (
                          <button
                            className="btn btn-sm btn-success"
                            onClick={() => submitFeedback(s._id)}
                          >
                            ✅ Save
                          </button>
                        )}

                        <button
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => fetchHistory(s.assignmentId?._id, s.studentName)}
                        >
                          📋 History
                        </button>
                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── HISTORY MODAL ── */}
      {activeHistory && (
        <div
          className="modal show d-block"
          style={{ background: "rgba(0,0,0,0.5)" }}
          onClick={() => setActiveHistory(null)}
        >
          <div
            className="modal-dialog modal-lg modal-dialog-centered"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content" style={{ borderRadius: "16px" }}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold">
                  📋 Submission History — {activeHistory.studentName}
                </h5>
                <button className="btn-close" onClick={() => setActiveHistory(null)} />
              </div>
              <div className="modal-body">
                {historyLoading ? (
                  <div className="text-center py-4"><div className="spinner-border text-primary" /></div>
                ) : history.length === 0 ? (
                  <p className="text-center text-muted">No history found</p>
                ) : (
                  <table className="table table-bordered align-middle">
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
                              : <span className="badge bg-success">On time</span>}
                          </td>
                          <td className="text-center">
                            <span className={`badge ${
                              h.status === "Checked"     ? "bg-success" :
                              h.status === "Resubmitted" ? "bg-info"    : "bg-warning text-dark"
                            }`}>
                              {h.status}
                            </span>
                          </td>
                          <td className="text-center fw-bold">
                            {h.marks !== null ? `${h.marks}/${h.assignmentId?.totalMarks || 100}` : "—"}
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
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FacultySubmissions;