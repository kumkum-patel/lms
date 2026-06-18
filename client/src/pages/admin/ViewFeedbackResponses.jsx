import React, { useEffect, useState } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  BarElement, Tooltip, Legend,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const API = "http://localhost:5000/api/feedback";

export default function ViewFeedbackResponses() {
  const { formId }  = useParams();
  const navigate    = useNavigate();
  const [data,      setData]      = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [activeTab, setActiveTab] = useState("analytics");

  // Filters
  const [filterRole,   setFilterRole]   = useState("");
  const [filterCourse, setFilterCourse] = useState("");

  useEffect(() => { fetchData(); }, [formId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/responses/${formId}`);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-5"><div className="spinner-border text-primary" /></div>;
  }

  if (!data?.form) {
    return <div className="text-center py-5 text-muted">Form not found</div>;
  }

  const { form, responses, analytics } = data;

  // Filter responses
  const filtered = responses.filter((r) => {
    const roleMatch   = !filterRole   || r.role   === filterRole;
    const courseMatch = !filterCourse || r.course === filterCourse;
    return roleMatch && courseMatch;
  });

  const courses = [...new Set(responses.map((r) => r.course).filter(Boolean))];

  // Rating questions for chart
  const ratingQuestions = Object.values(analytics).filter((a) => a.type === "rating");

  const barData = {
    labels:   ratingQuestions.map((q) => q.question.substring(0, 25) + "..."),
    datasets: [{
      label:           "Average Rating (out of 5)",
      data:            ratingQuestions.map((q) => q.average),
      backgroundColor: ratingQuestions.map((q) =>
        q.average >= 4 ? "#22c55e" : q.average >= 3 ? "#f59e0b" : "#ef4444"
      ),
      borderRadius: 6,
    }],
  };

  const StarRating = ({ value }) => (
    <div className="d-flex align-items-center gap-1">
      {[1,2,3,4,5].map((n) => (
        <span key={n} style={{ color: n <= Math.round(value) ? "#f59e0b" : "#d1d5db", fontSize: "16px" }}>★</span>
      ))}
      <span className="fw-bold ms-1" style={{ fontSize: "14px" }}>{value}</span>
    </div>
  );

  return (
    <div className="container-fluid py-4 px-4" style={{ maxWidth: "1100px" }}>

      <button
        className="btn mb-4"
        style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)", color: "white", borderRadius: "12px", padding: "10px 18px" }}
        onClick={() => navigate("/admin/feedback")}
      >
        ← Back to Feedback
      </button>

      {/* Form info */}
      <div className="card shadow-sm p-4 mb-4" style={{ borderRadius: "16px" }}>
        <div className="d-flex justify-content-between align-items-start">
          <div>
            <h4 className="fw-bold mb-1">{form.title}</h4>
            {form.description && <p className="text-muted mb-2">{form.description}</p>}
            <div className="d-flex gap-3 flex-wrap" style={{ fontSize: "13px" }}>
              <span>🎯 Audience: <strong>{form.targetAudience}</strong></span>
              <span>📅 {new Date(form.startDate).toLocaleDateString()} — {new Date(form.endDate).toLocaleDateString()}</span>
              {form.academicYear && <span>🎓 {form.academicYear}</span>}
              {form.semester     && <span>📚 {form.semester}</span>}
              <span>📝 Total Responses: <strong>{responses.length}</strong></span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="row g-3 mb-4">
        {[
          { label: "Total Responses",    value: responses.length,                                    color: "#6366f1" },
          { label: "Student Responses",  value: responses.filter((r) => r.role === "student").length, color: "#22c55e" },
          { label: "Faculty Responses",  value: responses.filter((r) => r.role === "faculty").length, color: "#06b6d4" },
          { label: "Avg Rating",
            value: ratingQuestions.length
              ? (ratingQuestions.reduce((s, q) => s + Number(q.average), 0) / ratingQuestions.length).toFixed(1) + " ★"
              : "N/A",
            color: "#f59e0b" },
        ].map((s) => (
          <div className="col-md-3" key={s.label}>
            <div className="card shadow-sm p-4 text-center" style={{ borderRadius: "12px" }}>
              <h3 className="fw-bold" style={{ color: s.color }}>{s.value}</h3>
              <p className="text-muted mb-0" style={{ fontSize: "12px" }}>{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <ul className="nav nav-tabs mb-4">
        {[
          { key: "analytics",  label: "📊 Analytics" },
          { key: "responses",  label: `📋 All Responses (${responses.length})` },
        ].map((t) => (
          <li className="nav-item" key={t.key}>
            <button
              className={`nav-link ${activeTab === t.key ? "active fw-semibold" : ""}`}
              onClick={() => setActiveTab(t.key)}
            >
              {t.label}
            </button>
          </li>
        ))}
      </ul>

      {/* ── ANALYTICS ── */}
      {activeTab === "analytics" && (
        <>
          {/* Rating chart */}
          {ratingQuestions.length > 0 && (
            <div className="card shadow-sm p-4 mb-4" style={{ borderRadius: "16px" }}>
              <h6 className="fw-bold mb-3">Average Ratings per Question</h6>
              <Bar
                data={barData}
                options={{
                  responsive: true,
                  plugins: { legend: { display: false } },
                  scales: { y: { beginAtZero: true, max: 5 } },
                }}
              />
            </div>
          )}

          {/* Per-question analytics cards */}
          <div className="row g-3">
            {Object.entries(analytics).map(([qId, qa]) => (
              <div className="col-md-6" key={qId}>
                <div className="card shadow-sm p-4 h-100" style={{ borderRadius: "16px" }}>
                  <p className="fw-semibold mb-2" style={{ fontSize: "14px" }}>{qa.question}</p>

                  {qa.type === "rating" && (
                    <>
                      <StarRating value={qa.average} />
                      <p className="text-muted mt-1 mb-0" style={{ fontSize: "12px" }}>
                        Based on {qa.count} response{qa.count !== 1 ? "s" : ""}
                      </p>
                      <div className="progress mt-2" style={{ height: "8px" }}>
                        <div
                          className="progress-bar"
                          style={{
                            width: `${(qa.average / 5) * 100}%`,
                            background: qa.average >= 4 ? "#22c55e" : qa.average >= 3 ? "#f59e0b" : "#ef4444",
                          }}
                        />
                      </div>
                    </>
                  )}

                  {qa.type === "mcq" && (
                    <div>
                      {Object.entries(qa.counts || {}).map(([opt, cnt]) => (
                        <div key={opt} className="mb-1">
                          <div className="d-flex justify-content-between mb-1">
                            <span style={{ fontSize: "13px" }}>{opt}</span>
                            <span style={{ fontSize: "13px", fontWeight: 600 }}>{cnt}</span>
                          </div>
                          <div className="progress" style={{ height: "6px" }}>
                            <div
                              className="progress-bar bg-primary"
                              style={{ width: `${(cnt / responses.length) * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {qa.type === "text" && (
                    <div style={{ maxHeight: "120px", overflowY: "auto" }}>
                      {(qa.answers || []).slice(0, 5).map((ans, i) => (
                        <p key={i} className="mb-1 p-2 rounded" style={{ background: "#f9fafb", fontSize: "12px" }}>
                          "{ans}"
                        </p>
                      ))}
                      {qa.answers?.length > 5 && (
                        <p className="text-muted" style={{ fontSize: "12px" }}>
                          +{qa.answers.length - 5} more responses
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ── ALL RESPONSES ── */}
      {activeTab === "responses" && (
        <>
          {/* Filters */}
          <div className="card shadow-sm p-3 mb-4" style={{ borderRadius: "12px" }}>
            <div className="row g-3">
              <div className="col-md-4">
                <select className="form-select" value={filterRole} onChange={(e) => setFilterRole(e.target.value)}>
                  <option value="">All Roles</option>
                  <option value="student">Students</option>
                  <option value="faculty">Faculty</option>
                </select>
              </div>
              <div className="col-md-4">
                <select className="form-select" value={filterCourse} onChange={(e) => setFilterCourse(e.target.value)}>
                  <option value="">All Courses</option>
                  {courses.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="col-md-4">
                <button className="btn btn-outline-secondary w-100" onClick={() => { setFilterRole(""); setFilterCourse(""); }}>
                  Clear Filters
                </button>
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <p className="text-center text-muted py-5">No responses found</p>
          ) : (
            filtered.map((r) => (
              <div className="card shadow-sm p-4 mb-3" key={r._id} style={{ borderRadius: "16px" }}>
                <div className="d-flex justify-content-between align-items-start mb-3">
                  <div>
                    <h6 className="fw-bold mb-0">{r.submittedBy}</h6>
                    <div className="d-flex gap-2 mt-1">
                      <span className={`badge ${r.role === "student" ? "bg-success" : "bg-info"}`}>
                        {r.role}
                      </span>
                      {r.course && <span className="badge bg-light text-dark border">{r.course}</span>}
                      {r.semester && <span className="badge bg-light text-dark border">{r.semester}</span>}
                    </div>
                  </div>
                  <span style={{ fontSize: "12px", color: "#9ca3af" }}>
                    {new Date(r.submittedAt).toLocaleString()}
                  </span>
                </div>
                <div className="row g-2">
                  {r.answers.map((a, i) => (
                    <div className="col-md-6" key={i}>
                      <div className="p-2 rounded" style={{ background: "#f9fafb", fontSize: "13px" }}>
                        <p className="fw-semibold mb-1">{a.question}</p>
                        {a.type === "rating" ? (
                          <div className="d-flex">
                            {[1,2,3,4,5].map((n) => (
                              <span key={n} style={{ color: n <= a.answer ? "#f59e0b" : "#d1d5db" }}>★</span>
                            ))}
                            <span className="ms-1 fw-bold">{a.answer}/5</span>
                          </div>
                        ) : (
                          <span>{a.answer || "—"}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </>
      )}
    </div>
  );
}
