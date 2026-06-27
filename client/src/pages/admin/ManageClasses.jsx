import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaPlus, FaUserTie } from "react-icons/fa";

const SUBJECT_ASSIGN_API = "http://localhost:5000/api/subject-assign";
const CLASSES_API = "http://localhost:5000/api/classes";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export default function ManageClasses() {
  const [courses, setCourses] = useState([]);
  const [years, setYears] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [faculty, setFaculty] = useState([]);

  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("");
  const [section, setSection] = useState("A");
  const [academicYear, setAcademicYear] = useState("2025-26");
  const [selectedTeacher, setSelectedTeacher] = useState("");
  const [className, setClassName] = useState("");
  const [saving, setSaving] = useState(false);

  const [classes, setClasses] = useState([]);
  const [loadingClasses, setLoadingClasses] = useState(true);

  useEffect(() => {
    fetchCourses();
    fetchFaculty();
    fetchClasses();
  }, []);

  const fetchCourses = async () => {
    try {
      const res = await axios.get(`${SUBJECT_ASSIGN_API}/courses`);
      setCourses(res.data.courses || []);
    } catch (err) {
      toast.error("Failed to load departments");
    }
  };

  const fetchYears = async (deptId) => {
    setYears([]); setSemesters([]);
    setSelectedYear(""); setSelectedSemester("");
    if (!deptId) return;
    try {
      const res = await axios.get(`${SUBJECT_ASSIGN_API}/years/${deptId}`);
      setYears(res.data.years || []);
    } catch (err) {
      toast.error("Failed to load years");
    }
  };

  const fetchSemesters = async (yearId) => {
    setSemesters([]);
    setSelectedSemester("");
    if (!yearId) return;
    try {
      const res = await axios.get(`${SUBJECT_ASSIGN_API}/semesters/${yearId}`);
      setSemesters(res.data.semesters || []);
    } catch (err) {
      toast.error("Failed to load semesters");
    }
  };

  const fetchFaculty = async () => {
    try {
      const res = await axios.get(`${SUBJECT_ASSIGN_API}/faculty`);
      setFaculty(res.data.faculty || []);
    } catch (err) {
      toast.error("Failed to load faculty list");
    }
  };

  const fetchClasses = async () => {
    setLoadingClasses(true);
    try {
      const res = await axios.get(CLASSES_API, authHeader());
      setClasses(res.data.classes || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load classes");
    } finally {
      setLoadingClasses(false);
    }
  };

  const handleCreateClass = async (e) => {
    e.preventDefault();
    if (!className.trim() || !selectedCourse || !selectedYear || !selectedSemester) {
      toast.error("Fill in class name, department, year, and semester");
      return;
    }

    setSaving(true);
    try {
      await axios.post(
        CLASSES_API,
        {
          name: className.trim(),
          department: selectedCourse,
          year: selectedYear,
          semester: selectedSemester,
          section,
          academicYear,
          classTeacher: selectedTeacher || undefined,
        },
        authHeader()
      );
      toast.success("Class created successfully");
      setClassName("");
      setSelectedTeacher("");
      fetchClasses();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create class");
    } finally {
      setSaving(false);
    }
  };

  const handleAssignTeacher = async (classId, teacherId) => {
    try {
      await axios.put(`${CLASSES_API}/${classId}`, { classTeacher: teacherId }, authHeader());
      toast.success("Class teacher updated");
      fetchClasses();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update class teacher");
    }
  };

  return (
    <div className="container-fluid py-4">
      <h3 className="fw-bold mb-1">Manage Classes</h3>
      <p className="text-muted mb-4">
        Create classes and assign a Class Teacher — required before Marks Upload or Report Cards can be used.
      </p>

      <div className="card p-4 mb-4" style={{ borderRadius: "14px" }}>
        <h5 className="fw-bold mb-3"><FaPlus className="me-2" />Create New Class</h5>
        <form onSubmit={handleCreateClass}>
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label small fw-medium">Class Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. BCA Year 2 Sem 3 - A"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
              />
            </div>

            <div className="col-md-4">
              <label className="form-label small fw-medium">Department</label>
              <select
                className="form-select"
                value={selectedCourse}
                onChange={(e) => { setSelectedCourse(e.target.value); fetchYears(e.target.value); }}
              >
                <option value="">Select department</option>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="col-md-4">
              <label className="form-label small fw-medium">Year</label>
              <select
                className="form-select"
                value={selectedYear}
                onChange={(e) => { setSelectedYear(e.target.value); fetchSemesters(e.target.value); }}
                disabled={!selectedCourse}
              >
                <option value="">Select year</option>
                {years.map((y) => (
                  <option key={y._id} value={y._id}>{y.name}</option>
                ))}
              </select>
            </div>

            <div className="col-md-3">
              <label className="form-label small fw-medium">Semester</label>
              <select
                className="form-select"
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                disabled={!selectedYear}
              >
                <option value="">Select semester</option>
                {semesters.map((s) => (
                  <option key={s._id} value={s._id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div className="col-md-2">
              <label className="form-label small fw-medium">Section</label>
              <input type="text" className="form-control" value={section} onChange={(e) => setSection(e.target.value)} />
            </div>

            <div className="col-md-3">
              <label className="form-label small fw-medium">Academic Year</label>
              <input type="text" className="form-control" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} />
            </div>

            <div className="col-md-4">
              <label className="form-label small fw-medium">Class Teacher (optional, can set later)</label>
              <select
                className="form-select"
                value={selectedTeacher}
                onChange={(e) => setSelectedTeacher(e.target.value)}
              >
                <option value="">Select faculty</option>
                {faculty.map((f) => (
                  <option key={f._id} value={f._id}>{f.userId?.name || f.name}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="btn text-white mt-4"
            style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "10px" }}
            disabled={saving}
          >
            {saving ? "Creating..." : "Create Class"}
          </button>
        </form>
      </div>

      <div className="card p-4" style={{ borderRadius: "14px" }}>
        <h5 className="fw-bold mb-3">Existing Classes</h5>
        {loadingClasses ? (
          <p className="text-muted small">Loading...</p>
        ) : classes.length === 0 ? (
          <p className="text-muted small">No classes created yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="table align-middle">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Department</th>
                  <th>Academic Year</th>
                  <th>Class Teacher</th>
                </tr>
              </thead>
              <tbody>
                {classes.map((c) => (
                  <tr key={c._id}>
                    <td className="fw-medium">{c.name}</td>
                    <td className="small">{c.department?.name || "-"}</td>
                    <td className="small">{c.academicYear || "-"}</td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        style={{ minWidth: "200px" }}
                        value={c.classTeacher?._id || ""}
                        onChange={(e) => handleAssignTeacher(c._id, e.target.value)}
                      >
                        <option value="">Not assigned</option>
                        {faculty.map((f) => (
                          <option key={f._id} value={f._id}>{f.userId?.name || f.name}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}