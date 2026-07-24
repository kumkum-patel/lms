import React, { useEffect, useState, useCallback } from "react";
import { HiOutlineBookOpen } from "react-icons/hi";
import { BsClipboardCheck } from "react-icons/bs";
import { FaChartLine, FaSyncAlt } from "react-icons/fa";
import { MdBarChart } from "react-icons/md";
import ExaminationUpdatesWidget from "../examDocuments/ExaminationUpdatesWidget";

const API = "http://localhost:5000/api";

// Token stored as its own key at login
const authHeader = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
});

const timeAgo = (dateStr) => {
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (diff < 60)    return `${diff}s ago`;
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return dateStr;
};

// Color + icon per activity type
const activityMeta = (message) => {
  if (message.startsWith("📝")) return { bg: "#f97316", border: "#f97316" };
  if (message.startsWith("✅")) return { bg: "#22c55e", border: "#22c55e" };
  if (message.startsWith("❌")) return { bg: "#ef4444", border: "#ef4444" };
  if (message.startsWith("📄")) return { bg: "#eab308", border: "#eab308" };
  if (message.startsWith("📊")) return { bg: "#9333ea", border: "#9333ea" };
  if (message.startsWith("📁")) return { bg: "#14b8a6", border: "#14b8a6" };
  if (message.startsWith("📋")) return { bg: "#3b82f6", border: "#3b82f6" };
  return { bg: "#6366f1", border: "#6366f1" };
};

const skeletonStyle = {
  background: "#e5e7eb",
  borderRadius: 6,
  animation: "shimmer 1.4s ease-in-out infinite",
};

function StatCard({ label, value, icon: Icon, colorClass, loading, suffix = "" }) {
  return (
    <div className="col-md-3">
      <div className="stat-card">
        <div>
          <p>{label}</p>
          {loading
            ? <div style={{ ...skeletonStyle, width: 60, height: 32, marginTop: 4 }} />
            : <h3>{value}{suffix}</h3>}
        </div>
        <div className={`stat-icon ${colorClass}`}>
          <Icon />
        </div>
      </div>
    </div>
  );
}

function Dashboard() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const [stats, setStats] = useState({
    courses: 0,
    assignments: 0,
    attendance: 0,
    exams: 0,
  });
  const [activities,  setActivities]  = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [lastRefresh, setLastRefresh] = useState(null);
  const [refreshing,  setRefreshing]  = useState(false);

  // Uses protect middleware — token identifies the student automatically
  // No need to pass ?id= in the URL anymore
  const fetchDashboard = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res  = await fetch(`${API}/students/dashboard`, { headers: authHeader() });
      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
        setActivities(data.activities || []);
      }
    } catch (err) {
      console.error("Dashboard Error:", err);
    }
    setLoading(false);
    setLastRefresh(new Date());
    if (isManual) setRefreshing(false);
  }, []);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 10000);
    return () => clearInterval(interval);
  }, [fetchDashboard]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";

  return (
    <div className="dashboard-container">

      {/* HEADER */}
      <div className="mb-4 d-flex justify-content-between align-items-start flex-wrap gap-2">
        <div>
          <h2 className="fw-bold">Student Dashboard</h2>
          <p className="text-muted mb-0">
            {greeting}, {user?.name?.split(" ")[0] || "Student"} 👋 — Live overview of your academic progress
          </p>
        </div>
        <div className="d-flex align-items-center gap-2">
          {lastRefresh && (
            <span style={{ fontSize: 12, color: "#9ca3af" }}>
              Updated {timeAgo(lastRefresh)}
            </span>
          )}
          <button onClick={() => fetchDashboard(true)} disabled={refreshing} style={refreshBtnStyle}>
            <FaSyncAlt
              size={12}
              style={{ marginRight: 6, animation: refreshing ? "spin 0.8s linear infinite" : "none" }}
            />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {/* STAT CARDS */}
      <div className="row mb-4">
        <StatCard label="Enrolled Courses"    value={stats.courses}     icon={HiOutlineBookOpen} colorClass="blue"   loading={loading} />
        <StatCard label="Pending Assignments" value={stats.assignments} icon={BsClipboardCheck}  colorClass="purple" loading={loading} />
        <StatCard label="Attendance"          value={stats.attendance}  icon={FaChartLine}       colorClass="green"  loading={loading} suffix="%" />
        <StatCard label="Upcoming Exams"      value={stats.exams}       icon={MdBarChart}        colorClass="orange" loading={loading} />
      </div>

      {/* LIVE ACTIVITY */}
      <div className="card custom-card mt-3 p-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold mb-0">🔥 Live Activity</h5>
          <div className="d-flex align-items-center gap-2">
            <span style={liveBadgeStyle}>
              <span style={liveDotStyle} />
              Live
            </span>
            <span className="badge bg-primary">Real-time</span>
          </div>
        </div>

        {loading ? (
          <div className="activity-list">
            {Array(4).fill(null).map((_, i) => (
              <div className="activity-card" key={i} style={{ opacity: 0.5 }}>
                <div className="activity-icon" style={{ background: "#e5e7eb" }} />
                <div className="activity-content">
                  <div style={{ ...skeletonStyle, width: "70%", height: 14 }} />
                  <div style={{ ...skeletonStyle, width: "35%", height: 10, marginTop: 6 }} />
                </div>
              </div>
            ))}
          </div>
        ) : activities.length > 0 ? (
          <div className="activity-list">
            {activities.map((a, i) => {
              const { bg, border } = activityMeta(a.message);
              return (
                <div className="activity-card" key={i} style={{ borderLeftColor: border }}>
                  <div className="activity-icon" style={{ background: bg, fontSize: 16 }}>
                    {a.message.charAt(0)}
                  </div>
                  <div className="activity-content">
                    <p className="activity-text">{a.message}</p>
                    <span className="activity-time">{a.time}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center text-muted py-4">🚫 No activity yet</div>
        )}
      </div>

      {/* EXAMINATION UPDATES WIDGET */}
      <div className="mt-3">
        <ExaminationUpdatesWidget role="student" />
      </div>

      <style>{`
        @keyframes spin    { to { transform: rotate(360deg); } }
        @keyframes shimmer { 0%,100%{opacity:.6} 50%{opacity:1} }
        @keyframes pulse   { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.4;transform:scale(1.5)} }
      `}</style>
    </div>
  );
}

const refreshBtnStyle = {
  display: "flex", alignItems: "center",
  padding: "7px 14px", borderRadius: 8,
  border: "1px solid #e5e7eb", background: "#fff",
  cursor: "pointer", fontSize: 13, fontWeight: 500,
  color: "#374151", boxShadow: "0 1px 3px rgba(0,0,0,.06)",
};

const liveBadgeStyle = {
  display: "flex", alignItems: "center", gap: 5,
  fontSize: 12, fontWeight: 600, color: "#22c55e",
};

const liveDotStyle = {
  width: 8, height: 8, borderRadius: "50%",
  background: "#22c55e", display: "inline-block",
  animation: "pulse 1.4s ease-in-out infinite",
};

export default Dashboard;