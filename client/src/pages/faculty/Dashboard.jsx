import React, { useEffect, useState, useCallback } from "react";
import {
  FaChalkboardTeacher,
  FaFileAlt,
  FaChartLine,
  FaUsers,
  FaBook,
  FaClipboardList,
  FaCalendarAlt,
  FaSyncAlt,
  FaClock,
} from "react-icons/fa";
import { HiOutlineBookOpen } from "react-icons/hi";
import { BsClipboardCheck } from "react-icons/bs";

const API_BASE = "http://localhost:5000/api";

// ── Token is stored as its own key, NOT inside "user" ─────────
// localStorage.setItem("token", data.token)
// localStorage.setItem("user",  JSON.stringify(data.user))
// localStorage.setItem("facultyId", data.profile._id)
const getToken    = () => localStorage.getItem("token") || "";
const getFacultyId = () => localStorage.getItem("facultyId") || "";

const authHeader = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}`,
});

const timeAgo = (date) => {
  const diff = Math.floor((Date.now() - new Date(date)) / 1000);
  if (diff < 60)    return `${diff}s ago`;
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(date).toLocaleDateString();
};

// ── UI Components ─────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, color, suffix = "" }) {
  return (
    <div style={styles.statCard}>
      <div>
        <p style={styles.statLabel}>{label}</p>
        <h2 style={styles.statValue}>
          {value == null ? <span style={styles.skeletonVal} /> : `${value}${suffix}`}
        </h2>
      </div>
      <div style={{ ...styles.statIcon, background: color }}>
        <Icon size={22} color="#fff" />
      </div>
    </div>
  );
}

function SectionCard({ title, icon: Icon, children, action }) {
  return (
    <div style={styles.card}>
      <div style={styles.cardHeader}>
        <div style={styles.cardTitle}>
          {Icon && <Icon size={15} style={{ marginRight: 8, opacity: 0.6 }} />}
          <span>{title}</span>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function Badge({ label, color }) {
  return (
    <span style={{ ...styles.badge, background: color + "22", color }}>
      {label}
    </span>
  );
}

function SkeletonRows({ count = 3, height = 14 }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {Array(count).fill(null).map((_, i) => (
        <div key={i} style={{ ...styles.skeletonLine, height, width: i % 2 === 0 ? "80%" : "60%" }} />
      ))}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
export default function FacultyLiveDashboard() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const [stats,       setStats]       = useState({});
  const [activities,  setActivities]  = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [subjects,    setSubjects]    = useState([]);
  const [ptms,        setPtms]        = useState([]);

  const [loadingStats,    setLoadingStats]    = useState(true);
  const [loadingSubjects, setLoadingSubjects] = useState(true);
  const [loadingPtms,     setLoadingPtms]     = useState(true);
  const [loadingAsgn,     setLoadingAsgn]     = useState(true);

  const [lastRefresh, setLastRefresh] = useState(null);
  const [refreshing,  setRefreshing]  = useState(false);

  // ── 1. Stats + Activities ─────────────────────────────────────
  // GET /api/faculty/dashboard   (protect + authorizeRoles("faculty"))
  const fetchStats = useCallback(async () => {
    try {
      const res  = await fetch(`${API_BASE}/faculty/dashboard`, { headers: authHeader() });
      const data = await res.json();
      if (data.success) {
        setStats(data.stats || {});
        setActivities(data.activities || []);
      }
    } catch (_) {}
    setLoadingStats(false);
  }, []);

  // ── 2. My Subjects ────────────────────────────────────────────
  // facultyId is stored directly in localStorage as "facultyId"
  // GET /api/subject-assign/faculty/:facultyId
  const fetchSubjects = useCallback(async () => {
    const facultyId = getFacultyId();
    if (!facultyId) { setLoadingSubjects(false); return; }

    try {
      const res  = await fetch(`${API_BASE}/subject-assign/faculty/${facultyId}`, { headers: authHeader() });
      const data = await res.json();
      if (data.success && Array.isArray(data.assignments)) {
        setSubjects(data.assignments.slice(0, 6));
      }
    } catch (_) {}
    setLoadingSubjects(false);
  }, []);

  // ── 3. PTMs ───────────────────────────────────────────────────
  // Step A: GET /api/classes/my-classes  → classes where this faculty is classTeacher
  //         (uses protect middleware → looks up Faculty by req.user.id automatically)
  // Step B: GET /api/ptm/class/:classId  for each class
  const fetchPtms = useCallback(async () => {
    try {
      const classRes  = await fetch(`${API_BASE}/classes/my-classes`, { headers: authHeader() });
      const classData = await classRes.json();
      const classes   = classData?.classes || [];

      if (!classes.length) { setLoadingPtms(false); return; }

      const allPtms = [];
      for (const cls of classes) {
        try {
          const ptmRes  = await fetch(`${API_BASE}/ptm/class/${cls._id}`, { headers: authHeader() });
          const ptmData = await ptmRes.json();
          if (ptmData.success && Array.isArray(ptmData.ptms)) {
            allPtms.push(...ptmData.ptms);
          }
        } catch (_) {}
      }

      allPtms.sort((a, b) => new Date(b.meetingDate) - new Date(a.meetingDate));
      setPtms(allPtms.slice(0, 5));
    } catch (_) {}
    setLoadingPtms(false);
  }, []);

  // ── 4. Assignments ────────────────────────────────────────────
  // GET /api/assignments
  const fetchAssignments = useCallback(async () => {
    try {
      const res  = await fetch(`${API_BASE}/assignments`, { headers: authHeader() });
      const data = await res.json();
      const list = Array.isArray(data) ? data : data?.assignments || [];
      setAssignments(list.slice(0, 5));
    } catch (_) {}
    setLoadingAsgn(false);
  }, []);

  // ── Master refresh ────────────────────────────────────────────
  const fetchAll = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    await Promise.all([fetchStats(), fetchSubjects(), fetchPtms(), fetchAssignments()]);
    setLastRefresh(new Date());
    if (isManual) setRefreshing(false);
  }, [fetchStats, fetchSubjects, fetchPtms, fetchAssignments]);

  useEffect(() => {
    fetchAll();
    const id = setInterval(fetchAll, 10000);
    return () => clearInterval(id);
  }, [fetchAll]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";

  return (
    <div style={styles.page}>

      {/* HEADER */}
      <div style={styles.topRow}>
        <div>
          <h2 style={styles.heading}>{greeting}, {user?.name?.split(" ")[0] || "Faculty"} 👋</h2>
          <p style={styles.subheading}>Live overview of your teaching activities</p>
        </div>
        <div style={styles.refreshRow}>
          {lastRefresh && <span style={styles.refreshTime}>Updated {timeAgo(lastRefresh)}</span>}
          <button style={styles.refreshBtn} onClick={() => fetchAll(true)} disabled={refreshing}>
            <FaSyncAlt size={12} style={{ marginRight: 6, animation: refreshing ? "spin 0.8s linear infinite" : "none" }} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {/* STAT CARDS */}
      <div style={styles.statsGrid}>
        <StatCard label="My Courses"     value={loadingStats ? null : stats.courses     ?? 0} icon={HiOutlineBookOpen} color="linear-gradient(135deg,#3b82f6,#06b6d4)" />
        <StatCard label="Total Students" value={loadingStats ? null : stats.students    ?? 0} icon={FaUsers}           color="linear-gradient(135deg,#9333ea,#ec4899)" />
        <StatCard label="Assignments"    value={loadingStats ? null : stats.assignments ?? 0} icon={BsClipboardCheck}  color="linear-gradient(135deg,#f97316,#ef4444)" />
        <StatCard label="Avg Attendance" value={loadingStats ? null : stats.attendance  ?? 0} suffix="%" icon={FaChartLine} color="linear-gradient(135deg,#22c55e,#14b8a6)" />
        <StatCard label="Exams"          value={loadingStats ? null : stats.exams       ?? 0} icon={FaFileAlt}         color="linear-gradient(135deg,#eab308,#f97316)" />
      </div>

      {/* MAIN GRID */}
      <div style={styles.mainGrid}>

        {/* LEFT */}
        <div style={styles.leftCol}>

          <SectionCard title="Live Activity" icon={FaClock}
            action={<span style={styles.liveDot}><span style={styles.livePulse} />Live</span>}
          >
            {loadingStats ? <SkeletonRows count={4} /> :
             activities.length === 0 ? <p style={styles.emptyMsg}>No recent activity.</p> : (
              <div style={styles.activityList}>
                {activities.map((a, i) => (
                  <div key={i} style={styles.activityRow}>
                    <div style={styles.activityDot} />
                    <div>
                      <p style={styles.activityMsg}>{a.message}</p>
                      <p style={styles.activityTime}>{timeAgo(a.time || a.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Recent Assignments" icon={FaClipboardList}>
            {loadingAsgn ? <SkeletonRows count={3} height={36} /> :
             assignments.length === 0 ? <p style={styles.emptyMsg}>No assignments posted yet.</p> : (
              <table style={styles.table}>
                <thead>
                  <tr>{["Title", "Subject", "Due Date", "Status"].map(h => <th key={h} style={styles.th}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {assignments.map((a, i) => {
                    const due = a.dueDate ? new Date(a.dueDate) : null;
                    return (
                      <tr key={i} style={i % 2 === 0 ? styles.trEven : {}}>
                        <td style={styles.td}>{a.title || "—"}</td>
                        <td style={styles.td}>{a.subject || a.subjectName || "—"}</td>
                        <td style={styles.td}>{due ? due.toLocaleDateString() : "—"}</td>
                        <td style={styles.td}>
                          {due && due < new Date()
                            ? <Badge label="Overdue" color="#ef4444" />
                            : <Badge label="Active"  color="#22c55e" />}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </SectionCard>
        </div>

        {/* RIGHT */}
        <div style={styles.rightCol}>

          <SectionCard title="My Subjects" icon={FaBook}>
            {loadingSubjects ? <SkeletonRows count={4} height={44} /> :
             subjects.length === 0 ? <p style={styles.emptyMsg}>No subjects assigned yet.</p> : (
              <div style={styles.subjectList}>
                {subjects.map((s, i) => (
                  <div key={i} style={styles.subjectRow}>
                    <div style={styles.subjectIconBox}><FaBook size={13} color="#3b82f6" /></div>
                    <div>
                      <p style={styles.subjectName}>{s.subjectName || s.subjectId?.name || "—"}</p>
                      <p style={styles.subjectMeta}>{[s.course, s.year, s.semester].filter(Boolean).join(" · ")}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Upcoming PTMs" icon={FaCalendarAlt}>
            {loadingPtms ? <SkeletonRows count={3} height={52} /> :
             ptms.length === 0 ? <p style={styles.emptyMsg}>No PTMs scheduled.</p> : (
              <div>
                {ptms.map((p, i) => {
                  const status = (p.status || "SCHEDULED").toUpperCase();
                  const color  = status === "COMPLETED" ? "#22c55e" : status === "CANCELLED" ? "#ef4444" : "#3b82f6";
                  return (
                    <div key={i} style={styles.ptmRow}>
                      <div style={{ ...styles.ptmDot, background: color }} />
                      <div style={{ flex: 1 }}>
                        <p style={styles.ptmTitle}>{p.title || "Parent-Teacher Meeting"}</p>
                        <p style={styles.ptmMeta}>
                          {p.meetingDate
                            ? new Date(p.meetingDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                            : "Date TBD"}
                          {p.meetingTime ? ` · ${p.meetingTime}` : ""}
                          {p.location    ? ` · ${p.location}`    : ""}
                        </p>
                      </div>
                      <Badge label={status.charAt(0) + status.slice(1).toLowerCase()} color={color} />
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Quick Actions" icon={FaChalkboardTeacher}>
            <div style={styles.quickGrid}>
              {[
                { label: "Mark Attendance",  href: "/faculty/attendance",        color: "#3b82f6" },
                { label: "New Assignment",   href: "/faculty/create-assignment", color: "#9333ea" },
                { label: "Upload Marks",     href: "/faculty/marks",             color: "#f97316" },
                { label: "Create Exam",      href: "/faculty/create-exam",       color: "#22c55e" },
                { label: "Upload Material",  href: "/faculty/upload",            color: "#eab308" },
                { label: "Schedule PTM",     href: "/faculty/ptm",               color: "#ec4899" },
              ].map(q => (
                <a key={q.label} href={q.href}
                  style={{ ...styles.quickBtn, borderColor: q.color, color: q.color }}>
                  {q.label}
                </a>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>

      <style>{`
        @keyframes spin    { to { transform: rotate(360deg); } }
        @keyframes pulse   { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(1.6)} }
        @keyframes shimmer { 0%,100%{opacity:.6} 50%{opacity:1} }
      `}</style>
    </div>
  );
}

const styles = {
  page:        { padding: 24, fontFamily: "'Inter',sans-serif", background: "#f5f7fb", minHeight: "100%" },
  topRow:      { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24, flexWrap: "wrap", gap: 12 },
  heading:     { margin: 0, fontSize: 22, fontWeight: 700, color: "#111827" },
  subheading:  { margin: "4px 0 0", color: "#6b7280", fontSize: 14 },
  refreshRow:  { display: "flex", alignItems: "center", gap: 10 },
  refreshTime: { fontSize: 12, color: "#9ca3af" },
  refreshBtn:  { display: "flex", alignItems: "center", padding: "7px 14px", borderRadius: 8, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 500, color: "#374151", boxShadow: "0 1px 3px rgba(0,0,0,.06)" },

  statsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 16, marginBottom: 24 },
  statCard:  { background: "#fff", borderRadius: 14, padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", boxShadow: "0 2px 8px rgba(0,0,0,.07)" },
  statLabel: { margin: 0, fontSize: 12, color: "#6b7280", fontWeight: 500 },
  statValue: { margin: "4px 0 0", fontSize: 26, fontWeight: 700, color: "#111827" },
  statIcon:  { width: 46, height: 46, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },

  mainGrid: { display: "grid", gridTemplateColumns: "1fr 380px", gap: 20, alignItems: "start" },
  leftCol:  { display: "flex", flexDirection: "column", gap: 20 },
  rightCol: { display: "flex", flexDirection: "column", gap: 20 },

  card:       { background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 2px 8px rgba(0,0,0,.07)" },
  cardHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  cardTitle:  { display: "flex", alignItems: "center", fontWeight: 600, fontSize: 14, color: "#111827" },

  liveDot:   { display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 600, color: "#22c55e" },
  livePulse: { width: 8, height: 8, borderRadius: "50%", background: "#22c55e", display: "inline-block", animation: "pulse 1.4s ease-in-out infinite" },

  activityList: { display: "flex", flexDirection: "column", gap: 14 },
  activityRow:  { display: "flex", gap: 12, alignItems: "flex-start" },
  activityDot:  { width: 9, height: 9, background: "#3b82f6", borderRadius: "50%", marginTop: 5, flexShrink: 0 },
  activityMsg:  { margin: 0, fontSize: 13, color: "#374151", lineHeight: 1.4 },
  activityTime: { margin: "2px 0 0", fontSize: 11, color: "#9ca3af" },
  emptyMsg:     { fontSize: 13, color: "#9ca3af", textAlign: "center", padding: "16px 0", margin: 0 },

  table:  { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  th:     { textAlign: "left", padding: "8px 10px", color: "#6b7280", fontWeight: 600, borderBottom: "1px solid #f3f4f6", fontSize: 12 },
  td:     { padding: "10px 10px", color: "#374151", borderBottom: "1px solid #f9fafb" },
  trEven: { background: "#fafafa" },
  badge:  { fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 20 },

  subjectList:    { display: "flex", flexDirection: "column", gap: 10 },
  subjectRow:     { display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", background: "#f8fafc", borderRadius: 10 },
  subjectIconBox: { width: 34, height: 34, borderRadius: 8, background: "#eff6ff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  subjectName:    { margin: 0, fontSize: 13, fontWeight: 600, color: "#1e3a5f" },
  subjectMeta:    { margin: "2px 0 0", fontSize: 11, color: "#9ca3af" },

  ptmRow:   { display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid #f3f4f6" },
  ptmDot:   { width: 10, height: 10, borderRadius: "50%", flexShrink: 0 },
  ptmTitle: { margin: 0, fontSize: 13, fontWeight: 600, color: "#111827" },
  ptmMeta:  { margin: "2px 0 0", fontSize: 11, color: "#9ca3af" },

  quickGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
  quickBtn:  { display: "block", textAlign: "center", padding: "10px 8px", borderRadius: 10, border: "1.5px solid", fontSize: 12, fontWeight: 600, textDecoration: "none", background: "transparent" },

  skeletonVal:  { display: "inline-block", width: 40, height: 26, background: "#e5e7eb", borderRadius: 6, verticalAlign: "middle" },
  skeletonLine: { background: "#e5e7eb", borderRadius: 6, animation: "shimmer 1.4s ease-in-out infinite" },
};