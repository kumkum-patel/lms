import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  FaExclamationCircle,
  FaPhoneAlt,
  FaWhatsapp,
  FaEnvelope,
} from "react-icons/fa";
import "../admin/style/dashboard.css";
import "./style/enquiry.css";

const API = "http://localhost:5000/api";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const COMM_ICON = {
  EMAIL: <FaEnvelope />,
  WHATSAPP: <FaWhatsapp />,
  CALL: <FaPhoneAlt />,
  NOTE: "📝",
};

function AdmissionAnalytics() {
  const [analytics, setAnalytics] = useState(null);
  const [stale, setStale] = useState([]);
  const [activity, setActivity] = useState([]);
  const [staleDays, setStaleDays] = useState(3);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAll = async (days = staleDays) => {
    setLoading(true);
    setError("");
    try {
      const [analyticsRes, staleRes, activityRes] = await Promise.all([
        axios.get(`${API}/enquiries/analytics`, authHeader()),
        axios.get(`${API}/enquiries/stale`, { ...authHeader(), params: { days } }),
        axios.get(`${API}/enquiries/activity-log`, { ...authHeader(), params: { limit: 20 } }),
      ]);

      if (analyticsRes.data.success) setAnalytics(analyticsRes.data.analytics);
      if (staleRes.data.success) setStale(staleRes.data.enquiries);
      if (activityRes.data.success) setActivity(activityRes.data.activity);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load analytics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStaleDaysChange = (days) => {
    setStaleDays(days);
    fetchAll(days);
  };

  if (loading && !analytics) {
    return (
      <div className="dashboard-container">
        <div className="text-center text-muted py-5">Loading analytics...</div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="mb-4">
        <h2 className="fw-bold">Admission Analytics</h2>
        <p className="text-muted">Conversion funnel, follow-up reminders, and recent activity</p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {analytics && (
        <>
          {/* CONVERSION RATE CARD */}
          <div className="row g-3 mb-4">
            <div className="col-md-3">
              <div className="stat-card">
                <div>
                  <p>Total Enquiries</p>
                  <h3>{analytics.total}</h3>
                </div>
              </div>
            </div>
            <div className="col-md-3">
              <div className="stat-card">
                <div>
                  <p>Admissions Completed</p>
                  <h3>{analytics.completed}</h3>
                </div>
              </div>
            </div>
            <div className="col-md-3">
              <div className="stat-card">
                <div>
                  <p>Conversion Rate</p>
                  <h3>{analytics.conversionRate}%</h3>
                </div>
              </div>
            </div>
            <div className="col-md-3">
              <div className="stat-card">
                <div>
                  <p>Needs Follow-Up</p>
                  <h3>{stale.length}</h3>
                </div>
              </div>
            </div>
          </div>

          {/* FUNNEL CHART */}
          <div className="card custom-card mb-4 p-4">
            <h5 className="fw-bold mb-3">Conversion Funnel</h5>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={analytics.funnel}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="stage" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* DAILY TREND CHART */}
          <div className="card custom-card mb-4 p-4">
            <h5 className="fw-bold mb-3">Enquiries — Last 30 Days</h5>
            {analytics.dailyTrend.length === 0 ? (
              <p className="text-muted small text-center py-4">No enquiries in the last 30 days.</p>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={analytics.dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#9333ea" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </>
      )}

      {/* FOLLOW-UP REMINDERS */}
      <div className="card custom-card mb-4 p-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold mb-0">
            <FaExclamationCircle className="text-warning me-2" />
            Follow-Up Reminders
          </h5>
          <select
            className="form-select form-select-sm"
            style={{ width: "auto" }}
            value={staleDays}
            onChange={(e) => handleStaleDaysChange(Number(e.target.value))}
          >
            <option value={1}>No contact in 1+ day</option>
            <option value={3}>No contact in 3+ days</option>
            <option value={7}>No contact in 7+ days</option>
            <option value={14}>No contact in 14+ days</option>
          </select>
        </div>

        {stale.length === 0 ? (
          <p className="text-muted small text-center py-3">
            Nothing overdue — all active enquiries have been touched within {staleDays} day{staleDays === 1 ? "" : "s"}.
          </p>
        ) : (
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr>
                  <th>Enquiry ID</th>
                  <th>Student</th>
                  <th>Status</th>
                  <th>Last Updated</th>
                </tr>
              </thead>
              <tbody>
                {stale.map((en) => (
                  <tr key={en._id}>
                    <td className="fw-medium small">{en.enquiryId}</td>
                    <td>
                      <div className="fw-medium small">{en.studentName}</div>
                      <div className="small text-muted">{en.mobile}</div>
                    </td>
                    <td><span className="status-badge status-followup">{en.status}</span></td>
                    <td className="small text-nowrap">{new Date(en.updatedAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ACTIVITY LOG */}
      <div className="card custom-card p-4">
        <h5 className="fw-bold mb-3">Recent Activity</h5>
        {activity.length === 0 ? (
          <p className="text-muted small text-center py-3">No activity logged yet.</p>
        ) : (
          <div className="comm-history-list" style={{ maxHeight: "420px" }}>
            {activity.map((a, idx) => (
              <div className="comm-entry" key={idx}>
                <div className={`comm-icon comm-${a.mode?.toLowerCase()}`}>
                  {COMM_ICON[a.mode] || "•"}
                </div>
                <div className="comm-body">
                  <div className="d-flex justify-content-between">
                    <span className="fw-medium small">
                      {a.studentName} <span className="text-muted">({a.enquiryId})</span>
                    </span>
                    <span className="text-muted small">
                      {a.createdAt ? new Date(a.createdAt).toLocaleString() : ""}
                    </span>
                  </div>
                  {a.message && <p className="small mb-1">{a.message}</p>}
                  {a.officerName && <p className="text-muted small mb-0">by {a.officerName}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdmissionAnalytics;
