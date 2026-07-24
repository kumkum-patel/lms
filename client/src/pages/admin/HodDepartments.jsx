import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Container, Card, Table, Form, Button, Row, Col, Badge, Modal } from "react-bootstrap";
import { FaPlus, FaBuilding, FaEdit, FaToggleOn, FaToggleOff, FaUserTie } from "react-icons/fa";

const HOD_API = "http://localhost:5000/api/hod";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export default function HodDepartments() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: "", departmentCode: "", description: "" });

  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${HOD_API}/departments`, authHeader());
      setDepartments(res.data.departments || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load departments");
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ name: "", departmentCode: "", description: "" });
    setShowModal(true);
  };

  const openEditModal = (dept) => {
    setEditingId(dept._id);
    setForm({
      name: dept.name || "",
      departmentCode: dept.departmentCode || "",
      description: dept.description || "",
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Department name is required");
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await axios.put(`${HOD_API}/departments/${editingId}`, form, authHeader());
        toast.success("Department updated");
      } else {
        await axios.post(`${HOD_API}/departments`, form, authHeader());
        toast.success("Department created");
      }
      setShowModal(false);
      fetchDepartments();
    } catch (err) {
      toast.error(err.response?.data?.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (dept) => {
    const newStatus = dept.status === "active" ? "inactive" : "active";
    try {
      await axios.put(`${HOD_API}/departments/${dept._id}/status`, { status: newStatus }, authHeader());
      toast.success(`Marked ${newStatus}`);
      fetchDepartments();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update status");
    }
  };

  return (
    <Container fluid className="py-4">
      <Row className="align-items-center mb-4">
        <Col>
          <h3 className="fw-bold mb-0"><FaBuilding className="me-2 text-primary" />Departments</h3>
          <p className="text-muted mb-0">Manage academic departments used across the HOD module</p>
        </Col>
        <Col xs="auto">
          <Button onClick={openCreateModal}>
            <FaPlus className="me-2" />Add Department
          </Button>
        </Col>
      </Row>

      <Card className="border-0 shadow-sm">
        <Card.Body>
          {loading ? (
            <p className="text-muted mb-0">Loading departments...</p>
          ) : departments.length === 0 ? (
            <p className="text-muted mb-0">No departments yet. Click "Add Department" to create one.</p>
          ) : (
            <Table responsive hover className="align-middle">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Code</th>
                  <th>Description</th>
                  <th>Current HOD(s)</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((dept) => (
                  <tr key={dept._id}>
                    <td className="fw-semibold">{dept.name}</td>
                    <td>{dept.departmentCode || <span className="text-muted">—</span>}</td>
                    <td className="text-muted" style={{ maxWidth: 260 }}>
                      {dept.description || "—"}
                    </td>
                    <td>
                      {dept.hods && dept.hods.length > 0 ? (
                        dept.hods.map((h) => (
                          <div key={h.facultyId} className="small">
                            <FaUserTie className="me-1 text-secondary" />
                            {h.name}
                          </div>
                        ))
                      ) : (
                        <span className="text-muted small">Unassigned</span>
                      )}
                    </td>
                    <td>
                      <Badge bg={dept.status === "active" ? "success" : "secondary"}>
                        {dept.status || "active"}
                      </Badge>
                    </td>
                    <td className="text-end">
                      <Button size="sm" variant="outline-primary" className="me-2" onClick={() => openEditModal(dept)}>
                        <FaEdit />
                      </Button>
                      <Button
                        size="sm"
                        variant={dept.status === "active" ? "outline-secondary" : "outline-success"}
                        onClick={() => toggleStatus(dept)}
                        title={dept.status === "active" ? "Deactivate" : "Activate"}
                      >
                        {dept.status === "active" ? <FaToggleOff /> : <FaToggleOn />}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>{editingId ? "Edit Department" : "Add Department"}</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Department Name *</Form.Label>
              <Form.Control
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. MSc Computer Science"
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Department Code</Form.Label>
              <Form.Control
                value={form.departmentCode}
                onChange={(e) => setForm({ ...form, departmentCode: e.target.value })}
                placeholder="e.g. MSCCS"
              />
            </Form.Group>
            <Form.Group className="mb-2">
              <Form.Label>Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Optional short description"
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="light" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Save Changes" : "Create Department"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}
