import React, { useState, useEffect } from "react";
import axios from "axios";

const API            = "http://localhost:5000/api/grades";
const STUDENTS_API   = "http://localhost:5000/api/students/all";
const SUBJECT_ASSIGN = "http://localhost:5000/api/subject-assign";

const Grade = () => {
  const [grades,           setGrades]           = useState([]);
  const [students,         setStudents]         = useState([]);
  const [assignedSubjects, setAssignedSubjects] = useState([]);
  const [editId,           setEditId]           = useState(null);
  const [filterSubject,    setFilterSubject]    = useState("");

  const [form, setForm] = useState({
    studentId: "",
    subject:   "",
    course:    "",
    marks:     "",
  });

  const facultyId = localStorage.getItem("facultyId") || "";
  const token     = localStorage.getItem("token")     || "";
  const headers   = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchAssignedSubjects();
    fetchStudents();
    fetchGrades();
  }, []);

  // ── Fetch assigned subjects ───────────────────────────────
  const fetchAssignedSubjects = async () => {
    if (!facultyId) return;
    try {
      const res = await axios.get(`${SUBJECT_ASSIGN}/faculty/${facultyId}`, { headers });
      setAssignedSubjects(res.data.assignments || []);
    } catch (err) {
      console.error("Assigned subjects error:", err);
    }
  };

  const fetchStudents = async () => {
    try {
      const res = await axios.get(STUDENTS_API, { headers });
      setStudents(res.data.students || res.data || []);
    } catch (err) {
      console.error("Student Fetch Error:", err);
    }
  };

  const fetchGrades = async () => {
    try {
      const res = await axios.get(API, { headers });
      setGrades(res.data.grades || res.data || []);
    } catch (err) {
      console.error("Grade Fetch Error:", err);
    }
  };

  // ── Grade logic ───────────────────────────────────────────
  const getGrade = (marks) => {
    if (marks >= 90) return "A+";
    if (marks >= 75) return "A";
    if (marks >= 50) return "B";
    if (marks >= 35) return "C";
    return "F";
  };

  const gradeColor = (grade) => {
    if (grade === "A+" || grade === "A") return "bg-success";
    if (grade === "B") return "bg-primary";
    if (grade === "C") return "bg-warning text-dark";
    return "bg-danger";
  };

  // ── Handlers ──────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));

    // Auto-fill course when subject is selected
    if (name === "subject") {
      const match = assignedSubjects.find(
        (a) => (a.subjectId?.name || a.subjectName) === value
      );
      if (match) {
        setForm((prev) => ({ ...prev, subject: value, course: match.course || "" }));
      }
    }
  };

  const handleEdit = (g) => {
    setForm({
      studentId: g.studentId?._id || "",
      subject:   g.subject        || g.course || "",
      course:    g.course         || "",
      marks:     g.marks          || "",
    });
    setEditId(g._id);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.studentId || !form.subject || !form.marks) {
      alert("Please fill all fields");
      return;
    }

    try {
      const payload = {
        studentId: form.studentId,
        subject:   form.subject,
        course:    form.course,
        marks:     Number(form.marks),
        grade:     getGrade(Number(form.marks)),
      };

      if (editId) {
        await axios.put(`${API}/update/${editId}`, payload, { headers });
        alert("Grade updated successfully ✅");
      } else {
        await axios.post(`${API}/add`, payload, { headers });
        alert("Grade added successfully ✅");
      }

      setForm({ studentId: "", subject: "", course: "", marks: "" });
      setEditId(null);
      fetchGrades();
    } catch (err) {
      console.error("Submit Error:", err);
      alert("Something went wrong");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this grade?")) return;
    try {
      await axios.delete(`${API}/delete/${id}`, { headers });
      fetchGrades();
    } catch (err) {
      console.error("Delete Error:", err);
    }
  };

  // ── Filter grades by assigned subjects only ───────────────
  const assignedSubjectNames = assignedSubjects
    .map((a) => (a.subjectId?.name || a.subjectName || "").toLowerCase());

  const filteredGrades = grades.filter((g) => {
    const subjectMatch = assignedSubjectNames.length === 0 ||
      assignedSubjectNames.includes((g.subject || g.course || "").toLowerCase());
    const filterMatch  = !filterSubject ||
      (g.subject || g.course || "").toLowerCase().includes(filterSubject.toLowerCase());
    return subjectMatch && filterMatch;
  });

  // Students filtered by subject's course
  const selectedSubjectData = assignedSubjects.find(
    (a) => (a.subjectId?.name || a.subjectName) === form.subject
  );
  const studentsForSubject = form.subject && selectedSubjectData?.course
    ? students.filter((s) => s.course === selectedSubjectData.course)
    : students;

  return (
    <div className="container-fluid p-4" style={{ maxWidth: "1000px" }}>

      {/* Header */}
      <div className="mb-4">
        <h2 className="fw-bold">🎓 Grades</h2>
        <p className="text-muted">Manage grades for your assigned subjects</p>
      </div>

      {/* Assigned subjects pill bar */}
      {assignedSubjects.length > 0 && (
        <div className="mb-4 p-3 rounded d-flex flex-wrap align-items-center gap-2"
          style={{ background: "#ede9fe" }}
        >
          <span className="fw-semibold" style={{ fontSize: "13px" }}>📚 Your subjects:</span>
          {assignedSubjects.map((a) => (
            <span key={a._id} className="badge bg-primary">
              {a.subjectId?.name || a.subjectName}
            </span>
          ))}
        </div>
      )}

      {assignedSubjects.length === 0 && (
        <div className="alert alert-warning mb-4">
          ⚠️ No subjects assigned yet. Contact admin to assign subjects.
        </div>
      )}

      {/* ── FORM ── */}
      <div className="card p-4 shadow-sm mb-4" style={{ borderRadius: "16px" }}>
        <h6 className="fw-bold mb-3">{editId ? "✏️ Update Grade" : "➕ Add Grade"}</h6>
        <form onSubmit={handleSubmit}>
          <div className="row g-3">

            {/* Subject dropdown — assigned subjects only */}
            <div className="col-md-3">
              <label className="form-label fw-semibold">Subject</label>
              <select
                name="subject"
                className="form-select"
                value={form.subject}
                onChange={handleChange}
                required
              >
                <option value="">Select Subject</option>
                {assignedSubjects.map((a) => (
                  <option
                    key={a._id}
                    value={a.subjectId?.name || a.subjectName}
                  >
                    {a.subjectId?.name || a.subjectName}
                    {a.course ? ` (${a.course})` : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Student dropdown — filtered by subject's course */}
            <div className="col-md-3">
              <label className="form-label fw-semibold">Student</label>
              <select
                name="studentId"
                className="form-select"
                value={form.studentId}
                onChange={handleChange}
                required
              >
                <option value="">Select Student</option>
                {studentsForSubject.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.userId?.name || s.fullName || s.name}
                    {s.rollNo ? ` (${s.rollNo})` : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Course — auto-filled */}
            <div className="col-md-2">
              <label className="form-label fw-semibold">Course</label>
              <input
                type="text"
                name="course"
                className="form-control"
                value={form.course}
                onChange={handleChange}
                placeholder="Auto-filled"
                readOnly={!!selectedSubjectData?.course}
              />
            </div>

            {/* Marks */}
            <div className="col-md-2">
              <label className="form-label fw-semibold">Marks</label>
              <input
                type="number"
                name="marks"
                className="form-control"
                value={form.marks}
                onChange={handleChange}
                min="0"
                max="100"
                placeholder="0-100"
                required
              />
            </div>

            {/* Grade preview */}
            <div className="col-md-1 d-flex flex-column justify-content-end">
              {form.marks && (
                <div className="text-center">
                  <span className={`badge ${gradeColor(getGrade(Number(form.marks)))}`}
                    style={{ fontSize: "14px", padding: "8px 12px" }}>
                    {getGrade(Number(form.marks))}
                  </span>
                </div>
              )}
            </div>

            {/* Submit */}
            <div className="col-md-1 d-flex flex-column justify-content-end">
              <button
                type="submit"
                className={`btn w-100 ${editId ? "btn-warning" : "btn-primary"}`}
              >
                {editId ? "Update" : "Add"}
              </button>
            </div>

          </div>

          {editId && (
            <button
              type="button"
              className="btn btn-secondary btn-sm mt-2"
              onClick={() => {
                setEditId(null);
                setForm({ studentId: "", subject: "", course: "", marks: "" });
              }}
            >
              Cancel
            </button>
          )}
        </form>
      </div>

      {/* ── FILTER ── */}
      <div className="d-flex gap-2 mb-3 align-items-center">
        <span className="fw-semibold" style={{ fontSize: "13px" }}>Filter:</span>
        <button
          className={`btn btn-sm ${!filterSubject ? "btn-primary" : "btn-outline-primary"}`}
          style={{ borderRadius: "20px" }}
          onClick={() => setFilterSubject("")}
        >
          All Subjects
        </button>
        {assignedSubjects.map((a) => {
          const name = a.subjectId?.name || a.subjectName;
          return (
            <button
              key={a._id}
              className={`btn btn-sm ${filterSubject === name ? "btn-primary" : "btn-outline-primary"}`}
              style={{ borderRadius: "20px" }}
              onClick={() => setFilterSubject(name)}
            >
              {name}
            </button>
          );
        })}
      </div>

      {/* ── TABLE ── */}
      <div className="card p-4 shadow-sm" style={{ borderRadius: "16px" }}>
        <h5 className="fw-bold mb-3">
          Grade Records
          <span className="badge bg-secondary ms-2">{filteredGrades.length}</span>
        </h5>

        <div className="table-responsive">
          <table className="table table-bordered align-middle">
            <thead className="table-light">
              <tr>
                <th>Student</th>
                <th>Subject</th>
                <th>Course</th>
                <th className="text-center">Marks</th>
                <th className="text-center">Grade</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredGrades.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center text-muted py-4">
                    No grade records found for your subjects
                  </td>
                </tr>
              ) : (
                filteredGrades.map((g) => (
                  <tr key={g._id}>
                    <td className="fw-semibold">
                      {g.studentId?.userId?.name || g.studentId?.fullName || g.studentId?.name || "N/A"}
                    </td>
                    <td>{g.subject || g.course}</td>
                    <td>{g.course || "—"}</td>
                    <td className="text-center fw-bold">{g.marks}</td>
                    <td className="text-center">
                      <span className={`badge ${gradeColor(g.grade)}`}>
                        {g.grade}
                      </span>
                    </td>
                    <td className="text-center">
                      <button
                        className="btn btn-warning btn-sm me-2"
                        onClick={() => handleEdit(g)}
                      >
                        ✏️ Edit
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(g._id)}
                      >
                        🗑 Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Grade;