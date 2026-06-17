import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API            = "http://localhost:5000/api/assignments";
const SUBJECT_ASSIGN = "http://localhost:5000/api/subject-assign";

function Assignment() {
  const navigate = useNavigate();

  const [assignments,      setAssignments]      = useState([]);
  const [assignedSubjects, setAssignedSubjects] = useState([]);
  const [loading,          setLoading]          = useState(true);
  const [filter,           setFilter]           = useState("all");

  const facultyId = localStorage.getItem("facultyId") || "";
  const token     = localStorage.getItem("token")     || "";
  const headers   = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchAssignedSubjects();
  }, []);

  // Fetch assignments only after we know assigned subjects
  const fetchAssignedSubjects = async () => {
    if (!facultyId) { setLoading(false); return; }
    try {
      const res = await axios.get(`${SUBJECT_ASSIGN}/faculty/${facultyId}`, { headers });
      const subjects = res.data.assignments || [];
      setAssignedSubjects(subjects);
      fetchAssignments(subjects);
    } catch (err) {
      console.error("Assigned subjects error:", err);
      setLoading(false);
    }
  };

  const fetchAssignments = async (subjects) => {
    setLoading(true);
    try {
      const res = await axios.get(API, { headers });
      const all = res.data.assignments || res.data || [];

      // Get list of assigned subject names
      const assignedNames = subjects.map(
        (a) => (a.subjectId?.name || a.subjectName || "").toLowerCase()
      );

      // Filter assignments to only those matching assigned subjects
      const filtered = assignedNames.length > 0
        ? all.filter((a) =>
            assignedNames.includes((a.subject || "").toLowerCase())
          )
        : all;

      setAssignments(filtered);
    } catch (err) {
      console.error("Assignments fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this assignment and all its submissions?")) return;
    try {
      await axios.delete(`${API}/${id}`, { headers });
      fetchAssignedSubjects();
    } catch (err) {
      alert("Delete failed");
    }
  };

  const now = new Date();

  const filteredByStatus = assignments.filter((a) => {
    const isPast = new Date(a.deadline) < now;
    if (filter === "active") return !isPast;
    if (filter === "past")   return isPast;
    return true;
  });

  const deadlineStatus = (deadline) => {
    const d    = new Date(deadline);
    const diff = Math.round((d - now) / 3600000);
    if (d < now)    return { label: "Closed",           color: "secondary" };
    if (diff < 24)  return { label: `${diff}h left`,    color: "danger"    };
    if (diff < 72)  return { label: `${Math.round(diff / 24)}d left`, color: "warning" };
    return { label: "Active", color: "success" };
  };

  // Assigned subject names for display
  const assignedSubjectNames = assignedSubjects
    .map((a) => a.subjectId?.name || a.subjectName)
    .filter(Boolean);

  return (
    <div className="container py-4" style={{ maxWidth: "900px" }}>

      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h3 className="fw-bold mb-1">Assignments</h3>
          <p className="text-muted mb-0">{assignments.length} assignments for your subjects</p>
        </div>
        <button
          className="btn text-white fw-semibold"
          style={{ background: "linear-gradient(90deg,#8e2de2,#ff0080)", borderRadius: "30px", padding: "10px 24px" }}
          onClick={() => navigate("/faculty/create-assignment")}
        >
          + Create Assignment
        </button>
      </div>

      {/* Assigned subjects pill bar */}
      {assignedSubjectNames.length > 0 && (
        <div className="mb-4 p-3 rounded" style={{ background: "#ede9fe" }}>
          <span className="fw-semibold me-2" style={{ fontSize: "13px" }}>📚 Your subjects:</span>
          {assignedSubjectNames.map((name) => (
            <span key={name} className="badge bg-primary me-1">{name}</span>
          ))}
        </div>
      )}

      {/* No subjects warning */}
      {assignedSubjects.length === 0 && !loading && (
        <div className="alert alert-warning">
          ⚠️ No subjects assigned to you yet. Contact admin to assign subjects.
        </div>
      )}

      {/* Filter tabs */}
      <div className="d-flex gap-2 mb-4">
        {["all", "active", "past"].map((f) => (
          <button
            key={f}
            className={`btn btn-sm ${filter === f ? "btn-primary" : "btn-outline-primary"}`}
            style={{ borderRadius: "20px" }}
            onClick={() => setFilter(f)}
          >
            {f === "all" ? "All" : f === "active" ? "✅ Active" : "🔒 Closed"}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-5"><div className="spinner-border text-primary" /></div>
      ) : filteredByStatus.length === 0 ? (
        <div className="text-center py-5 text-muted">
          No assignments found for your assigned subjects
        </div>
      ) : (
        filteredByStatus.map((a) => {
          const status = deadlineStatus(a.deadline);
          return (
            <div className="card shadow-sm p-4 mb-3" key={a._id} style={{ borderRadius: "16px" }}>
              <div className="d-flex justify-content-between align-items-start">
                <div style={{ flex: 1 }}>
                  <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                    <h5 className="fw-bold mb-0">{a.title}</h5>
                    <span className={`badge bg-${status.color}`}>{status.label}</span>
                    {a.assignmentType && (
                      <span className="badge bg-light text-dark border">{a.assignmentType}</span>
                    )}
                  </div>
                  <p className="text-primary mb-1 fw-semibold">{a.subject} — {a.course}</p>
                  {a.description && (
                    <p className="text-muted mb-2" style={{ fontSize: "13px" }}>{a.description}</p>
                  )}
                  <div className="d-flex gap-3 flex-wrap" style={{ fontSize: "13px" }}>
                    <span>📅 Start: <strong>{new Date(a.startDate).toLocaleDateString()}</strong></span>
                    <span className={new Date(a.deadline) < now ? "text-danger" : ""}>
                      ⏰ Deadline: <strong>{new Date(a.deadline).toLocaleString()}</strong>
                    </span>
                    <span>🏆 Marks: <strong>{a.totalMarks}</strong></span>
                    <span>📤 Submissions: <strong>{a.submissionCount || 0}</strong></span>
                  </div>
                </div>

                <div className="d-flex flex-column gap-2 ms-3">
                  <a
                    href={`http://localhost:5000/uploads/${a.questionPdf}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-sm btn-outline-primary"
                  >
                    📄 Question
                  </a>
                  <button
                    className="btn btn-sm btn-outline-success"
                    onClick={() => navigate(`/faculty/submissions?assignmentId=${a._id}`)}
                  >
                    📋 Submissions
                  </button>
                  <button
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => handleDelete(a._id)}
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

export default Assignment;