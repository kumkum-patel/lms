import React, { useEffect, useState } from "react";
import axios from "axios";
import { Container, Table, Card, Button, Form } from "react-bootstrap";
import { useParams, useNavigate } from "react-router-dom";

export default function DepartmentFacultyList() {
  const { dept } = useParams();
  const navigate = useNavigate();

  const [faculty,  setFaculty]  = useState([]);
  const [editId,   setEditId]   = useState(null);
  const [editData, setEditData] = useState({});
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    fetchFaculty();
  }, [dept]);

  // ── Fetch ─────────────────────────────────────────────────
  const fetchFaculty = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res   = await axios.get("http://localhost:5000/api/faculty/all", {
        headers: { Authorization: `Bearer ${token}` },
      });

      // New API returns { success, faculty: [...] }
      // Each item: { _id, department, phone, teacherId, ..., userId: { name, email } }
      const all      = res.data.faculty || res.data || [];
      const filtered = all.filter((f) => f.department === dept);
      setFaculty(filtered);
    } catch (err) {
      console.error("Fetch faculty error:", err);
      alert("Failed to load faculty list");
    } finally {
      setLoading(false);
    }
  };

  // ── Edit ──────────────────────────────────────────────────
  const handleEdit = (f) => {
    setEditId(f._id);
    setEditData({
      // profile fields
      teacherId:        f.teacherId        || "",
      phone:            f.phone            || "",
      qualification:    f.qualification    || "",
      experience:       f.experience       || "",
      joiningDate:      f.joiningDate      || "",
      department:       f.department       || "",
      currentAddress:   f.currentAddress   || "",
      permanentAddress: f.permanentAddress || "",
      // user fields (from populated userId)
      name:  f.userId?.name  || "",
      email: f.userId?.email || "",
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
        `http://localhost:5000/api/faculty/update/${editId}`,
        editData,   // includes name, email + profile fields
        { headers: { Authorization: `Bearer ${token}` } }
      );

      alert("Faculty Updated Successfully ✅");
      setEditId(null);
      fetchFaculty();
    } catch (err) {
      console.error("Update error:", err);
      alert(err.response?.data?.message || "Update Failed");
    }
  };

  // ── Delete ────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this faculty member? This cannot be undone.")) return;
    try {
      const token = localStorage.getItem("token");

      await axios.delete(
        `http://localhost:5000/api/faculty/delete/${id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      alert("Faculty Deleted Successfully ✅");
      fetchFaculty();
    } catch (err) {
      console.error("Delete error:", err);
      alert(err.response?.data?.message || "Delete Failed");
    }
  };

  // ── Helpers ───────────────────────────────────────────────
  // name and email now live on userId (populated User document)
  const getName  = (f) => f.userId?.name  || "—";
  const getEmail = (f) => f.userId?.email || "—";

  const formatDate = (d) => {
    if (!d) return "—";
    try { return new Date(d).toLocaleDateString(); }
    catch { return d; }
  };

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
          onClick={() => navigate("/admin/view-faculty")}
        >
          ← Back to Manage Faculty
        </button>

        <Card className="shadow border-0 p-4" style={{ borderRadius: "18px" }}>
          <h2 className="text-center fw-bold mb-4">{dept} Faculty List</h2>

          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" />
              <p className="mt-2 text-muted">Loading faculty...</p>
            </div>
          ) : faculty.length === 0 ? (
            <p className="text-center text-muted py-4">
              No faculty found for <strong>{dept}</strong>
            </p>
          ) : (
            <Table bordered hover responsive className="align-middle">
              <thead style={{ background: "#eef2ff" }}>
                <tr className="text-center">
                  <th>Teacher ID</th>
                  <th>Full Name</th>
                  <th>Email</th>
                  <th>Mobile</th>
                  <th>Qualification</th>
                  <th>Experience</th>
                  <th>Joining Date</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {faculty.map((f) => (
                  <tr key={f._id} className="text-center">

                    <td>
                      {editId === f._id ? (
                        <Form.Control name="teacherId" value={editData.teacherId} onChange={handleChange} />
                      ) : (
                        f.teacherId || "—"
                      )}
                    </td>

                    {/* name lives on userId in new schema */}
                    <td>
                      {editId === f._id ? (
                        <Form.Control name="name" value={editData.name} onChange={handleChange} />
                      ) : (
                        getName(f)
                      )}
                    </td>

                    {/* email lives on userId in new schema */}
                    <td>
                      {editId === f._id ? (
                        <Form.Control name="email" value={editData.email} onChange={handleChange} />
                      ) : (
                        getEmail(f)
                      )}
                    </td>

                    <td>
                      {editId === f._id ? (
                        <Form.Control name="phone" value={editData.phone} onChange={handleChange} />
                      ) : (
                        f.phone || "—"
                      )}
                    </td>

                    <td>
                      {editId === f._id ? (
                        <Form.Control name="qualification" value={editData.qualification} onChange={handleChange} />
                      ) : (
                        f.qualification || "—"
                      )}
                    </td>

                    <td>
                      {editId === f._id ? (
                        <Form.Control name="experience" value={editData.experience} onChange={handleChange} />
                      ) : (
                        f.experience || "—"
                      )}
                    </td>

                    <td>
                      {editId === f._id ? (
                        <Form.Control
                          type="date"
                          name="joiningDate"
                          value={editData.joiningDate?.substring(0, 10)}
                          onChange={handleChange}
                        />
                      ) : (
                        formatDate(f.joiningDate)
                      )}
                    </td>

                    <td>
                      {editId === f._id ? (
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
                          <Button variant="primary" size="sm" onClick={() => handleEdit(f)}>
                            ✏️ Edit
                          </Button>
                          <Button variant="danger" size="sm" onClick={() => handleDelete(f._id)}>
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