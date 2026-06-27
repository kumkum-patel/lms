import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from "recharts";

const API = "http://localhost:5000/api/attendance";

const Attendance = () => {
  const [records,   setRecords]   = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  const studentId = localStorage.getItem("studentId");

  useEffect(() => {
    if (studentId) {
      fetchAll();
    }
  }, [studentId]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };
      const [recRes, anaRes] = await Promise.all([
        axios.get(`${API}/student/${studentId}`, { headers }),
        axios.get(`${API}/analytics/${studentId}`, { headers }),
      ]);
      setRecords(recRes.data.records   || []);
      setAnalytics(anaRes.data         || null);
    } catch (err) {
      console.error("Fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  // ── Derived values ──────────────────────────────────────────
  const overall     = analytics?.overall     || { total: 0, present: 0, absent: 0, percentage: 0 };
  const subjectWise = analytics?.subjectWise || [];
  const monthly     = analytics?.monthly     || [];
  const warnings    = analytics?.warnings    || [];
  const hasWarning  = analytics?.hasWarning  || false;

  const pct = overall.percentage || 0;
  const circleColor = pct >= 75 ? "#22c55e" : pct >= 60 ? "#f59e0b" : "#ef4444";

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "60vh" }}>
        <div className="text-center">
          <div className="spinner-border text-primary mb-3" />
          <p className="text-muted">Loading attendance data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid py-4 px-4" style={{ maxWidth: "1100px" }}>

      {/* ── PAGE HEADER ── */}
      <div className="mb-4">
        <h3 className="fw-bold mb-1">My Attendance</h3>
        <p className="text-muted mb-0">Track your attendance across all subjects</p>
      </div>

      {/* ── WARNING BANNER ── */}
      {hasWarning && (
        <div className="alert alert-danger d-flex align-items-start gap-3 mb-4" role="alert">
          <span style={{ fontSize: "24px" }}>⚠️</span>
          <div>
            <strong>Attendance Warning!</strong>
            <p className="mb-1 mt-1">
              Your attendance is below 75% in {warnings.length} subject{warnings.length > 1 ? "s" : ""}:
            </p>
            <ul className="mb-0">
              {warnings.map((w) => (
                <li key={w.subject}>
                  <strong>{w.subject}</strong> — {w.percentage}%
                  {w.classesNeeded > 0 && (
                    <span className="text-danger ms-2">
                      (Attend {w.classesNeeded} more class{w.classesNeeded > 1 ? "es" : ""} to reach 75%)
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* ── STAT CARDS ── */}
      <div className="row g-3 mb-4">

        {/* Overall % — circular indicator */}
        <div className="col-md-3">
          <div className="card shadow-sm h-100 text-center p-4">
            <p className="text-muted mb-3 fw-semibold">Overall Attendance</p>
            <div style={{ position: "relative", display: "inline-block", margin: "0 auto" }}>
              <svg width="100" height="100" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#e5e7eb" strokeWidth="10" />
                <circle
                  cx="50" cy="50" r="40" fill="none"
                  stroke={circleColor} strokeWidth="10"
                  strokeDasharray={`${2 * Math.PI * 40}`}
                  strokeDashoffset={`${2 * Math.PI * 40 * (1 - pct / 100)}`}
                  strokeLinecap="round"
                  transform="rotate(-90 50 50)"
                  style={{ transition: "stroke-dashoffset 0.8s ease" }}
                />
              </svg>
              <div style={{
                position: "absolute", top: "50%", left: "50%",
                transform: "translate(-50%,-50%)",
                fontSize: "18px", fontWeight: "bold", color: circleColor,
              }}>
                {pct}%
              </div>
            </div>
            <p className="mt-2 mb-0" style={{ fontSize: "13px", color: circleColor, fontWeight: 600 }}>
              {pct >= 75 ? "✅ Good Standing" : pct >= 60 ? "⚠️ At Risk" : "❌ Critical"}
            </p>
          </div>
        </div>

        <div className="col-md-3">
          <div className="card shadow-sm h-100 p-4 text-center">
            <p className="text-muted fw-semibold mb-2">Total Classes</p>
            <h2 className="fw-bold text-primary">{overall.total}</h2>
            <p className="text-muted mb-0" style={{ fontSize: "13px" }}>Across all subjects</p>
          </div>
        </div>

        <div className="col-md-3">
          <div className="card shadow-sm h-100 p-4 text-center">
            <p className="text-muted fw-semibold mb-2">Present</p>
            <h2 className="fw-bold text-success">{overall.present}</h2>
            <p className="text-muted mb-0" style={{ fontSize: "13px" }}>Classes attended</p>
          </div>
        </div>

        <div className="col-md-3">
          <div className="card shadow-sm h-100 p-4 text-center">
            <p className="text-muted fw-semibold mb-2">Absent</p>
            <h2 className="fw-bold text-danger">{overall.absent}</h2>
            <p className="text-muted mb-0" style={{ fontSize: "13px" }}>Classes missed</p>
          </div>
        </div>

      </div>

      {/* ── TABS ── */}
      <ul className="nav nav-tabs mb-4">
        {["overview", "subject-wise", "monthly", "records"].map((tab) => (
          <li className="nav-item" key={tab}>
            <button
              className={`nav-link ${activeTab === tab ? "active fw-semibold" : ""}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab === "overview"     && "📊 Overview"}
              {tab === "subject-wise" && "📚 Subject-wise"}
              {tab === "monthly"      && "📅 Monthly"}
              {tab === "records"      && "📋 All Records"}
            </button>
          </li>
        ))}
      </ul>

      {/* ── TAB: OVERVIEW ── */}
      {activeTab === "overview" && (
        <div className="row g-4">
          {/* Subject-wise bar chart */}
          <div className="col-md-7">
            <div className="card shadow-sm p-4">
              <h6 className="fw-bold mb-3">Subject-wise Attendance %</h6>
              {subjectWise.length === 0 ? (
                <p className="text-muted text-center py-4">No data yet</p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={subjectWise} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v) => [`${v}%`, "Attendance"]} />
                    <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                      {subjectWise.map((entry, i) => (
                        <Cell
                          key={i}
                          fill={entry.percentage >= 75 ? "#22c55e" : entry.percentage >= 60 ? "#f59e0b" : "#ef4444"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Quick subject summary */}
          <div className="col-md-5">
            <div className="card shadow-sm p-4">
              <h6 className="fw-bold mb-3">Subject Summary</h6>
              {subjectWise.length === 0 ? (
                <p className="text-muted text-center py-4">No data yet</p>
              ) : (
                <div style={{ maxHeight: "250px", overflowY: "auto" }}>
                  {subjectWise.map((s) => (
                    <div key={s.subject} className="mb-3">
                      <div className="d-flex justify-content-between mb-1">
                        <span style={{ fontSize: "13px", fontWeight: 600 }}>{s.subject}</span>
                        <span
                          style={{
                            fontSize: "13px", fontWeight: 700,
                            color: s.percentage >= 75 ? "#22c55e" : s.percentage >= 60 ? "#f59e0b" : "#ef4444",
                          }}
                        >
                          {s.percentage}%
                        </span>
                      </div>
                      <div className="progress" style={{ height: "6px", borderRadius: "10px" }}>
                        <div
                          className="progress-bar"
                          style={{
                            width: `${s.percentage}%`,
                            background: s.percentage >= 75 ? "#22c55e" : s.percentage >= 60 ? "#f59e0b" : "#ef4444",
                            borderRadius: "10px",
                          }}
                        />
                      </div>
                      <div className="d-flex justify-content-between mt-1">
                        <span style={{ fontSize: "11px", color: "#6b7280" }}>{s.present}/{s.total} classes</span>
                        {s.percentage < 75 && (
                          <span style={{ fontSize: "11px", color: "#ef4444" }}>⚠️ Below 75%</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB: SUBJECT-WISE ── */}
      {activeTab === "subject-wise" && (
        <div className="card shadow-sm p-4">
          <h6 className="fw-bold mb-3">Subject-wise Attendance Detail</h6>
          {subjectWise.length === 0 ? (
            <p className="text-muted text-center py-4">No records found</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered align-middle">
                <thead className="table-light">
                  <tr>
                    <th>Subject</th>
                    <th className="text-center">Total</th>
                    <th className="text-center">Present</th>
                    <th className="text-center">Absent</th>
                    <th className="text-center">Percentage</th>
                    <th className="text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {subjectWise.map((s) => (
                    <tr key={s.subject}>
                      <td className="fw-semibold">{s.subject}</td>
                      <td className="text-center">{s.total}</td>
                      <td className="text-center text-success fw-semibold">{s.present}</td>
                      <td className="text-center text-danger fw-semibold">{s.absent}</td>
                      <td className="text-center">
                        <div className="d-flex align-items-center gap-2">
                          <div className="progress flex-grow-1" style={{ height: "8px" }}>
                            <div
                              className="progress-bar"
                              style={{
                                width: `${s.percentage}%`,
                                background: s.percentage >= 75 ? "#22c55e" : s.percentage >= 60 ? "#f59e0b" : "#ef4444",
                              }}
                            />
                          </div>
                          <span style={{ fontSize: "13px", fontWeight: 700, minWidth: "40px" }}>
                            {s.percentage}%
                          </span>
                        </div>
                      </td>
                      <td className="text-center">
                        {s.percentage >= 75 ? (
                          <span className="badge bg-success">✅ Safe</span>
                        ) : s.percentage >= 60 ? (
                          <span className="badge bg-warning text-dark">⚠️ At Risk</span>
                        ) : (
                          <span className="badge bg-danger">❌ Critical</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── TAB: MONTHLY ── */}
      {activeTab === "monthly" && (
        <div className="card shadow-sm p-4">
          <h6 className="fw-bold mb-3">Monthly Attendance Trend</h6>
          {monthly.length === 0 ? (
            <p className="text-muted text-center py-4">No records found</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={monthly} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => [`${v}%`, "Attendance"]} />
                  <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                    {monthly.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={entry.percentage >= 75 ? "#22c55e" : entry.percentage >= 60 ? "#f59e0b" : "#ef4444"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>

              <div className="table-responsive mt-4">
                <table className="table table-bordered">
                  <thead className="table-light">
                    <tr>
                      <th>Month</th>
                      <th className="text-center">Total</th>
                      <th className="text-center">Present</th>
                      <th className="text-center">Absent</th>
                      <th className="text-center">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthly.map((m) => (
                      <tr key={m.month}>
                        <td className="fw-semibold">{m.month}</td>
                        <td className="text-center">{m.total}</td>
                        <td className="text-center text-success">{m.present}</td>
                        <td className="text-center text-danger">{m.absent}</td>
                        <td className="text-center">
                          <span
                            className="fw-bold"
                            style={{
                              color: m.percentage >= 75 ? "#22c55e" : m.percentage >= 60 ? "#f59e0b" : "#ef4444",
                            }}
                          >
                            {m.percentage}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── TAB: ALL RECORDS ── */}
      {activeTab === "records" && (
        <div className="card shadow-sm p-4">
          <h6 className="fw-bold mb-3">All Attendance Records</h6>
          {records.length === 0 ? (
            <p className="text-muted text-center py-4">No records found</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-hover">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Subject</th>
                    <th>Date</th>
                    <th className="text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r, i) => (
                    <tr key={r._id}>
                      <td>{i + 1}</td>
                      <td>{r.subject}</td>
                      <td>{r.date}</td>
                      <td className="text-center">
                        <span className={`badge ${r.status === "Present" ? "bg-success" : "bg-danger"}`}>
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

    </div>
  );
};

export default Attendance;
