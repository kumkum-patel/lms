import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API = "http://localhost:5000/api/exam";

export default function AdminExams() {
  const [exams,   setExams]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState("");

  const navigate = useNavigate();
  const token    = localStorage.getItem("token") || "";
  const headers  = { Authorization: `Bearer ${token}` };

  useEffect(() => { fetchExams(); }, []);

  const fetchExams = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/all`, { headers });
      setExams(res.data.exams || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this exam and all its submissions?")) return;
    try {
      await axios.delete(`${API}/${id}`, { headers });
      fetchExams();
    } catch (err) {
      alert("Delete failed");
    }
  };

  const now = new Date();

  const filtered = exams.filter((e) =>
    !filter ||
    e.title?.toLowerCase().includes(filter.toLowerCase())   ||
    e.subject?.toLowerCase().includes(filter.toLowerCase()) ||
    e.course?.toLowerCase().includes(filter.toLowerCase())
  );

  const stats = {
    total:    exams.length,
    live:     exams.filter((e) => new Date(e.startTime) <= now && new Date(e.endTime) >= now).length,
    upcoming: exams.filter((e) => new Date(e.startTime) > now).length,
    ended:    exams.filter((e) => new Date(e.endTime) < now).length,
  };

  const examStatus = (exam) => {
    const start = new Date(exam.startTime);
    const end   = new Date(exam.endTime);
    if (now < start) return { label: "Upcoming", color: "primary"   };
    if (now > end)   return { label: "Ended",    color: "secondary" };
    return               { label: "Live 🔴",    color: "danger"    };
  };

  return (
    <div className="container-fluid py-4 px-4" style={{ maxWidth: "1100px" }}>

      {/* ── Header ── */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">📝 Exam Overview</h3>
          <p className="text-muted mb-0">All exams across all faculty and subjects</p>
        </div>
        <button
          className="btn btn-primary"
          style={{ borderRadius: "12px", padding: "10px 22px", fontWeight: 600 }}
          onClick={() => navigate("/admin/create-exam")}
        >
          ➕ Create Exam
        </button>
      </div>

      {/* ── Stats ── */}
      <div className="row g-3 mb-4">
        {[
          { label: "Total Exams", value: stats.total,    color: "#6366f1" },
          { label: "Live Now",    value: stats.live,     color: "#ef4444" },
          { label: "Upcoming",    value: stats.upcoming, color: "#f59e0b" },
          { label: "Ended",       value: stats.ended,    color: "#6b7280" },
        ].map((s) => (
          <div className="col-md-3" key={s.label}>
            <div className="card shadow-sm p-4 text-center" style={{ borderRadius: "16px" }}>
              <h3 className="fw-bold mb-0" style={{ color: s.color }}>{s.value}</h3>
              <p className="text-muted mb-0" style={{ fontSize: "13px" }}>{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Search ── */}
      <div className="mb-4">
        <input
          type="text"
          className="form-control"
          placeholder="🔍 Search by title, subject, or course..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          style={{ borderRadius: "12px", maxWidth: "400px" }}
        />
      </div>

      {/* ── Exams list ── */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-5 text-muted">
          <div style={{ fontSize: "48px" }}>📝</div>
          <p className="mt-3">No exams found</p>
          <button
            className="btn btn-primary mt-2"
            style={{ borderRadius: "12px" }}
            onClick={() => navigate("/admin/create-exam")}
          >
            ➕ Create your first exam
          </button>
        </div>
      ) : (
        filtered.map((exam) => {
          const status = examStatus(exam);
          return (
            <div className="card shadow-sm p-4 mb-3" key={exam._id} style={{ borderRadius: "16px" }}>
              <div className="d-flex justify-content-between align-items-start">
                <div style={{ flex: 1 }}>
                  <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                    <h5 className="fw-bold mb-0">{exam.title}</h5>
                    <span className={`badge bg-${status.color}`}>{status.label}</span>
                    <span className="badge bg-light text-dark border">{exam.examType}</span>
                  </div>
                  <p className="text-primary fw-semibold mb-1">
                    {exam.subject} — {exam.course}
                    {exam.facultyName && (
                      <span className="text-muted fw-normal ms-2">
                        by {exam.facultyName}
                      </span>
                    )}
                  </p>
                  <div className="d-flex gap-3 flex-wrap" style={{ fontSize: "13px" }}>
                    <span>🕐 Start: <strong>{new Date(exam.startTime).toLocaleString()}</strong></span>
                    <span>⏰ End: <strong>{new Date(exam.endTime).toLocaleString()}</strong></span>
                    <span>⏱ Duration: <strong>{exam.duration} mins</strong></span>
                    <span>❓ Questions: <strong>{exam.questions?.length || 0}</strong></span>
                    <span>🏆 Marks: <strong>{exam.totalMarks}</strong></span>
                    <span>📤 Submissions: <strong>{exam.submissionCount || 0}</strong></span>
                  </div>
                </div>
                <div className="d-flex flex-column gap-2 ms-3">
                  <button
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => handleDelete(exam._id)}
                  >
                    🗑 Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}