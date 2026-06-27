import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaUserGraduate, FaTimes, FaPlus, FaSearch } from "react-icons/fa";

const API = "http://localhost:5000/api";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

/**
 * AssignStudentsToClass
 *
 * Lets an admin:
 *  1. Pick a Class from the dropdown.
 *  2. See which students are already assigned to that class.
 *  3. Assign an unassigned student to the selected class.
 *  4. Remove a student from the class (clears classRef).
 *
 * This is the missing link that makes PTM notifications work —
 * every student must have a classRef before a PTM can find them.
 */
export default function AssignStudentsToClass() {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");

  // Students already in this class
  const [enrolled, setEnrolled] = useState([]);
  // All students (for the "add" search)
  const [allStudents, setAllStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const [loadingEnrolled, setLoadingEnrolled] = useState(false);
  const [loadingAll, setLoadingAll] = useState(false);
  const [working, setWorking] = useState(false); // assign / remove in progress

  // ── Fetch all classes on mount ────────────────────────────
  useEffect(() => {
    axios
      .get(`${API}/classes`, authHeader())
      .then((res) => setClasses(res.data.classes || []))
      .catch(() => toast.error("Failed to load classes"));
  }, []);

  // ── When a class is selected, fetch its enrolled students ─
  useEffect(() => {
    if (!selectedClass) {
      setEnrolled([]);
      return;
    }
    setLoadingEnrolled(true);
    axios
      .get(`${API}/classes/${selectedClass}/students`, authHeader())
      .then((res) => setEnrolled(res.data.students || []))
      .catch(() => toast.error("Failed to load enrolled students"))
      .finally(() => setLoadingEnrolled(false));
  }, [selectedClass]);

  // ── Load the full student list once (for the "add" panel) ─
  useEffect(() => {
    setLoadingAll(true);
    axios
      .get(`${API}/students/all`, authHeader())
      .then((res) => setAllStudents(res.data.students || []))
      .catch(() => toast.error("Failed to load student list"))
      .finally(() => setLoadingAll(false));
  }, []);

  // ── Helpers ───────────────────────────────────────────────
  const enrolledIds = new Set(enrolled.map((s) => s._id));

  const filteredUnassigned = allStudents.filter((s) => {
    // Not already in this class
    if (enrolledIds.has(s._id)) return false;
    // Search by name or email
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      s.userId?.name?.toLowerCase().includes(q) ||
      s.userId?.email?.toLowerCase().includes(q)
    );
  });

  const handleAssign = async (studentId) => {
    if (!selectedClass) return;
    setWorking(true);
    try {
      await axios.post(
        `${API}/students/assign-class/${studentId}`,
        { classId: selectedClass },
        authHeader()
      );
      toast.success("Student assigned to class ✓");
      // Refresh enrolled list
      const res = await axios.get(
        `${API}/classes/${selectedClass}/students`,
        authHeader()
      );
      setEnrolled(res.data.students || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to assign student");
    } finally {
      setWorking(false);
    }
  };

  const handleRemove = async (studentId) => {
    setWorking(true);
    try {
      await axios.delete(
        `${API}/students/remove-class/${studentId}`,
        authHeader()
      );
      toast.success("Student removed from class");
      setEnrolled((prev) => prev.filter((s) => s._id !== studentId));
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to remove student");
    } finally {
      setWorking(false);
    }
  };

  // ── Render ────────────────────────────────────────────────
  return (
    <div style={{ background: "#f5f7fb", minHeight: "100vh", padding: "32px 24px" }}>
      <div className="container-fluid" style={{ maxWidth: 1100 }}>

        {/* Header */}
        <div className="mb-4">
          <h2 className="fw-bold text-primary mb-1">Assign Students to Class</h2>
          <p className="text-muted small mb-0">
            Students must be assigned to a class before PTM notifications will reach their parents.
          </p>
        </div>

        {/* Class selector */}
        <div className="card border-0 shadow-sm p-4 mb-4" style={{ borderRadius: 16 }}>
          <label className="form-label fw-semibold">Select Class</label>
          <select
            className="form-select"
            style={{ maxWidth: 420 }}
            value={selectedClass}
            onChange={(e) => { setSelectedClass(e.target.value); setSearchTerm(""); }}
          >
            <option value="">— choose a class —</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
        </div>

        {selectedClass && (
          <div className="row g-4">

            {/* LEFT: Enrolled students */}
            <div className="col-lg-5">
              <div className="card border-0 shadow-sm p-4 h-100" style={{ borderRadius: 16 }}>
                <h5 className="fw-bold mb-3">
                  <FaUserGraduate className="me-2 text-success" />
                  Enrolled ({enrolled.length})
                </h5>

                {loadingEnrolled ? (
                  <p className="text-muted small">Loading…</p>
                ) : enrolled.length === 0 ? (
                  <p className="text-muted small">No students assigned yet.</p>
                ) : (
                  <ul className="list-group list-group-flush">
                    {enrolled.map((s) => (
                      <li
                        key={s._id}
                        className="list-group-item d-flex justify-content-between align-items-center px-0"
                      >
                        <div>
                          <div className="fw-medium small">{s.userId?.name || "—"}</div>
                          <div className="text-muted" style={{ fontSize: 12 }}>{s.userId?.email}</div>
                          {s.parent?.email && (
                            <div className="text-success" style={{ fontSize: 11 }}>
                              Parent: {s.parent.email}
                            </div>
                          )}
                          {!s.parent?.email && (
                            <div className="text-warning" style={{ fontSize: 11 }}>
                              No parent email on file
                            </div>
                          )}
                        </div>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          disabled={working}
                          onClick={() => handleRemove(s._id)}
                          title="Remove from class"
                        >
                          <FaTimes />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* RIGHT: Add students */}
            <div className="col-lg-7">
              <div className="card border-0 shadow-sm p-4" style={{ borderRadius: 16 }}>
                <h5 className="fw-bold mb-3">
                  <FaPlus className="me-2 text-primary" />
                  Add Students
                </h5>

                <div className="input-group mb-3">
                  <span className="input-group-text bg-white">
                    <FaSearch className="text-muted" />
                  </span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search by name or email…"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>

                {loadingAll ? (
                  <p className="text-muted small">Loading students…</p>
                ) : filteredUnassigned.length === 0 ? (
                  <p className="text-muted small">
                    {searchTerm ? "No matching unassigned students found." : "All students are already enrolled in this class."}
                  </p>
                ) : (
                  <div style={{ maxHeight: 420, overflowY: "auto" }}>
                    <ul className="list-group list-group-flush">
                      {filteredUnassigned.map((s) => (
                        <li
                          key={s._id}
                          className="list-group-item d-flex justify-content-between align-items-center px-0"
                        >
                          <div>
                            <div className="fw-medium small">{s.userId?.name || "—"}</div>
                            <div className="text-muted" style={{ fontSize: 12 }}>{s.userId?.email}</div>
                            <div className="text-muted" style={{ fontSize: 11 }}>
                              Course: {s.course || "—"}
                              {s.classRef ? (
                                <span className="ms-2 badge bg-secondary" style={{ fontSize: 10 }}>
                                  in another class
                                </span>
                              ) : null}
                            </div>
                          </div>
                          <button
                            className="btn btn-sm text-white"
                            style={{
                              background: "linear-gradient(135deg,#3b82f6,#9333ea)",
                              borderRadius: 8,
                              whiteSpace: "nowrap",
                            }}
                            disabled={working}
                            onClick={() => handleAssign(s._id)}
                          >
                            <FaPlus className="me-1" /> Assign
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

          </div>
        )}

        {/* Hint when nothing is selected */}
        {!selectedClass && (
          <div
            className="text-center text-muted py-5"
            style={{ border: "2px dashed #ddd", borderRadius: 16 }}
          >
            <FaUserGraduate size={40} className="mb-3 text-secondary" />
            <p className="mb-0">Select a class above to manage its student roster.</p>
          </div>
        )}

      </div>
    </div>
  );
}