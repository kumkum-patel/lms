import React, { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost:5000/api/subject-assign";

export default function AssignSubjects() {
  // ── Dropdown data ─────────────────────────────────────────
  const [courses,   setCourses]   = useState([]);
  const [years,     setYears]     = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [subjects,  setSubjects]  = useState([]);
  const [faculty,   setFaculty]   = useState([]);

  // ── Selected values ───────────────────────────────────────
  const [selectedCourse,   setSelectedCourse]   = useState(null); // dept object
  const [selectedYear,     setSelectedYear]     = useState(null);
  const [selectedSemester, setSelectedSemester] = useState(null);
  const [selectedSubject,  setSelectedSubject]  = useState(null);
  const [selectedFaculty,  setSelectedFaculty]  = useState(null);

  // ── All assignments list ──────────────────────────────────
  const [assignments, setAssignments] = useState([]);
  const [saving,      setSaving]      = useState(false);
  const [activeTab,   setActiveTab]   = useState("assign"); // assign | view

  // ── Filters for view tab ──────────────────────────────────
  const [filterCourse,  setFilterCourse]  = useState("");
  const [filterFaculty, setFilterFaculty] = useState("");

  useEffect(() => {
    fetchCourses();
    fetchFaculty();
    fetchAllAssignments();
  }, []);

  // ── Fetch helpers ─────────────────────────────────────────
  const fetchCourses = async () => {
    const res = await axios.get(`${API}/courses`);
    setCourses(res.data.courses || []);
  };

  const fetchYears = async (deptId) => {
    const res = await axios.get(`${API}/years/${deptId}`);
    setYears(res.data.years || []);
    setSemesters([]);
    setSubjects([]);
    setSelectedYear(null);
    setSelectedSemester(null);
    setSelectedSubject(null);
  };

  const fetchSemesters = async (yearId) => {
    const res = await axios.get(`${API}/semesters/${yearId}`);
    setSemesters(res.data.semesters || []);
    setSubjects([]);
    setSelectedSemester(null);
    setSelectedSubject(null);
  };

  const fetchSubjects = async (semId) => {
    const res = await axios.get(`${API}/subjects/${semId}`);
    setSubjects(res.data.subjects || []);
    setSelectedSubject(null);
  };

  const fetchFaculty = async () => {
    const res = await axios.get(`${API}/faculty`);
    setFaculty(res.data.faculty || []);
  };

  const fetchAllAssignments = async () => {
    const res = await axios.get(`${API}/all`);
    setAssignments(res.data.assignments || []);
  };

  // ── Assign handler ────────────────────────────────────────
  const handleAssign = async () => {
    if (!selectedFaculty) { alert("Select a faculty member"); return; }
    if (!selectedSubject) { alert("Select a subject");        return; }

    setSaving(true);
    try {
      const facultyName = getFacultyName(selectedFaculty);

      await axios.post(`${API}/assign`, {
        facultyId:   selectedFaculty._id,
        subjectId:   selectedSubject._id,
        facultyName,
        subjectName: selectedSubject.name,
        course:      selectedCourse?.name  || "",
        year:        selectedYear?.name    || "",
        semester:    selectedSemester?.name || "",
      });

      alert(`✅ "${selectedSubject.name}" assigned to ${facultyName}`);
      fetchAllAssignments();

      // Reset subject selection
      setSelectedSubject(null);
    } catch (err) {
      alert(err.response?.data?.message || "Error assigning subject");
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (id) => {
    if (!window.confirm("Remove this assignment?")) return;
    try {
      await axios.delete(`${API}/remove/${id}`);
      fetchAllAssignments();
    } catch (err) {
      alert("Remove failed");
    }
  };

  // ── Helper: get faculty display name ─────────────────────
  const getFacultyName = (f) =>
    f?.userId?.name || f?.fullName || f?.name || "Unknown";

  // ── Filtered assignments ──────────────────────────────────
  const filtered = assignments.filter((a) => {
    const matchCourse  = !filterCourse  || a.course       === filterCourse;
    const matchFaculty = !filterFaculty || a.facultyName?.toLowerCase().includes(filterFaculty.toLowerCase());
    return matchCourse && matchFaculty;
  });

  // Group by faculty for view tab
  const grouped = filtered.reduce((acc, a) => {
    const key = a.facultyName || "Unknown";
    if (!acc[key]) acc[key] = [];
    acc[key].push(a);
    return acc;
  }, {});

  return (
    <div style={{ background: "#f5f7fb", minHeight: "100vh", paddingTop: "30px" }}>
      <div className="container" style={{ maxWidth: "1100px" }}>

        {/* Header */}
        <div className="mb-4">
          <h3 className="fw-bold mb-1">Subject Assignment</h3>
          <p className="text-muted mb-0">Assign subjects to faculty members for teaching</p>
        </div>

        {/* Tabs */}
        <ul className="nav nav-tabs mb-4">
          {[
            { key: "assign", label: "➕ Assign Subject" },
            { key: "view",   label: `📋 View Assignments (${assignments.length})` },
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

        {/* ══════════════════════════════
            TAB 1 — ASSIGN
        ══════════════════════════════ */}
        {activeTab === "assign" && (
          <div className="row g-4">

            {/* LEFT — Course drill-down */}
            <div className="col-md-7">
              <div className="card shadow-sm p-4" style={{ borderRadius: "16px" }}>
                <h6 className="fw-bold mb-3">Step 1 — Select Subject</h6>

                {/* Course */}
                <div className="mb-3">
                  <label className="form-label fw-semibold">Course</label>
                  <div className="d-flex flex-wrap gap-2">
                    {courses.map((c) => (
                      <button
                        key={c._id}
                        className={`btn btn-sm ${selectedCourse?._id === c._id ? "btn-primary" : "btn-outline-primary"}`}
                        style={{ borderRadius: "20px" }}
                        onClick={() => { setSelectedCourse(c); fetchYears(c._id); }}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Year */}
                {years.length > 0 && (
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Year</label>
                    <div className="d-flex flex-wrap gap-2">
                      {years.map((y) => (
                        <button
                          key={y._id}
                          className={`btn btn-sm ${selectedYear?._id === y._id ? "btn-success" : "btn-outline-success"}`}
                          style={{ borderRadius: "20px" }}
                          onClick={() => { setSelectedYear(y); fetchSemesters(y._id); }}
                        >
                          {y.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Semester */}
                {semesters.length > 0 && (
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Semester</label>
                    <div className="d-flex flex-wrap gap-2">
                      {semesters.map((s) => (
                        <button
                          key={s._id}
                          className={`btn btn-sm ${selectedSemester?._id === s._id ? "btn-warning" : "btn-outline-warning"}`}
                          style={{ borderRadius: "20px" }}
                          onClick={() => { setSelectedSemester(s); fetchSubjects(s._id); }}
                        >
                          {s.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Subjects */}
                {subjects.length > 0 && (
                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Select Subject
                      <span className="text-muted fw-normal ms-2">({subjects.length} subjects)</span>
                    </label>
                    <div className="row g-2">
                      {subjects.map((s) => {
                        // Check if already assigned
                        const isAssigned = assignments.some(
                          (a) => a.subjectId?._id === s._id || a.subjectId === s._id
                        );
                        return (
                          <div className="col-md-6" key={s._id}>
                            <div
                              className={`p-3 rounded border ${
                                selectedSubject?._id === s._id
                                  ? "border-primary bg-primary text-white"
                                  : isAssigned
                                  ? "border-success bg-light"
                                  : "border-secondary bg-white"
                              }`}
                              style={{ cursor: "pointer", fontSize: "13px" }}
                              onClick={() => setSelectedSubject(s)}
                            >
                              <div className="fw-semibold">{s.name}</div>
                              {s.code && <div style={{ opacity: 0.7 }}>{s.code}</div>}
                              {isAssigned && (
                                <span className="badge bg-success mt-1" style={{ fontSize: "10px" }}>
                                  ✅ Assigned
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {!selectedCourse && (
                  <p className="text-muted text-center py-3">
                    Select a course to browse subjects
                  </p>
                )}
              </div>
            </div>

            {/* RIGHT — Faculty + Assign */}
            <div className="col-md-5">
              <div className="card shadow-sm p-4" style={{ borderRadius: "16px" }}>
                <h6 className="fw-bold mb-3">Step 2 — Select Faculty</h6>

                <div style={{ maxHeight: "300px", overflowY: "auto" }}>
                  {faculty.map((f) => (
                    <div
                      key={f._id}
                      className={`p-3 mb-2 rounded border ${
                        selectedFaculty?._id === f._id
                          ? "border-primary bg-primary text-white"
                          : "border-light bg-white"
                      }`}
                      style={{ cursor: "pointer" }}
                      onClick={() => setSelectedFaculty(f)}
                    >
                      <div className="fw-semibold" style={{ fontSize: "14px" }}>
                        {getFacultyName(f)}
                      </div>
                      <div style={{ fontSize: "12px", opacity: 0.8 }}>
                        {f.department} {f.teacherId ? `· ${f.teacherId}` : ""}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Summary */}
                {(selectedSubject || selectedFaculty) && (
                  <div className="mt-3 p-3 rounded" style={{ background: "#f0f9ff", border: "1px solid #bae6fd" }}>
                    <p className="mb-1 fw-semibold" style={{ fontSize: "13px" }}>Assignment Summary</p>
                    <div style={{ fontSize: "13px" }}>
                      <div>📚 Subject: <strong>{selectedSubject?.name || "—"}</strong></div>
                      <div>👤 Faculty: <strong>{selectedFaculty ? getFacultyName(selectedFaculty) : "—"}</strong></div>
                      {selectedCourse   && <div>🎓 Course: <strong>{selectedCourse.name}</strong></div>}
                      {selectedYear     && <div>📅 Year: <strong>{selectedYear.name}</strong></div>}
                      {selectedSemester && <div>📖 Semester: <strong>{selectedSemester.name}</strong></div>}
                    </div>
                  </div>
                )}

                <button
                  className="btn w-100 mt-3 fw-bold text-white"
                  style={{ background: "linear-gradient(135deg,#4f46e5,#9333ea)", borderRadius: "12px", padding: "12px" }}
                  onClick={handleAssign}
                  disabled={saving || !selectedSubject || !selectedFaculty}
                >
                  {saving
                    ? <><span className="spinner-border spinner-border-sm me-2" />Assigning...</>
                    : "✅ Assign Subject"}
                </button>
              </div>
            </div>

          </div>
        )}

        {/* ══════════════════════════════
            TAB 2 — VIEW ALL
        ══════════════════════════════ */}
        {activeTab === "view" && (
          <>
            {/* Filters */}
            <div className="card shadow-sm p-3 mb-4" style={{ borderRadius: "12px" }}>
              <div className="row g-3">
                <div className="col-md-5">
                  <select
                    className="form-select"
                    value={filterCourse}
                    onChange={(e) => setFilterCourse(e.target.value)}
                  >
                    <option value="">All Courses</option>
                    {courses.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
                <div className="col-md-5">
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search faculty name..."
                    value={filterFaculty}
                    onChange={(e) => setFilterFaculty(e.target.value)}
                  />
                </div>
                <div className="col-md-2">
                  <button
                    className="btn btn-outline-secondary w-100"
                    onClick={() => { setFilterCourse(""); setFilterFaculty(""); }}
                  >
                    Clear
                  </button>
                </div>
              </div>
            </div>

            {/* Grouped by faculty */}
            {Object.keys(grouped).length === 0 ? (
              <p className="text-center text-muted py-5">No assignments found</p>
            ) : (
              Object.entries(grouped).map(([facultyName, items]) => (
                <div className="card shadow-sm mb-4" key={facultyName} style={{ borderRadius: "16px" }}>
                  <div
                    className="p-3 d-flex justify-content-between align-items-center"
                    style={{ background: "linear-gradient(135deg,#4f46e5,#9333ea)", borderRadius: "16px 16px 0 0" }}
                  >
                    <div>
                      <h6 className="text-white fw-bold mb-0">👤 {facultyName}</h6>
                      <small className="text-white opacity-75">
                        {items[0]?.facultyId?.department || items[0]?.course || ""}
                        {" · "}{items.length} subject{items.length > 1 ? "s" : ""} assigned
                      </small>
                    </div>
                  </div>

                  <div className="table-responsive">
                    <table className="table table-hover mb-0 align-middle">
                      <thead className="table-light">
                        <tr>
                          <th>Subject</th>
                          <th>Course</th>
                          <th>Year</th>
                          <th>Semester</th>
                          <th>Assigned On</th>
                          <th className="text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((a) => (
                          <tr key={a._id}>
                            <td className="fw-semibold">
                              {a.subjectName || a.subjectId?.name}
                              {a.subjectId?.code && (
                                <div style={{ fontSize: "11px", color: "#6b7280" }}>{a.subjectId.code}</div>
                              )}
                            </td>
                            <td>{a.course || "—"}</td>
                            <td>{a.year    || "—"}</td>
                            <td>{a.semester || "—"}</td>
                            <td style={{ fontSize: "13px" }}>
                              {new Date(a.createdAt).toLocaleDateString()}
                            </td>
                            <td className="text-center">
                              <button
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => handleRemove(a._id)}
                              >
                                🗑 Remove
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
}