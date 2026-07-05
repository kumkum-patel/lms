import React, { useEffect, useState, useCallback } from "react";
import { FaUserGraduate, FaChalkboardTeacher, FaSyncAlt } from "react-icons/fa";
import { HiOutlineBookOpen } from "react-icons/hi";
import { BsClipboardCheck } from "react-icons/bs";
import "../admin/style/dashboard.css";

const API = "http://localhost:5000/api";

// ── Token from localStorage ───────────────────────────────────
const authHeader = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
});

// ── Relative time ─────────────────────────────────────────────
const timeAgo = (dateStr) => {
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (diff < 60)    return `${diff}s ago`;
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return dateStr; // fallback to server-formatted string
};

// ── Icon per activity type ────────────────────────────────────
const activityIcon = (message) => {
  if (message.startsWith("🎓")) return { bg: "#3b82f6", icon: "🎓" };
  if (message.startsWith("📝")) return { bg: "#f97316", icon: "📝" };
  if (message.startsWith("✅")) return { bg: "#22c55e", icon: "✅" };
  if (message.startsWith("📋")) return { bg: "#9333ea", icon: "📋" };
  if (message.startsWith("📄")) return { bg: "#eab308", icon: "📄" };
  if (message.startsWith("📁")) return { bg: "#14b8a6", icon: "📁" };
  if (message.startsWith("📢")) return { bg: "#ec4899", icon: "📢" };
  if (message.startsWith("📬")) return { bg: "#6366f1", icon: "📬" };
  return { bg: "#6366f1", icon: "●" };
};

// ── Stat card ─────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, colorClass, loading }) {
  return (
    <div className="col-md-3">
      <div className="stat-card">
        <div>
          <p>{label}</p>
          {loading
            ? <div style={skeletonStyle} />
            : <h3>{value}</h3>}
        </div>
        <div className={`stat-icon ${colorClass}`}>
          <Icon />
        </div>
      </div>
    </div>
  );
}

const skeletonStyle = {
  width: 60,
  height: 32,
  background: "#e5e7eb",
  borderRadius: 6,
  animation: "shimmer 1.4s ease-in-out infinite",
  marginTop: 4,
};

// ════════════════════════════════════════════════════════════════
function Dashboard() {
  const [stats, setStats] = useState({
    students: 0,
    faculty: 0,
    courses: 0,
    assignments: 0,
  });
  const [activities,   setActivities]   = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [lastRefresh,  setLastRefresh]  = useState(null);
  const [refreshing,   setRefreshing]   = useState(false);

  const fetchDashboard = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res  = await fetch(`${API}/admin/dashboard`, { headers: authHeader() });
      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
        setActivities(data.activities);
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

  return (
    <div className="dashboard-container">

      {/* HEADER */}
      <div className="mb-4 d-flex justify-content-between align-items-start flex-wrap gap-2">
        <div>
          <h2 className="fw-bold">Admin Dashboard</h2>
          <p className="text-muted mb-0">Live overview of your LMS system</p>
        </div>
        <div className="d-flex align-items-center gap-2">
          {lastRefresh && (
            <span style={{ fontSize: 12, color: "#9ca3af" }}>
              Updated {timeAgo(lastRefresh)}
            </span>
          )}
          <button
            onClick={() => fetchDashboard(true)}
            disabled={refreshing}
            style={refreshBtnStyle}
          >
            <FaSyncAlt
              size={12}
              style={{
                marginRight: 6,
                animation: refreshing ? "spin 0.8s linear infinite" : "none",
              }}
            />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {/* STAT CARDS */}
      <div className="row mb-4">
        <StatCard label="Total Students"      value={stats.students}    icon={FaUserGraduate}      colorClass="blue"   loading={loading} />
        <StatCard label="Total Faculty"       value={stats.faculty}     icon={FaChalkboardTeacher} colorClass="purple" loading={loading} />
        <StatCard label="Total Courses"       value={stats.courses}     icon={HiOutlineBookOpen}   colorClass="orange" loading={loading} />
        <StatCard label="Total Assignments"   value={stats.assignments} icon={BsClipboardCheck}    colorClass="green"  loading={loading} />
      </div>

      {/* LIVE ACTIVITY */}
      <div className="card custom-card mt-4 p-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold mb-0">
            🔥 Live Activity
          </h5>
          <div className="d-flex align-items-center gap-2">
            <span style={liveBadgeStyle}>
              <span style={liveDotStyle} />
              Live
            </span>
            <span className="badge bg-primary">Real-time</span>
          </div>
        </div>

        {loading ? (
          // Skeleton loader
          <div className="activity-list">
            {Array(5).fill(null).map((_, i) => (
              <div className="activity-card" key={i} style={{ opacity: 0.5 }}>
                <div className="activity-icon" style={{ background: "#e5e7eb" }} />
                <div className="activity-content">
                  <div style={{ ...skeletonStyle, width: "70%", height: 14 }} />
                  <div style={{ ...skeletonStyle, width: "30%", height: 10, marginTop: 6 }} />
                </div>
              </div>
            ))}
          </div>
        ) : activities.length > 0 ? (
          <div className="activity-list">
            {activities.map((a, i) => {
              const { bg, icon } = activityIcon(a.message);
              return (
                <div className="activity-card" key={i}
                  style={{ borderLeftColor: bg }}>
                  <div className="activity-icon" style={{ background: bg, fontSize: 16 }}>
                    {icon}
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

      <style>{`
        @keyframes spin    { to { transform: rotate(360deg); } }
        @keyframes shimmer { 0%,100%{opacity:.6} 50%{opacity:1} }
        @keyframes pulse   { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.4;transform:scale(1.5)} }
      `}</style>
    </div>
  );
}

// ── Inline styles ─────────────────────────────────────────────
const refreshBtnStyle = {
  display: "flex",
  alignItems: "center",
  padding: "7px 14px",
  borderRadius: 8,
  border: "1px solid #e5e7eb",
  background: "#fff",
  cursor: "pointer",
  fontSize: 13,
  fontWeight: 500,
  color: "#374151",
  boxShadow: "0 1px 3px rgba(0,0,0,.06)",
};

const liveBadgeStyle = {
  display: "flex",
  alignItems: "center",
  gap: 5,
  fontSize: 12,
  fontWeight: 600,
  color: "#22c55e",
};

const liveDotStyle = {
  width: 8,
  height: 8,
  borderRadius: "50%",
  background: "#22c55e",
  display: "inline-block",
  animation: "pulse 1.4s ease-in-out infinite",
};

export default Dashboard;