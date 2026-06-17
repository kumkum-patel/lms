import React, { useEffect, useState } from "react";
import axios from "axios";
import { Container, Table, Card, Button, Form } from "react-bootstrap";
import { useParams, useNavigate } from "react-router-dom";

export default function DepartmentStudentList() {
  const { dept } = useParams();
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [editId,   setEditId]   = useState(null);
  const [editData, setEditData] = useState({});
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    fetchStudents();
  }, [dept]);

  // ── Fetch ─────────────────────────────────────────────────
  const fetchStudents = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res   = await axios.get("http://localhost:5000/api/students/all", {
        headers: { Authorization: `Bearer ${token}` },
      });

      // New API returns { success, students: [...] }
      // Each item: { _id, rollNo, course, year, phone, ..., userId: { name, email } }
      const all      = res.data.students || res.data || [];
      const filtered = all.filter((s) => s.course === dept);
      setStudents(filtered);
    } catch (err) {
      console.error("Fetch students error:", err);
      alert("Failed to load student list");
    } finally {
      setLoading(false);
    }
  };

  // ── Edit ──────────────────────────────────────────────────
  const handleEdit = (s) => {
    setEditId(s._id);
    setEditData({
      // profile fields
      rollNo:        s.rollNo        || "",
      phone:         s.phone         || "",
      course:        s.course        || "",
      year:          s.year          || "",
      address:       s.address       || "",
      admissionDate: s.admissionDate || "",
      // user fields (from populated userId)
      name:  s.userId?.name  || "",
      email: s.userId?.email || "",
    });
  };

  const handleChange = (e) => {
    setEditData({ ...editData, [e.target.name]: e.target.value });
  };

  // ── Save Update ───────────────────────────────────────────
  const handleSave = async () => {
    try {
      const token = localStorage.getItem("token");

      await axios.put(
        `http://localhost:5000/api/students/update/${editId}`,
        editData,   // includes name, email + profile fields
        { headers: { Authorization: `Bearer ${token}` } }
      );

      alert("Student Updated Successfully ✅");
      setEditId(null);
      fetchStudents();
    } catch (err) {
      console.error("Update error:", err);
      alert(err.response?.data?.message || "Update Failed");
    }
  };

  // ── Delete ────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this student? This cannot be undone.")) return;
    try {
      const token = localStorage.getItem("token");

      await axios.delete(
        `http://localhost:5000/api/students/delete/${id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      alert("Student Deleted Successfully ✅");
      fetchStudents();
    } catch (err) {
      console.error("Delete error:", err);
      alert(err.response?.data?.message || "Delete Failed");
    }
  };

  // ── Helpers ───────────────────────────────────────────────
  const getName  = (s) => s.userId?.name  || "—";
  const getEmail = (s) => s.userId?.email || "—";

  return (
    <div style={{ background: "#f5f7fb", minHeight: "100vh", paddingTop: "30px" }}>
      <Container>

        <button
          className="btn d-flex align-items-center gap-2 shadow-sm mb-4"
          style={{
            background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
            color: "white", border: "none", borderRadius: "12px",
            padding: "10px 18px", fontWeight: "500",
          }}
          onClick={() => navigate("/admin/view-student")}
        >
          ← Back to Students
        </button>

        <Card className="shadow border-0 p-4" style={{ borderRadius: "18px" }}>
          <h2 className="text-center fw-bold mb-4">{dept} Students</h2>

          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" />
              <p className="mt-2 text-muted">Loading students...</p>
            </div>
          ) : students.length === 0 ? (
            <p className="text-center text-muted py-4">
              No students found for <strong>{dept}</strong>
            </p>
          ) : (
            <Table bordered hover responsive className="align-middle">
              <thead style={{ background: "#eef2ff" }}>
                <tr className="text-center">
                  <th>Roll No</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Mobile</th>
                  <th>Course</th>
                  <th>Year</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {students.map((s) => (
                  <tr key={s._id} className="text-center">

                    <td>
                      {editId === s._id ? (
                        <Form.Control name="rollNo" value={editData.rollNo} onChange={handleChange} />
                      ) : (
                        s.rollNo || "—"
                      )}
                    </td>

                    {/* name lives on userId in new schema */}
                    <td>
                      {editId === s._id ? (
                        <Form.Control name="name" value={editData.name} onChange={handleChange} />
                      ) : (
                        getName(s)
                      )}
                    </td>

                    {/* email lives on userId in new schema */}
                    <td>
                      {editId === s._id ? (
                        <Form.Control name="email" value={editData.email} onChange={handleChange} />
                      ) : (
                        getEmail(s)
                      )}
                    </td>

                    <td>
                      {editId === s._id ? (
                        <Form.Control name="phone" value={editData.phone} onChange={handleChange} />
                      ) : (
                        s.phone || "—"
                      )}
                    </td>

                    <td>{s.course || "—"}</td>
                    <td>{s.year   || "—"}</td>

                    <td>
                      {editId === s._id ? (
                        <div className="d-flex gap-1 justify-content-center">
                          <Button variant="success" size="sm" onClick={handleSave}>
                            💾 Save
                          </Button>
                          <Button variant="secondary" size="sm" onClick={() => setEditId(null)}>
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <div className="d-flex gap-1 justify-content-center">
                          <Button variant="primary" size="sm" onClick={() => handleEdit(s)}>
                            ✏️ Edit
                          </Button>
                          <Button variant="danger" size="sm" onClick={() => handleDelete(s._id)}>
                            🗑 Delete
                          </Button>
                        </div>
                      )}
                    </td>

                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </Container>
    </div>
  );
}