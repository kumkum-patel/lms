import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Bar, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement,
  ArcElement, Tooltip, Legend,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const API = "http://localhost:5000/api/feedback";

export default function AdminFeedbackDashboard() {
  const navigate = useNavigate();
  const [forms,   setForms]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab,     setTab]     = useState("forms"); // forms | analytics

  useEffect(() => { fetchForms(); }, []);

  const fetchForms = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/forms`);
      setForms(res.data.forms || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this feedback form and all responses?")) return;
    try {
      await axios.delete(`${API}/${id}`);
      fetchForms();
    } catch (err) {
      alert("Delete failed");
    }
  };

  const now       = new Date();
  const active    = forms.filter((f) => new Date(f.endDate) >= now);
  const expired   = forms.filter((f) => new Date(f.endDate) <  now);
  const totalResp = forms.reduce((s, f) => s + (f.responseCount || 0), 0);

  const audienceCounts = {
    student: forms.filter((f) => f.targetAudience === "student").length,
    faculty: forms.filter((f) => f.targetAudience === "faculty").length,
    both:    forms.filter((f) => f.targetAudience === "both").length,
  };

  const doughnutData = {
    labels:   ["Student Only", "Faculty Only", "Both"],
    datasets: [{
      data: [audienceCounts.student, audienceCounts.faculty, audienceCounts.both],
      backgroundColor: ["#6366f1", "#06b6d4", "#f59e0b"],
      borderWidth: 0,
    }],
  };

  const barData = {
    labels:   forms.slice(0, 6).map((f) => f.title.substring(0, 15) + "..."),
    datasets: [{
      label:           "Responses",
      data:            forms.slice(0, 6).map((f) => f.responseCount || 0),
      backgroundColor: "#6366f1",
      borderRadius:    6,
    }],
  };

  return (
    <div className="container-fluid py-4 px-4" style={{ maxWidth: "1100px" }}>

      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">💬 Feedback Management</h3>
          <p className="text-muted mb-0">Create and manage feedback forms</p>
        </div>
        <button
          className="btn text-white fw-semibold"
          style={{ background: "linear-gradient(90deg,#6366f1,#8b5cf6)", borderRadius: "30px", padding: "10px 24px" }}
          onClick={() => navigate("/admin/feedback/create")}
        >
          + Create Feedback Form
        </button>
      </div>

      {/* Stats */}
      <div className="row g-3 mb-4">
        {[
          { label: "Total Forms",    value: forms.length,  color: "#6366f1" },
          { label: "Active Forms",   value: active.length, color: "#22c55e" },
          { label: "Expired Forms",  value: expired.length, color: "#f59e0b" },
          { label: "Total Responses",value: totalResp,     color: "#06b6d4" },
        ].map((s) => (
          <div className="col-md-3" key={s.label}>
            <div className="card shadow-sm p-4 text-center" style={{ borderRadius: "16px" }}>
              <h3 className="fw-bold" style={{ color: s.color }}>{s.value}</h3>
              <p className="text-muted mb-0" style={{ fontSize: "13px" }}>{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <ul className="nav nav-tabs mb-4">
        {[
          { key: "forms",     label: "📋 Forms" },
          { key: "analytics", label: "📊 Analytics" },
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

      {/* ── FORMS TAB ── */}
      {tab === "forms" && (
        <>
          {loading ? (
            <div className="text-center py-5"><div className="spinner-border text-primary" /></div>
          ) : forms.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <div style={{ fontSize: "48px" }}>💬</div>
              <p className="mt-3">No feedback forms yet. Create one!</p>
            </div>
          ) : (
            forms.map((f) => {
              const isExpired = new Date(f.endDate) < now;
              return (
                <div className="card shadow-sm p-4 mb-3" key={f._id} style={{ borderRadius: "16px" }}>
                  <div className="d-flex justify-content-between align-items-start">
                    <div style={{ flex: 1 }}>
                      <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                        <h5 className="fw-bold mb-0">{f.title}</h5>
                        <span className={`badge ${isExpired ? "bg-secondary" : "bg-success"}`}>
                          {isExpired ? "Expired" : "Active"}
                        </span>
                        <span className="badge bg-primary">{f.targetAudience}</span>
                      </div>
                      {f.description && (
                        <p className="text-muted mb-2" style={{ fontSize: "13px" }}>{f.description}</p>
                      )}
                      <div className="d-flex gap-3 flex-wrap" style={{ fontSize: "13px" }}>
                        <span>📅 Start: <strong>{new Date(f.startDate).toLocaleDateString()}</strong></span>
                        <span>📅 End: <strong>{new Date(f.endDate).toLocaleDateString()}</strong></span>
                        <span>❓ Questions: <strong>{f.questions?.length || 0}</strong></span>
                        <span>📝 Responses: <strong>{f.responseCount || 0}</strong></span>
                        {f.academicYear && <span>🎓 Year: <strong>{f.academicYear}</strong></span>}
                        {f.semester     && <span>📚 Semester: <strong>{f.semester}</strong></span>}
                      </div>
                    </div>
                    <div className="d-flex flex-column gap-2 ms-3">
                      <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => navigate(`/admin/feedback/responses/${f._id}`)}
                      >
                        📊 Responses
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleDelete(f._id)}
                      >
                        🗑 Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </>
      )}

      {/* ── ANALYTICS TAB ── */}
      {tab === "analytics" && (
        <div className="row g-4">
          <div className="col-md-7">
            <div className="card shadow-sm p-4" style={{ borderRadius: "16px" }}>
              <h6 className="fw-bold mb-3">Responses per Form</h6>
              {forms.length === 0 ? (
                <p className="text-muted text-center py-4">No data yet</p>
              ) : (
                <Bar
                  data={barData}
                  options={{
                    responsive: true,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true } },
                  }}
                />
              )}
            </div>
          </div>
          <div className="col-md-5">
            <div className="card shadow-sm p-4" style={{ borderRadius: "16px" }}>
              <h6 className="fw-bold mb-3">Target Audience Distribution</h6>
              {forms.length === 0 ? (
                <p className="text-muted text-center py-4">No data yet</p>
              ) : (
                <Doughnut
                  data={doughnutData}
                  options={{ responsive: true, plugins: { legend: { position: "bottom" } } }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
