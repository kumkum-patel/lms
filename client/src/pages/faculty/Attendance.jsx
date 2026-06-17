import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from "recharts";

const API              = "http://localhost:5000/api/attendance";
const STUDENTS_API     = "http://localhost:5000/api/students/all";
const SUBJECT_ASSIGN   = "http://localhost:5000/api/subject-assign";

const Attendance = () => {
  // ── State ─────────────────────────────────────────────────
  const [students,        setStudents]        = useState([]);
  const [attendance,      setAttendance]      = useState({});
  const [subject,         setSubject]         = useState("");   // selected from dropdown
  const [assignedSubjects, setAssignedSubjects] = useState([]); // from subject-assign API
  const [date,            setDate]            = useState("");
  const [records,         setRecords]         = useState([]);
  const [classAnalytics,  setClassAnalytics]  = useState(null);
  const [activeTab,       setActiveTab]       = useState("mark");
  const [saving,          setSaving]          = useState(false);

  // Mark tab filters
  const [selectedYear,    setSelectedYear]    = useState("");
  const [selectedCourse,  setSelectedCourse]  = useState("");

  // Records tab filters
  const [recordYear,      setRecordYear]      = useState("");
  const [recordCourse,    setRecordCourse]    = useState("");
  const [recordDate,      setRecordDate]      = useState("");
  const [recordSubject,   setRecordSubject]   = useState("");

  const facultyId = localStorage.getItem("facultyId") || "";
  const token     = localStorage.getItem("token")     || "";
  const headers   = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchAssignedSubjects();
    fetchStudents();
    fetchAttendance();
  }, []);

  useEffect(() => {
    if (subject && date) fetchClassAnalytics();
    else setClassAnalytics(null);
  }, [subject, date]);

  // ── Fetch helpers ─────────────────────────────────────────
  const fetchAssignedSubjects = async () => {
    if (!facultyId) return;
    try {
      const res = await axios.get(`${SUBJECT_ASSIGN}/faculty/${facultyId}`, { headers });
      setAssignedSubjects(res.data.assignments || []);
    } catch (err) {
      console.error("Assigned subjects fetch error:", err);
    }
  };

  const fetchStudents = async () => {
    try {
      const res = await axios.get(STUDENTS_API, { headers });
      setStudents(res.data.students || res.data || []);
    } catch (err) {
      console.error("Student fetch error:", err);
    }
  };

  const fetchAttendance = async () => {
    try {
      const res = await axios.get(API, { headers });
      setRecords(res.data.records || res.data || []);
    } catch (err) {
      console.error("Attendance fetch error:", err);
    }
  };

  const fetchClassAnalytics = async () => {
    try {
      const res = await axios.get(`${API}/class-analytics`, {
        params: { subject, date },
        headers,
      });
      setClassAnalytics(res.data.analytics || null);
    } catch (err) {
      console.error("Class analytics error:", err);
    }
  };

  // ── Derived ───────────────────────────────────────────────
  const years = ["First Year", "Second Year", "Third Year"];

  const courses = [
    ...new Set(
      students
        .filter((s) => !selectedYear || s.year === selectedYear)
        .map((s) => s.course)
        .filter(Boolean)
    ),
  ];

  const filteredStudents = students.filter(
    (s) =>
      (!selectedYear   || s.year   === selectedYear) &&
      (!selectedCourse || s.course === selectedCourse)
  );

  const filteredRecords = records.filter((r) => {
    const student = r.studentId || {};
    return (
      (!recordYear    || student.year    === recordYear)   &&
      (!recordCourse  || student.course  === recordCourse) &&
      (!recordDate    || r.date          === recordDate)   &&
      (!recordSubject || r.subject?.toLowerCase().includes(recordSubject.toLowerCase()))
    );
  });

  // Only show subjects that belong to the selected course (if selected)
  const subjectsForCourse = assignedSubjects.filter(
    (a) => !selectedCourse || a.course === selectedCourse
  );

  // Unique subjects from all records for records filter dropdown
  const allSubjects = [...new Set(records.map((r) => r.subject).filter(Boolean))];

  // ── Handlers ──────────────────────────────────────────────
  const handleStatusChange = (studentId, status) => {
    setAttendance((prev) => ({ ...prev, [studentId]: status }));
  };

  const markAll = (status) => {
    const updated = {};
    filteredStudents.forEach((s) => { updated[s._id] = status; });
    setAttendance((prev) => ({ ...prev, ...updated }));
  };

  const saveAttendance = async () => {
    if (!subject)  { alert("Please select a subject"); return; }
    if (!date)     { alert("Please select date");      return; }
    if (filteredStudents.length === 0) {
      alert("No students found for selected year/course");
      return;
    }

    setSaving(true);
    try {
      const attendanceData = filteredStudents.map((student) => ({
        studentId: student._id,
        subject,
        date,
        status: attendance[student._id] || "Present",
      }));

      const res = await axios.post(`${API}/bulk`, { records: attendanceData }, { headers });
      const { inserted, duplicates } = res.data;

      alert(
        `✅ Attendance Saved!\n${inserted} new records added.${duplicates > 0 ? `\n${duplicates} already marked (skipped).` : ""}`
      );

      setAttendance({});
      setSubject("");
      setDate("");
      setSelectedYear("");
      setSelectedCourse("");
      fetchAttendance();
    } catch (err) {
      console.error("Save error:", err);
      alert("Error saving attendance");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRecord = async (id) => {
    if (!window.confirm("Delete this record?")) return;
    try {
      await axios.delete(`${API}/delete/${id}`, { headers });
      fetchAttendance();
    } catch (err) {
      alert("Delete failed");
    }
  };

  const handleUpdateStatus = async (id, newStatus) => {
    try {
      await axios.put(`${API}/update/${id}`, { status: newStatus }, { headers });
      fetchAttendance();
    } catch (err) {
      alert("Update failed");
    }
  };

  // ── Stats ─────────────────────────────────────────────────
  const recordsPresent = filteredRecords.filter((r) => r.status === "Present").length;
  const recordsAbsent  = filteredRecords.filter((r) => r.status === "Absent").length;
  const recordsPct     = filteredRecords.length
    ? Math.round((recordsPresent / filteredRecords.length) * 100)
    : 0;

  return (
    <div className="container-fluid py-4 px-4" style={{ maxWidth: "1200px" }}>

      {/* ── HEADER ── */}
      <div className="mb-4">
        <h3 className="fw-bold mb-1">Attendance Management</h3>
        <p className="text-muted mb-0">Mark and track student attendance for your assigned subjects</p>
      </div>

      {/* No subjects assigned warning */}
      {assignedSubjects.length === 0 && (
        <div className="alert alert-warning mb-4">
          ⚠️ No subjects assigned to you yet. Contact admin to assign subjects.
        </div>
      )}

      {/* ── TABS ── */}
      <ul className="nav nav-tabs mb-4">
        {[
          { key: "mark",    label: "✏️ Mark Attendance" },
          { key: "records", label: "📋 View Records"    },
          { key: "summary", label: "📊 Analytics"       },
        ].map((tab) => (
          <li className="nav-item" key={tab.key}>
            <button
              className={`nav-link ${activeTab === tab.key ? "active fw-semibold" : ""}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          </li>
        ))}
      </ul>

      {/* ══════════════════════════════════════════════
          TAB 1 — MARK ATTENDANCE
      ══════════════════════════════════════════════ */}
      {activeTab === "mark" && (
        <>
          {/* Step 1 — Year & Course */}
          <div className="card shadow-sm p-4 mb-4">
            <h6 className="fw-bold mb-3">Step 1 — Select Year & Course</h6>
            <div className="d-flex gap-2 flex-wrap mb-3">
              {years.map((y) => (
                <button
                  key={y}
                  className={`btn ${selectedYear === y ? "btn-primary" : "btn-outline-primary"}`}
                  onClick={() => {
                    setSelectedYear(y);
                    setSelectedCourse("");
                    setSubject("");
                  }}
                >
                  {y}
                </button>
              ))}
            </div>

            {selectedYear && (
              <>
                <h6 className="fw-bold mb-2">Select Course</h6>
                <div className="d-flex gap-2 flex-wrap">
                  {courses.length === 0 ? (
                    <p className="text-muted mb-0">No courses found for {selectedYear}</p>
                  ) : (
                    courses.map((c) => (
                      <button
                        key={c}
                        className={`btn ${selectedCourse === c ? "btn-success" : "btn-outline-success"}`}
                        onClick={() => { setSelectedCourse(c); setSubject(""); }}
                      >
                        {c}
                      </button>
                    ))
                  )}
                </div>
              </>
            )}
          </div>

          {/* Step 2 — Subject dropdown + Date */}
          <div className="card shadow-sm p-4 mb-4">
            <h6 className="fw-bold mb-3">Step 2 — Select Subject & Date</h6>
            <div className="row g-3">

              {/* ✅ Subject dropdown — shows only assigned subjects */}
              <div className="col-md-5">
                <label className="form-label fw-semibold">
                  Subject
                  <span className="badge bg-primary ms-2" style={{ fontSize: "11px" }}>
                    Your assigned subjects
                  </span>
                </label>
                <select
                  className="form-select"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                >
                  <option value="">-- Select Subject --</option>
                  {subjectsForCourse.length > 0 ? (
                    subjectsForCourse.map((a) => (
                      <option
                        key={a._id}
                        value={a.subjectId?.name || a.subjectName}
                      >
                        {a.subjectId?.name || a.subjectName}
                        {a.semester ? ` (${a.semester})` : ""}
                      </option>
                    ))
                  ) : assignedSubjects.length > 0 ? (
                    // Show all assigned subjects if no course filter matches
                    assignedSubjects.map((a) => (
                      <option
                        key={a._id}
                        value={a.subjectId?.name || a.subjectName}
                      >
                        {a.subjectId?.name || a.subjectName}
                        {a.course ? ` — ${a.course}` : ""}
                        {a.semester ? ` (${a.semester})` : ""}
                      </option>
                    ))
                  ) : (
                    <option disabled>No subjects assigned yet</option>
                  )}
                </select>
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Date</label>
                <input
                  type="date"
                  className="form-control"
                  value={date}
                  max={new Date().toISOString().split("T")[0]}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              <div className="col-md-3 d-flex align-items-end">
                <button
                  className="btn btn-success w-100"
                  onClick={saveAttendance}
                  disabled={saving || !selectedYear || !selectedCourse || !subject}
                >
                  {saving ? (
                    <><span className="spinner-border spinner-border-sm me-2" />Saving...</>
                  ) : (
                    "💾 Save Attendance"
                  )}
                </button>
              </div>
            </div>

            {/* Selected subject info */}
            {subject && (
              <div className="mt-3 p-2 rounded" style={{ background: "#ede9fe", fontSize: "13px" }}>
                📚 Marking attendance for: <strong>{subject}</strong>
                {selectedCourse && <> — <strong>{selectedCourse}</strong></>}
                {selectedYear   && <> ({selectedYear})</>}
              </div>
            )}

            {/* Live class analytics */}
            {classAnalytics && subject && date && (
              <div className="mt-3 p-3 rounded" style={{ background: "#f0fdf4", border: "1px solid #bbf7d0" }}>
                <p className="mb-1 fw-semibold text-success" style={{ fontSize: "13px" }}>
                  📊 Previous record for <strong>{subject}</strong> on <strong>{date}</strong>:
                </p>
                <div className="d-flex gap-4">
                  <span style={{ fontSize: "13px" }}>Total: <strong>{classAnalytics.total}</strong></span>
                  <span style={{ fontSize: "13px", color: "#16a34a" }}>Present: <strong>{classAnalytics.present}</strong></span>
                  <span style={{ fontSize: "13px", color: "#dc2626" }}>Absent: <strong>{classAnalytics.absent}</strong></span>
                  <span style={{ fontSize: "13px" }}>Rate: <strong>{classAnalytics.percentage}%</strong></span>
                </div>
              </div>
            )}
          </div>

          {/* Step 3 — Student table */}
          {selectedYear && selectedCourse && (
            <div className="card shadow-sm p-4 mb-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold mb-0">
                  Step 3 — Mark Students
                  <span className="badge bg-secondary ms-2">{filteredStudents.length} students</span>
                </h6>
                <div className="d-flex gap-2">
                  <button className="btn btn-sm btn-outline-success" onClick={() => markAll("Present")}>
                    ✅ All Present
                  </button>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => markAll("Absent")}>
                    ❌ All Absent
                  </button>
                </div>
              </div>

              {filteredStudents.length === 0 ? (
                <p className="text-muted text-center py-3">No students found</p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-bordered table-hover align-middle">
                    <thead className="table-light">
                      <tr>
                        <th>#</th>
                        <th>Roll No</th>
                        <th>Student Name</th>
                        <th>Course</th>
                        <th>Year</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStudents.map((student, i) => (
                        <tr
                          key={student._id}
                          style={{
                            background: attendance[student._id] === "Absent" ? "#fff5f5" : "inherit",
                          }}
                        >
                          <td>{i + 1}</td>
                          <td>{student.rollNo || "—"}</td>
                          <td className="fw-semibold">
                            {student.userId?.name || student.fullName || student.name || "No Name"}
                          </td>
                          <td>{student.course || "—"}</td>
                          <td>{student.year   || "—"}</td>
                          <td>
                            <div className="d-flex gap-2">
                              <button
                                className={`btn btn-sm ${
                                  (attendance[student._id] || "Present") === "Present"
                                    ? "btn-success"
                                    : "btn-outline-success"
                                }`}
                                onClick={() => handleStatusChange(student._id, "Present")}
                              >
                                ✅ Present
                              </button>
                              <button
                                className={`btn btn-sm ${
                                  attendance[student._id] === "Absent"
                                    ? "btn-danger"
                                    : "btn-outline-danger"
                                }`}
                                onClick={() => handleStatusChange(student._id, "Absent")}
                              >
                                ❌ Absent
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ══════════════════════════════════════════════
          TAB 2 — VIEW RECORDS
      ══════════════════════════════════════════════ */}
      {activeTab === "records" && (
        <>
          <div className="card shadow-sm p-4 mb-4">
            <h6 className="fw-bold mb-3">Filter Records</h6>
            <div className="row g-3">
              <div className="col-md-3">
                <select
                  className="form-select"
                  value={recordYear}
                  onChange={(e) => { setRecordYear(e.target.value); setRecordCourse(""); }}
                >
                  <option value="">All Years</option>
                  {years.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <div className="col-md-3">
                <select
                  className="form-select"
                  value={recordCourse}
                  onChange={(e) => setRecordCourse(e.target.value)}
                >
                  <option value="">All Courses</option>
                  {[...new Set(
                    records
                      .filter((r) => !recordYear || r.studentId?.year === recordYear)
                      .map((r) => r.studentId?.course)
                      .filter(Boolean)
                  )].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              {/* ✅ Subject filter — shows assigned subjects */}
              <div className="col-md-3">
                <select
                  className="form-select"
                  value={recordSubject}
                  onChange={(e) => setRecordSubject(e.target.value)}
                >
                  <option value="">All My Subjects</option>
                  {assignedSubjects.map((a) => (
                    <option
                      key={a._id}
                      value={a.subjectId?.name || a.subjectName}
                    >
                      {a.subjectId?.name || a.subjectName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-md-3">
                <input
                  type="date"
                  className="form-control"
                  value={recordDate}
                  onChange={(e) => setRecordDate(e.target.value)}
                />
              </div>
            </div>
          </div>

          {filteredRecords.length > 0 && (
            <div className="row g-3 mb-4">
              {[
                { label: "Records",      value: filteredRecords.length, color: "text-primary" },
                { label: "Present",      value: recordsPresent,         color: "text-success" },
                { label: "Absent",       value: recordsAbsent,          color: "text-danger"  },
                { label: "Attendance %", value: `${recordsPct}%`,       color: recordsPct >= 75 ? "text-success" : "text-danger" },
              ].map((s) => (
                <div className="col-md-3" key={s.label}>
                  <div className="card shadow-sm p-3 text-center">
                    <p className="text-muted mb-1" style={{ fontSize: "13px" }}>{s.label}</p>
                    <h4 className={`fw-bold ${s.color}`}>{s.value}</h4>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="card shadow-sm p-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0">
                Attendance Records
                <span className="badge bg-secondary ms-2">{filteredRecords.length}</span>
              </h6>
              {(recordYear || recordCourse || recordDate || recordSubject) && (
                <button
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => {
                    setRecordYear(""); setRecordCourse("");
                    setRecordDate(""); setRecordSubject("");
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>

            <div className="table-responsive">
              <table className="table table-bordered table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Student</th>
                    <th>Subject</th>
                    <th>Date</th>
                    <th className="text-center">Status</th>
                    <th className="text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center text-muted py-4">No records found</td>
                    </tr>
                  ) : (
                    filteredRecords.map((r, i) => (
                      <tr key={r._id}>
                        <td>{i + 1}</td>
                        <td className="fw-semibold">
                          {r.studentId?.userId?.name || r.studentId?.fullName || r.studentId?.name || "N/A"}
                        </td>
                        <td>{r.subject}</td>
                        <td>{r.date}</td>
                        <td className="text-center">
                          <span className={`badge ${r.status === "Present" ? "bg-success" : "bg-danger"}`}>
                            {r.status}
                          </span>
                        </td>
                        <td className="text-center">
                          <div className="d-flex gap-1 justify-content-center">
                            <button
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => handleUpdateStatus(r._id, r.status === "Present" ? "Absent" : "Present")}
                              title="Toggle status"
                            >
                              🔄
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDeleteRecord(r._id)}
                              title="Delete"
                            >
                              🗑
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ══════════════════════════════════════════════
          TAB 3 — ANALYTICS
      ══════════════════════════════════════════════ */}
      {activeTab === "summary" && (
        <>
          <div className="row g-3 mb-4">
            {(() => {
              const total   = records.length;
              const present = records.filter((r) => r.status === "Present").length;
              const absent  = total - present;
              const pct     = total ? Math.round((present / total) * 100) : 0;
              return (
                <>
                  {[
                    { label: "Total Records", value: total,   color: "text-primary" },
                    { label: "Present",       value: present, color: "text-success" },
                    { label: "Absent",        value: absent,  color: "text-danger"  },
                    { label: "Overall Rate",  value: `${pct}%`, color: pct >= 75 ? "text-success" : "text-danger" },
                  ].map((s) => (
                    <div className="col-md-3" key={s.label}>
                      <div className="card shadow-sm p-4 text-center">
                        <p className="text-muted fw-semibold mb-1" style={{ fontSize: "13px" }}>{s.label}</p>
                        <h3 className={`fw-bold ${s.color}`}>{s.value}</h3>
                      </div>
                    </div>
                  ))}
                </>
              );
            })()}
          </div>

          <div className="card shadow-sm p-4 mb-4">
            <h6 className="fw-bold mb-3">Subject-wise Attendance Rate</h6>
            {(() => {
              const subjectMap = {};
              records.forEach((r) => {
                if (!subjectMap[r.subject]) subjectMap[r.subject] = { total: 0, present: 0 };
                subjectMap[r.subject].total++;
                if (r.status === "Present") subjectMap[r.subject].present++;
              });
              const chartData = Object.entries(subjectMap).map(([subj, v]) => ({
                subject:    subj,
                percentage: Math.round((v.present / v.total) * 100),
                total:      v.total,
                present:    v.present,
              }));

              return chartData.length === 0 ? (
                <p className="text-muted text-center py-4">No data yet</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v, n, p) => [`${v}% (${p.payload.present}/${p.payload.total})`, "Attendance"]} />
                    <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                      {chartData.map((entry, i) => (
                        <Cell
                          key={i}
                          fill={entry.percentage >= 75 ? "#22c55e" : entry.percentage >= 60 ? "#f59e0b" : "#ef4444"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              );
            })()}
          </div>

          <div className="card shadow-sm p-4">
            <h6 className="fw-bold mb-3 text-danger">⚠️ Students Below 75% Attendance</h6>
            {(() => {
              const studentMap = {};
              records.forEach((r) => {
                const sid  = r.studentId?._id || r.studentId;
                const name = r.studentId?.userId?.name || r.studentId?.fullName || r.studentId?.name || "Unknown";
                if (!studentMap[sid]) studentMap[sid] = { name, total: 0, present: 0 };
                studentMap[sid].total++;
                if (r.status === "Present") studentMap[sid].present++;
              });

              const belowThreshold = Object.entries(studentMap)
                .map(([id, v]) => ({
                  id,
                  name:       v.name,
                  total:      v.total,
                  present:    v.present,
                  percentage: Math.round((v.present / v.total) * 100),
                }))
                .filter((s) => s.percentage < 75)
                .sort((a, b) => a.percentage - b.percentage);

              return belowThreshold.length === 0 ? (
                <div className="text-center py-4">
                  <span style={{ fontSize: "32px" }}>✅</span>
                  <p className="text-success fw-semibold mt-2">All students are above 75%!</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-bordered align-middle">
                    <thead className="table-danger">
                      <tr>
                        <th>Student</th>
                        <th className="text-center">Total</th>
                        <th className="text-center">Present</th>
                        <th className="text-center">Absent</th>
                        <th className="text-center">%</th>
                        <th className="text-center">Classes Needed</th>
                      </tr>
                    </thead>
                    <tbody>
                      {belowThreshold.map((s) => {
                        const needed = Math.ceil((0.75 * s.total - s.present) / 0.25);
                        return (
                          <tr key={s.id}>
                            <td className="fw-semibold">{s.name}</td>
                            <td className="text-center">{s.total}</td>
                            <td className="text-center text-success">{s.present}</td>
                            <td className="text-center text-danger">{s.total - s.present}</td>
                            <td className="text-center">
                              <span className="fw-bold" style={{ color: s.percentage >= 60 ? "#f59e0b" : "#ef4444" }}>
                                {s.percentage}%
                              </span>
                            </td>
                            <td className="text-center">
                              <span className="badge bg-danger">+{Math.max(0, needed)} classes</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        </>
      )}
    </div>
  );
};

export default Attendance;