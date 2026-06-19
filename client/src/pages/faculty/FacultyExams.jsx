import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API            = "http://localhost:5000/api/exam";
const SUBJECT_ASSIGN = "http://localhost:5000/api/subject-assign";

export default function FacultyExams() {
  const navigate = useNavigate();
  const [exams,            setExams]            = useState([]);
  const [assignedSubjects, setAssignedSubjects] = useState([]);
  const [loading,          setLoading]          = useState(true);
  const [activeTab,        setActiveTab]        = useState("exams");
  const [selectedExam,     setSelectedExam]     = useState(null);
  const [submissions,      setSubmissions]      = useState([]);
  const [subLoading,       setSubLoading]       = useState(false);
  const [feedback,         setFeedback]         = useState({});

  const facultyId = localStorage.getItem("facultyId") || "";
  const token     = localStorage.getItem("token")     || "";
  const headers   = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchAssignedSubjects();
  }, []);

  const fetchAssignedSubjects = async () => {
    if (!facultyId) { setLoading(false); return; }
    try {
      const res      = await axios.get(`${SUBJECT_ASSIGN}/faculty/${facultyId}`, { headers });
      const subjects = res.data.assignments || [];
      setAssignedSubjects(subjects);
      fetchExams(subjects);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const fetchExams = async (subjects) => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/all`, { headers });
      const all = res.data.exams || [];

      const assignedNames = subjects.map(
        (a) => (a.subjectId?.name || a.subjectName || "").toLowerCase()
      );

      const filtered = assignedNames.length > 0
        ? all.filter((e) => assignedNames.includes((e.subject || "").toLowerCase()))
        : all;

      setExams(filtered);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubmissions = async (exam) => {
    setSelectedExam(exam);
    setActiveTab("submissions");
    setSubLoading(true);
    try {
      const res = await axios.get(`${API}/${exam._id}/submissions`, { headers });
      setSubmissions(res.data.submissions || []);
    } catch (err) {
      console.error(err);
    } finally {
      setSubLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this exam and all submissions?")) return;
    try {
      await axios.delete(`${API}/${id}`, { headers });
      fetchAssignedSubjects();
    } catch (err) {
      alert("Delete failed");
    }
  };

  const saveFeedback = async (subId) => {
    try {
      await axios.put(`${API}/submission/${subId}/feedback`,
        { feedback: feedback[subId] || "" },
        { headers }
      );
      alert("Feedback saved ✅");
      fetchSubmissions(selectedExam);
    } catch (err) {
      alert("Error saving feedback");
    }
  };

  const now = new Date();

  const examStatus = (exam) => {
    const start = new Date(exam.startTime);
    const end   = new Date(exam.endTime);
    if (now < start) return { label: "Upcoming", color: "primary"   };
    if (now > end)   return { label: "Ended",    color: "secondary" };
    return               { label: "Live 🔴",    color: "danger"    };
  };

  const gradeColor = (grade) => {
    if (grade === "A+" || grade === "A") return "success";
    if (grade === "B") return "primary";
    if (grade === "C") return "warning";
    return "danger";
  };

  return (
    <div className="container-fluid py-4 px-4" style={{ maxWidth: "1100px" }}>

      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">📝 Exams</h3>
          <p className="text-muted mb-0">{exams.length} exams for your subjects</p>
        </div>
        <button
          className="btn text-white fw-semibold"
          style={{ background: "linear-gradient(90deg,#8e2de2,#ff0080)", borderRadius: "30px", padding: "10px 24px" }}
          onClick={() => navigate("/faculty/create-exam")}
        >
          + Create Exam
        </button>
      </div>

      {/* Assigned subjects pill */}
      {assignedSubjects.length > 0 && (
        <div className="mb-4 p-3 rounded d-flex flex-wrap gap-2 align-items-center" style={{ background: "#ede9fe" }}>
          <span className="fw-semibold" style={{ fontSize: "13px" }}>📚 Your subjects:</span>
          {assignedSubjects.map((a) => (
            <span key={a._id} className="badge bg-primary">
              {a.subjectId?.name || a.subjectName}
            </span>
          ))}
        </div>
      )}

      {/* Tabs */}
      <ul className="nav nav-tabs mb-4">
        {[
          { key: "exams",       label: `📋 My Exams (${exams.length})` },
          { key: "submissions", label: selectedExam ? `📊 Submissions — ${selectedExam.title}` : "📊 Submissions" },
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

      {/* ── EXAMS LIST ── */}
      {activeTab === "exams" && (
        <>
          {loading ? (
            <div className="text-center py-5"><div className="spinner-border text-primary" /></div>
          ) : exams.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <div style={{ fontSize: "48px" }}>📝</div>
              <p className="mt-3">No exams yet. Create one!</p>
            </div>
          ) : (
            exams.map((exam) => {
              const status = examStatus(exam);
              return (
                <div className="card shadow-sm p-4 mb-3" key={exam._id} style={{ borderRadius: "16px" }}>
                  <div className="d-flex justify-content-between align-items-start">
                    <div style={{ flex: 1 }}>
                      <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                        <h5 className="fw-bold mb-0">{exam.title}</h5>
                        <span className={`badge bg-${status.color}`}>{status.label}</span>
                        <span className="badge bg-light text-dark border">{exam.examType}</span>
                      </div>
                      <p className="text-primary fw-semibold mb-1">{exam.subject} — {exam.course}</p>
                      <div className="d-flex gap-3 flex-wrap" style={{ fontSize: "13px" }}>
                        <span>🕐 Start: <strong>{new Date(exam.startTime).toLocaleString()}</strong></span>
                        <span>⏰ End: <strong>{new Date(exam.endTime).toLocaleString()}</strong></span>
                        <span>⏱ Duration: <strong>{exam.duration} mins</strong></span>
                        <span>❓ Questions: <strong>{exam.questions?.length || 0}</strong></span>
                        <span>🏆 Total Marks: <strong>{exam.totalMarks}</strong></span>
                        <span>📤 Submissions: <strong>{exam.submissionCount || 0}</strong></span>
                      </div>
                    </div>
                    <div className="d-flex flex-column gap-2 ms-3">
                      <button
                        className="btn btn-sm btn-outline-success"
                        onClick={() => fetchSubmissions(exam)}
                      >
                        📊 Results
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleDelete(exam._id)}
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

      {/* ── SUBMISSIONS ── */}
      {activeTab === "submissions" && (
        <>
          {!selectedExam ? (
            <p className="text-center text-muted py-5">
              Click "Results" on an exam to view submissions
            </p>
          ) : subLoading ? (
            <div className="text-center py-5"><div className="spinner-border text-primary" /></div>
          ) : (
            <>
              {/* Exam summary */}
              <div className="card shadow-sm p-3 mb-4" style={{ borderRadius: "12px", background: "#ede9fe" }}>
                <div className="d-flex gap-4 flex-wrap" style={{ fontSize: "13px" }}>
                  <span>📝 <strong>{selectedExam.title}</strong></span>
                  <span>📚 {selectedExam.subject}</span>
                  <span>📤 {submissions.length} submissions</span>
                  <span>🏆 Total Marks: {selectedExam.totalMarks}</span>
                  <span>✅ Passing: {selectedExam.passingMarks}</span>
                  {submissions.length > 0 && (
                    <span>
                      📊 Class Avg: <strong>
                        {Math.round(submissions.reduce((s, r) => s + r.score, 0) / submissions.length)}
                      </strong>
                    </span>
                  )}
                </div>
              </div>

              {submissions.length === 0 ? (
                <p className="text-center text-muted py-5">No submissions yet</p>
              ) : (
                <div className="card shadow-sm" style={{ borderRadius: "16px", overflow: "hidden" }}>
                  <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                      <thead style={{ background: "#1e1b4b", color: "white" }}>
                        <tr>
                          <th>#</th>
                          <th>Student</th>
                          <th className="text-center">Score</th>
                          <th className="text-center">%</th>
                          <th className="text-center">Grade</th>
                          <th className="text-center">Result</th>
                          <th className="text-center">Time</th>
                          <th>Feedback</th>
                          <th className="text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {submissions.map((s, i) => (
                          <tr key={s._id}>
                            <td>{i + 1}</td>
                            <td className="fw-semibold">{s.studentName}</td>
                            <td className="text-center">
                              <strong>{s.score}</strong>/{s.totalMarks}
                            </td>
                            <td className="text-center">{s.percentage}%</td>
                            <td className="text-center">
                              <span className={`badge bg-${gradeColor(s.grade)}`}>
                                {s.grade}
                              </span>
                            </td>
                            <td className="text-center">
                              <span className={`badge ${s.passed ? "bg-success" : "bg-danger"}`}>
                                {s.passed ? "Pass" : "Fail"}
                              </span>
                            </td>
                            <td className="text-center" style={{ fontSize: "12px" }}>
                              {s.timeTaken} mins
                            </td>
                            <td>
                              {s.status === "Reviewed" ? (
                                <span style={{ fontSize: "13px" }}>{s.feedback || "—"}</span>
                              ) : (
                                <input
                                  type="text"
                                  className="form-control form-control-sm"
                                  placeholder="Add feedback..."
                                  style={{ minWidth: "150px" }}
                                  value={feedback[s._id] || ""}
                                  onChange={(e) => setFeedback((prev) => ({ ...prev, [s._id]: e.target.value }))}
                                />
                              )}
                            </td>
                            <td className="text-center">
                              {s.status !== "Reviewed" && (
                                <button
                                  className="btn btn-sm btn-success"
                                  onClick={() => saveFeedback(s._id)}
                                >
                                  ✅ Save
                                </button>
                              )}
                              {s.status === "Reviewed" && (
                                <span className="badge bg-success">Reviewed</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
