import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  FaChevronDown,
  FaChevronUp,
  FaExclamationTriangle,
  FaFilePdf,
  FaDownload,
  FaEnvelope,
  FaEnvelopeOpen,
} from "react-icons/fa";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import "../admin/style/dashboard.css";

const API = "http://localhost:5000/api";
const SERVER_ORIGIN = "http://localhost:5000";

const EXAM_TYPE_LABELS = {
  UNIT_TEST_1: "Unit Test 1",
  UNIT_TEST_2: "Unit Test 2",
  PRELIM: "Preliminary Examination",
  SEMESTER: "Semester Examination",
};
const EXAM_TYPE_ORDER = ["UNIT_TEST_1", "UNIT_TEST_2", "PRELIM", "SEMESTER"];

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const buildPerformanceTrend = (marks) => {
  if (!marks) return [];
  return EXAM_TYPE_ORDER.map((type) => {
    const records = marks[type] || [];
    if (records.length === 0) return null;
    const avg =
      records.reduce((sum, r) => sum + (r.marksObtained / r.totalMarks) * 100, 0) / records.length;
    return { exam: EXAM_TYPE_LABELS[type], percentage: Math.round(avg * 10) / 10 };
  }).filter(Boolean);
};

const getLatestResult = (marks) => {
  if (!marks) return null;
  for (let i = EXAM_TYPE_ORDER.length - 1; i >= 0; i--) {
    const type = EXAM_TYPE_ORDER[i];
    const records = marks[type] || [];
    if (records.length > 0) {
      const totalObtained = records.reduce((sum, r) => sum + r.marksObtained, 0);
      const totalMax = records.reduce((sum, r) => sum + r.totalMarks, 0);
      return {
        examType: EXAM_TYPE_LABELS[type],
        percentage: totalMax > 0 ? Math.round((totalObtained / totalMax) * 1000) / 10 : 0,
      };
    }
  }
  return null;
};

