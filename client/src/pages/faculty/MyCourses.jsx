import React, { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost:5000/api/subject-assign";

const MyCourses = () => {
  const [assignments, setAssignments] = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [filter,      setFilter]      = useState("");

  const facultyId = localStorage.getItem("facultyId") || "";

  useEffect(() => {
    if (facultyId) fetchAssignments();
    else setLoading(false);
  }, [facultyId]);

  const fetchAssignments = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res   = await axios.get(`${API}/faculty/${facultyId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAssignments(res.data.assignments || []);
    } catch (err) {
      console.error("MyCourses fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  // ── Filter — reads subjectId.name first ───────────────────
  const filtered = assignments.filter((a) =>
    !filter ||
    (a.subjectId?.name || a.subjectName || "").toLowerCase().includes(filter.toLowerCase()) ||
    a.course?.toLowerCase().includes(filter.toLowerCase())
  );

  // Group by course
  const grouped = filtered.reduce((acc, a) => {
    const key = a.course || "General";
    if (!acc[key]) acc[key] = [];
    acc[key].push(a);
    return acc;
  }, {});

  const gradients = [
    "linear-gradient(135deg,#4f46e5,#7c3aed)",
    "linear-gradient(135deg,#06b6d4,#3b82f6)",
    "linear-gradient(135deg,#f97316,#fb7185)",
    "linear-gradient(135deg,#22c55e,#14b8a6)",
    "linear-gradient(135deg,#9333ea,#ec4899)",
    "linear-gradient(135deg,#0ea5e9,#6366f1)",
  ];

  const colors = ["#4f46e5", "#06b6d4", "#f97316", "#22c55e", "#9333ea"];

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" />
        <p className="mt-2 text-muted">Loading your subjects...</p>
      </div>
    );
  }

  return (
    <div className="container-fluid py-4 px-4" style={{ maxWidth: "1000px" }}>

      {/* ── HEADER ── */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">My Subjects</h3>
          <p className="text-muted mb-0">
            {assignments.length} subject{assignments.length !== 1 ? "s" : ""} assigned to you
          </p>
        </div>
        <div
          className="text-center px-4 py-2 rounded"
          style={{ background: "linear-gradient(135deg,#4f46e5,#9333ea)", color: "white" }}
        >
          <div className="fw-bold" style={{ fontSize: "24px" }}>{assignments.length}</div>
          <div style={{ fontSize: "12px" }}>Total Subjects</div>
        </div>
      </div>

      {/* ── EMPTY STATE ── */}
      {assignments.length === 0 ? (
        <div className="text-center py-5">
          <div style={{ fontSize: "48px" }}>📚</div>
          <h5 className="mt-3 text-muted">No subjects assigned yet</h5>
          <p className="text-muted">Contact admin to assign subjects to you</p>
        </div>
      ) : (
        <>
          {/* ── SEARCH ── */}
          <div className="mb-4">
            <input
              type="text"
              className="form-control"
              placeholder="🔍 Search subject or course..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              style={{ borderRadius: "12px", maxWidth: "400px" }}
            />
          </div>

          {/* ── GROUPED BY COURSE ── */}
          {Object.entries(grouped).map(([course, items], gi) => (
            <div className="mb-4" key={course}>

              {/* Course header */}
              <div
                className="p-3 mb-3 rounded text-white d-flex justify-content-between align-items-center"
                style={{ background: gradients[gi % gradients.length], borderRadius: "12px" }}
              >
                <div>
                  <h6 className="fw-bold mb-0">🎓 {course}</h6>
                  <small className="opacity-75">
                    {items.length} subject{items.length > 1 ? "s" : ""}
                  </small>
                </div>
              </div>

              {/* Subject cards */}
              <div className="row g-3">
                {items.map((a, i) => (
                  <div className="col-md-4" key={a._id}>
                    <div
                      className="card shadow-sm border-0 h-100 p-4"
                      style={{
                        borderRadius: "16px",
                        borderLeft: `4px solid ${colors[i % colors.length]}`,
                      }}
                    >
                      {/* Icon */}
                      <div
                        className="mb-3 d-flex align-items-center justify-content-center"
                        style={{
                          width: "48px", height: "48px",
                          background: "#ede9fe",
                          borderRadius: "12px",
                          fontSize: "22px",
                        }}
                      >
                        📖
                      </div>

                      {/* ✅ Subject name — reads subjectId.name first */}
                      <h6 className="fw-bold mb-1">
                        {a.subjectId?.name || a.subjectName || "—"}
                      </h6>

                      {/* Subject code */}
                      {a.subjectId?.code && (
                        <small className="text-muted">{a.subjectId.code}</small>
                      )}

                      {/* Badges */}
                      <div className="mt-3 d-flex flex-column gap-1" style={{ fontSize: "12px" }}>
                        {a.year && (
                          <span className="badge bg-light text-dark border">
                            📅 {a.year}
                          </span>
                        )}
                        {a.semester && (
                          <span className="badge bg-light text-dark border">
                            📚 {a.semester}
                          </span>
                        )}
                        {a.subjectId?.credits && (
                          <span className="badge bg-primary" style={{ width: "fit-content" }}>
                            {a.subjectId.credits} Credits
                          </span>
                        )}
                      </div>

                      {/* Assigned date */}
                      <div
                        className="mt-3 pt-3 border-top"
                        style={{ fontSize: "11px", color: "#9ca3af" }}
                      >
                        Assigned {new Date(a.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
};

export default MyCourses;