import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Container, Card, Table, Form, Button, Row, Col, Modal, Pagination } from "react-bootstrap";
import { FaPlus, FaEdit, FaTrash, FaSchool } from "react-icons/fa";

const CLASSROOM_API = "http://localhost:5000/api/classroom-allocations";
const COURSE_API = "http://localhost:5000/api/course";
const HOD_API = "http://localhost:5000/api/hod";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const EMPTY_FORM = {
  examType: "", departmentId: "", yearId: "", semesterId: "", section: "",
  classroomNumber: "", building: "", floor: "", seatNumbers: "",
  invigilator: "", remarks: "", examDate: "", examTime: "",
};

export default function ManageClassroomAllocation() {
  const [departments, setDepartments] = useState([]);
  const [years, setYears] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [teachers, setTeachers] = useState([]);

  const [allocations, setAllocations] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchDepartments();
    fetchTeachers();
  }, []);

  useEffect(() => {
    fetchAllocations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const fetchDepartments = async () => {
    try {
      const res = await axios.get(`${COURSE_API}/departments`);
      setDepartments(res.data || []);
    } catch {
      toast.error("Failed to load departments");
    }
  };

  const fetchTeachers = async () => {
    try {
      // Reuses the HOD-assignment teacher list endpoint — it's just a
      // faculty directory with name/email, no HOD-specific data used here.
      const res = await axios.get(`${HOD_API}/eligible-teachers`, authHeader());
      setTeachers(res.data.faculty || []);
    } catch {
      toast.error("Failed to load teachers");
    }
  };

  const fetchYears = async (deptId) => {
    if (!deptId) return setYears([]);
    try {
      const res = await axios.get(`${COURSE_API}/years/${deptId}`);
      setYears(res.data || []);
    } catch {
      toast.error("Failed to load years");
    }
  };

  const fetchSemesters = async (yearId) => {
    if (!yearId) return setSemesters([]);
    try {
      const res = await axios.get(`${COURSE_API}/semesters/${yearId}`);
      setSemesters(res.data || []);
    } catch {
      toast.error("Failed to load semesters");
    }
  };

  const fetchAllocations = async () => {
    setLoading(true);
    try {
      const res = await axios.get(CLASSROOM_API, { ...authHeader(), params: { page, limit: 15 } });
      setAllocations(res.data.allocations || []);
      setPagination(res.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load allocations");
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setYears([]);
    setSemesters([]);
    setShowModal(true);
  };

  const openEditModal = (a) => {
    setEditingId(a._id);
    setForm({
      examType: a.examType || "",
      departmentId: a.departmentId?._id || "",
      yearId: "",
      semesterId: a.semesterId?._id || "",
      section: a.section || "",
      classroomNumber: a.classroomNumber || "",
      building: a.building || "",
      floor: a.floor || "",
      seatNumbers: a.seatNumbers || "",
      invigilator: a.invigilator?._id || "",
      remarks: a.remarks || "",
      examDate: a.examDate ? a.examDate.slice(0, 10) : "",
      examTime: a.examTime || "",
    });
    if (a.departmentId?._id) fetchYears(a.departmentId._id);
    setShowModal(true);
  };

  const handleDeptChange = (deptId) => {
    setForm((f) => ({ ...f, departmentId: deptId, yearId: "", semesterId: "" }));
    setSemesters([]);
    fetchYears(deptId);
  };

  const handleYearChange = (yearId) => {
    setForm((f) => ({ ...f, yearId, semesterId: "" }));
    fetchSemesters(yearId);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.examType.trim() || !form.departmentId || !form.semesterId || !form.classroomNumber.trim() || !form.examDate) {
      return toast.error("Exam type, department, semester, classroom number, and exam date are required");
    }

    setSaving(true);
    try {
      const payload = { ...form };
      delete payload.yearId;

      if (editingId) {
        await axios.put(`${CLASSROOM_API}/${editingId}`, payload, authHeader());
        toast.success("Allocation updated");
      } else {
        await axios.post(CLASSROOM_API, payload, authHeader());
        toast.success("Allocation created");
      }
      setShowModal(false);
      fetchAllocations();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save allocation");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this classroom allocation?")) return;
    try {
      await axios.delete(`${CLASSROOM_API}/${id}`, authHeader());
      toast.success("Allocation deleted");
      fetchAllocations();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete");
    }
  };

  return (
    <Container fluid className="py-4">
      <Row className="align-items-center mb-4">
        <Col>
          <h3 className="fw-bold mb-0"><FaSchool className="me-2 text-primary" />Classroom Allocation</h3>
          <p className="text-muted mb-0">Assign exam rooms, invigilators, and timing per department/semester</p>
        </Col>
        <Col xs="auto">
          <Button onClick={openCreateModal}><FaPlus className="me-2" />Add Allocation</Button>
        </Col>
      </Row>

      <Card className="border-0 shadow-sm">
        <Card.Body>
          {loading ? (
            <p className="text-muted mb-0">Loading...</p>
          ) : allocations.length === 0 ? (
            <p className="text-muted mb-0">No classroom allocations yet.</p>
          ) : (
            <>
              <Table responsive hover className="align-middle">
                <thead>
                  <tr>
                    <th>Exam</th>
                    <th>Department / Semester</th>
                    <th>Room</th>
                    <th>Building / Floor</th>
                    <th>Date / Time</th>
                    <th>Invigilator</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {allocations.map((a) => (
                    <tr key={a._id}>
                      <td className="fw-semibold">{a.examType}</td>
                      <td>
                        {a.departmentId?.name} {a.semesterId?.name ? `· ${a.semesterId.name}` : ""}
                        {a.section && ` · Div ${a.section}`}
                      </td>
                      <td>{a.classroomNumber}</td>
                      <td>{[a.building, a.floor].filter(Boolean).join(" · ") || "—"}</td>
                      <td className="small">
                        {new Date(a.examDate).toLocaleDateString()}
                        {a.examTime && <div className="text-muted">{a.examTime}</div>}
                      </td>
                      <td>{a.invigilator?.userId?.name || <span className="text-muted">Unassigned</span>}</td>
                      <td className="text-end">
                        <Button size="sm" variant="outline-primary" className="me-2" onClick={() => openEditModal(a)}>
                          <FaEdit />
                        </Button>
                        <Button size="sm" variant="outline-danger" onClick={() => handleDelete(a._id)}>
                          <FaTrash />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>

              {pagination.pages > 1 && (
                <Pagination className="justify-content-end mb-0">
                  {Array.from({ length: pagination.pages }, (_, i) => (
                    <Pagination.Item key={i + 1} active={i + 1 === page} onClick={() => setPage(i + 1)}>
                      {i + 1}
                    </Pagination.Item>
                  ))}
                </Pagination>
              )}
            </>
          )}
        </Card.Body>
      </Card>

      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title>{editingId ? "Edit" : "Add"} Classroom Allocation</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body>
            <Row className="g-3">
              <Col md={6}>
                <Form.Label>Exam Type *</Form.Label>
                <Form.Control
                  value={form.examType}
                  onChange={(e) => setForm({ ...form, examType: e.target.value })}
                  placeholder="e.g. Prelim Exam"
                  required
                />
              </Col>
              <Col md={6}>
                <Form.Label>Department *</Form.Label>
                <Form.Select value={form.departmentId} onChange={(e) => handleDeptChange(e.target.value)} required>
                  <option value="">Select department</option>
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>{d.name}</option>
                  ))}
                </Form.Select>
              </Col>

              <Col md={4}>
                <Form.Label>Year</Form.Label>
                <Form.Select value={form.yearId} onChange={(e) => handleYearChange(e.target.value)} disabled={!form.departmentId}>
                  <option value="">Select year</option>
                  {years.map((y) => (
                    <option key={y._id} value={y._id}>{y.name}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>Semester *</Form.Label>
                <Form.Select
                  value={form.semesterId}
                  onChange={(e) => setForm({ ...form, semesterId: e.target.value })}
                  disabled={!form.yearId && !form.semesterId}
                  required
                >
                  <option value="">Select semester</option>
                  {semesters.map((s) => (
                    <option key={s._id} value={s._id}>{s.name}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>Division (optional)</Form.Label>
                <Form.Control
                  value={form.section}
                  onChange={(e) => setForm({ ...form, section: e.target.value })}
                  placeholder="e.g. A"
                />
              </Col>

              <Col md={4}>
                <Form.Label>Classroom Number *</Form.Label>
                <Form.Control
                  value={form.classroomNumber}
                  onChange={(e) => setForm({ ...form, classroomNumber: e.target.value })}
                  required
                />
              </Col>
              <Col md={4}>
                <Form.Label>Building</Form.Label>
                <Form.Control value={form.building} onChange={(e) => setForm({ ...form, building: e.target.value })} />
              </Col>
              <Col md={4}>
                <Form.Label>Floor</Form.Label>
                <Form.Control value={form.floor} onChange={(e) => setForm({ ...form, floor: e.target.value })} />
              </Col>

              <Col md={4}>
                <Form.Label>Seat Numbers</Form.Label>
                <Form.Control
                  value={form.seatNumbers}
                  onChange={(e) => setForm({ ...form, seatNumbers: e.target.value })}
                  placeholder="e.g. 1-40"
                />
              </Col>
              <Col md={4}>
                <Form.Label>Invigilator</Form.Label>
                <Form.Select value={form.invigilator} onChange={(e) => setForm({ ...form, invigilator: e.target.value })}>
                  <option value="">Unassigned</option>
                  {teachers.map((t) => (
                    <option key={t._id} value={t._id}>{t.userId?.name}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>Exam Date *</Form.Label>
                <Form.Control
                  type="date"
                  value={form.examDate}
                  onChange={(e) => setForm({ ...form, examDate: e.target.value })}
                  required
                />
              </Col>

              <Col md={6}>
                <Form.Label>Exam Time</Form.Label>
                <Form.Control
                  value={form.examTime}
                  onChange={(e) => setForm({ ...form, examTime: e.target.value })}
                  placeholder="e.g. 10:00 AM - 1:00 PM"
                />
              </Col>
              <Col md={6}>
                <Form.Label>Remarks</Form.Label>
                <Form.Control value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="light" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Save Changes" : "Create"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}