function ChildCard({ child }) {
  const [expanded, setExpanded] = useState(false);
  const [attendance, setAttendance] = useState(null);
  const [marks, setMarks] = useState(null);
  const [reportCards, setReportCards] = useState([]);
  const [ptms, setPtms] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const toggleExpanded = async () => {
    const next = !expanded;
    setExpanded(next);
    if (next && !attendance && !marks) {
      setLoadingDetails(true);
      try {
        const [attRes, marksRes, reportCardsRes, ptmsRes, messagesRes] = await Promise.all([
          axios.get(`${API}/attendance/analytics/${child._id}`, authHeader()),
          axios.get(`${API}/marks/student/${child._id}`, authHeader()),
          axios.get(`${API}/report-cards/student/${child._id}`, authHeader()),
          axios.get(`${API}/ptm/student/${child._id}`, authHeader()),
          axios.get(`${API}/teacher-messages/student/${child._id}`, authHeader()),
        ]);
        setAttendance(attRes.data);
        setMarks(marksRes.data.marks);
        setReportCards(reportCardsRes.data.reportCards || []);
        setPtms(ptmsRes.data.ptms || []);
        setMessages(messagesRes.data.messages || []);
      } catch (err) {
        console.error("Failed to load child details:", err);
      } finally {
        setLoadingDetails(false);
      }
    }
  };

  const handleMarkRead = async (messageId) => {
    try {
      await axios.patch(`${API}/teacher-messages/${messageId}/read`, {}, authHeader());
      setMessages((prev) =>
        prev.map((m) => (m._id === messageId ? { ...m, readByParent: true } : m))
      );
    } catch (err) {
      console.error("Failed to mark message as read:", err);
    }
  };

  const latestResult = getLatestResult(marks);
  const performanceTrend = buildPerformanceTrend(marks);
  const unreadCount = messages.filter((m) => !m.readByParent).length;

  return (
    <div className="card custom-card p-4 mb-3">
      <div
        className="d-flex justify-content-between align-items-center"
        style={{ cursor: "pointer" }}
        onClick={toggleExpanded}
      >
        <div>
          <h5 className="fw-bold mb-1">
            {child.userId?.name || "Student"}
            {unreadCount > 0 && (
              <span className="badge bg-danger ms-2" style={{ fontSize: "11px" }}>
                {unreadCount} new message{unreadCount > 1 ? "s" : ""}
              </span>
            )}
          </h5>
          <p className="text-muted small mb-0">{child.userId?.email}</p>
          {child.studentId && <p className="text-muted small mb-0">{child.studentId}</p>}
        </div>
        <button className="btn btn-sm btn-light">
          {expanded ? <FaChevronUp /> : <FaChevronDown />}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-top">
          {loadingDetails ? (
            <p className="text-muted small text-center py-3">Loading...</p>
          ) : (
            <>
              <div className="row g-3 mb-4">
                <div className="col-md-4">
                  <div className="stat-card">
                    <div>
                      <p>Attendance</p>
                      <h3>{attendance?.overall?.percentage ?? 0}%</h3>
                    </div>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="stat-card">
                    <div>
                      <p>Latest Result {latestResult ? `(${latestResult.examType})` : ""}</p>
                      <h3>{latestResult ? `${latestResult.percentage}%` : "-"}</h3>
                    </div>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="stat-card">
                    <div>
                      <p>Upcoming PTM</p>
                      <h3 style={{ fontSize: "16px" }}>
                        {ptms.length > 0 ? new Date(ptms[0].meetingDate).toLocaleDateString() : "None scheduled"}
                      </h3>
                    </div>
                  </div>
                </div>
              </div>

              {ptms.length > 0 && (
                <div className="mb-4">
                  <h6 className="fw-bold mb-2">Upcoming Parent-Teacher Meeting</h6>
                  {ptms.map((p) => (
                    <div key={p._id} className="alert alert-info small mb-2">
                      <strong>{p.title}</strong> — {new Date(p.meetingDate).toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })} at {p.meetingTime}
                      <br />
                      <span className="text-muted">{p.location}</span>
                      <p className="mb-0 mt-1"><strong>Agenda:</strong> {p.agenda}</p>
                    </div>
                  ))}
                </div>
              )}

              {performanceTrend.length > 1 && (
                <div className="mb-4">
                  <h6 className="fw-bold mb-2">Academic Performance Trend</h6>
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={performanceTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="exam" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="percentage" stroke="#3b82f6" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              {attendance && (
                <div className="mb-4">
                  <h6 className="fw-bold mb-2">Attendance</h6>
                  {attendance.hasWarning && (
                    <div className="alert alert-warning small d-flex align-items-start gap-2">
                      <FaExclamationTriangle className="mt-1" />
                      <span>
                        Attendance is below 75% in {attendance.warnings.length} subject
                        {attendance.warnings.length > 1 ? "s" : ""}.
                      </span>
                    </div>
                  )}
                  <div className="table-responsive">
                    <table className="table table-sm align-middle mb-0">
                      <thead>
                        <tr>
                          <th>Subject</th>
                          <th>Present</th>
                          <th>Total</th>
                          <th>%</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attendance.subjectWise?.map((s) => (
                          <tr key={s.subject}>
                            <td className="small">{s.subject}</td>
                            <td className="small">{s.present}</td>
                            <td className="small">{s.total}</td>
                            <td className="small">
                              <span className={s.percentage < 75 ? "text-danger fw-medium" : ""}>
                                {s.percentage}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {marks && (
                <div>
                  <h6 className="fw-bold mb-2">Exam Marks</h6>
                  {Object.entries(marks).every(([, records]) => records.length === 0) ? (
                    <p className="text-muted small">No marks uploaded yet.</p>
                  ) : (
                    Object.entries(marks).map(([examType, records]) =>
                      records.length === 0 ? null : (
                        <div key={examType} className="mb-3">
                          <p className="small fw-medium text-muted mb-1">{EXAM_TYPE_LABELS[examType]}</p>
                          <div className="table-responsive">
                            <table className="table table-sm align-middle mb-0">
                              <thead>
                                <tr>
                                  <th>Subject</th>
                                  <th>Marks</th>
                                  <th>%</th>
                                </tr>
                              </thead>
                              <tbody>
                                {records.map((r) => (
                                  <tr key={r._id}>
                                    <td className="small">{r.subjectName}</td>
                                    <td className="small">{r.marksObtained} / {r.totalMarks}</td>
                                    <td className="small">
                                      {((r.marksObtained / r.totalMarks) * 100).toFixed(1)}%
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )
                    )
                  )}
                </div>
              )}

              <div className="mt-4">
                <h6 className="fw-bold mb-2">Report Cards</h6>
                {reportCards.length === 0 ? (
                  <p className="text-muted small">No report cards generated yet.</p>
                ) : (
                  reportCards.map((rc) => (
                    <div
                      key={rc._id}
                      className="d-flex justify-content-between align-items-center border rounded p-2 mb-2"
                    >
                      <div>
                        <span className="small fw-medium d-flex align-items-center gap-2">
                          <FaFilePdf className="text-danger" />
                          {rc.classRef?.name || "Semester Report"}
                        </span>
                        <span className="text-muted small">
                          {rc.overallPercentage}% — SGPA {rc.sgpa}
                        </span>
                      </div>
                      {rc.pdfPath && (
                        <a
                          href={`${SERVER_ORIGIN}${rc.pdfPath}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-sm btn-outline-primary"
                        >
                          <FaDownload className="me-1" /> Download
                        </a>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="mt-4">
                <h6 className="fw-bold mb-2">Teacher Messages</h6>
                {messages.length === 0 ? (
                  <p className="text-muted small">No messages yet.</p>
                ) : (
                  messages.map((m) => (
                    <div
                      key={m._id}
                      className={`border rounded p-3 mb-2 ${!m.readByParent ? "border-primary" : ""}`}
                      style={{ cursor: !m.readByParent ? "pointer" : "default", background: !m.readByParent ? "#eff6ff" : "white" }}
                      onClick={() => !m.readByParent && handleMarkRead(m._id)}
                    >
                      <div className="d-flex justify-content-between align-items-start">
                        <span className="fw-medium small d-flex align-items-center gap-2">
                          {m.readByParent ? <FaEnvelopeOpen className="text-muted" /> : <FaEnvelope className="text-primary" />}
                          {m.subject}
                        </span>
                        <span className="text-muted small">{new Date(m.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="small mb-1 mt-2">{m.message}</p>
                      <p className="text-muted small mb-0">— {m.senderName || "Class Teacher"}</p>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function ParentHome() {
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchMe = async () => {
      try {
        const res = await axios.get(`${API}/auth/me`, authHeader());
        if (res.data?.profile?.children) {
          setChildren(res.data.profile.children);
        }
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load your account");
      } finally {
        setLoading(false);
      }
    };
    fetchMe();
  }, []);

  return (
    <div className="dashboard-container">
      <div className="mb-4">
        <h2 className="fw-bold">Your Children</h2>
        <p className="text-muted">Attendance, results, report cards, PTMs, and teacher messages — all in one place</p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <div className="text-center text-muted py-5">Loading...</div>
      ) : children.length === 0 ? (
        <div className="card custom-card p-4 text-center text-muted">
          No linked student accounts found yet.
        </div>
      ) : (
        children.map((child) => <ChildCard key={child._id} child={child} />)
      )}
    </div>
  );
}

export default ParentHome;
