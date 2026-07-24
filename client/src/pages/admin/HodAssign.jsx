import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Container, Card, Table, Form, Button, Row, Col, Badge } from "react-bootstrap";
import { FaUserTie, FaTimes } from "react-icons/fa";

const HOD_API = "http://localhost:5000/api/hod";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export default function HodAssign() {
  const [departments, setDepartments] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedTeacher, setSelectedTeacher] = useState("");
  const [selectedDepartments, setSelectedDepartments] = useState([]);
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [deptRes, teacherRes, assignRes] = await Promise.all([
        axios.get(`${HOD_API}/departments`, authHeader()),
        axios.get(`${HOD_API}/eligible-teachers`, authHeader()),
        axios.get(`${HOD_API}/assignments`, authHeader()),
      ]);
      setDepartments(deptRes.data.departments || []);
      setTeachers(teacherRes.data.faculty || []);
      setAssignments(assignRes.data.hods || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const toggleDepartment = (deptId) => {
    setSelectedDepartments((prev) =>
      prev.includes(deptId) ? prev.filter((id) => id !== deptId) : [...prev, deptId]
    );
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedTeacher) {
      toast.error("Please select a teacher");
      return;
    }
    if (selectedDepartments.length === 0) {
      toast.error("Please select at least one department");
      return;
    }

    setAssigning(true);
    try {
      const res = await axios.post(
        `${HOD_API}/assign`,
        { facultyId: selectedTeacher, departmentIds: selectedDepartments },
        authHeader()
      );
      toast.success(res.data.message || "HOD assigned");
      if (res.data.revokedFrom?.length > 0) {
        toast.info("Previous HOD(s) automatically removed from the reassigned department(s)");
      }
      setSelectedTeacher("");
      setSelectedDepartments([]);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to assign HOD");
    } finally {
      setAssigning(false);
    }
  };

  const handleRevokeDepartment = async (facultyId, departmentId) => {
    try {
      await axios.post(`${HOD_API}/revoke`, { facultyId, departmentId }, authHeader());
      toast.success("Department removed from this HOD");
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to revoke");
    }
  };

  const handleRevokeAll = async (facultyId) => {
    if (!window.confirm("Remove HOD status completely for this teacher?")) return;
    try {
      await axios.delete(`${HOD_API}/assign/${facultyId}`, authHeader());
      toast.success("HOD status revoked");
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to revoke");
    }
  };

  return (
    <Container fluid className="py-4">
      <h3 className="fw-bold mb-1"><FaUserTie className="me-2 text-primary" />Assign HOD</h3>
      <p className="text-muted mb-4">Assign a teacher as Head of Department for one or more departments</p>

      <Row className="g-4">
        {/* Assignment form */}
        <Col lg={5}>
          <Card className="border-0 shadow-sm">
            <Card.Body>
              <h5 className="fw-bold mb-3">New / Update Assignment</h5>
              <Form onSubmit={handleAssign}>
                <Form.Group className="mb-3">
                  <Form.Label>Teacher</Form.Label>
                  <Form.Select
                    value={selectedTeacher}
                    onChange={(e) => setSelectedTeacher(e.target.value)}
                  >
                    <option value="">-- Select Teacher --</option>
                    {teachers.map((t) => (
                      <option key={t._id} value={t._id}>
                        {t.userId?.name || "Unknown"} {t.userId?.email ? `(${t.userId.email})` : ""}
                        {t.isHOD ? " — currently HOD" : ""}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Departments</Form.Label>
                  <div className="border rounded p-2" style={{ maxHeight: 220, overflowY: "auto" }}>
                    {departments.length === 0 && (
                      <p className="text-muted small mb-0">No departments found. Create one first.</p>
                    )}
                    {departments.map((dept) => (
                      <Form.Check
                        key={dept._id}
                        type="checkbox"
                        id={`dept-${dept._id}`}
                        label={`${dept.name}${dept.departmentCode ? ` (${dept.departmentCode})` : ""}`}
                        checked={selectedDepartments.includes(dept._id)}
                        onChange={() => toggleDepartment(dept._id)}
                      />
                    ))}
                  </div>
                  <Form.Text className="text-muted">
                    Selecting a department that already has an HOD will automatically remove it from them.
                  </Form.Text>
                </Form.Group>

                <Button type="submit" disabled={assigning} className="w-100">
                  {assigning ? "Assigning..." : "Assign HOD"}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        {/* Current assignments */}
        <Col lg={7}>
          <Card className="border-0 shadow-sm">
            <Card.Body>
              <h5 className="fw-bold mb-3">Current HOD Assignments</h5>
              {loading ? (
                <p className="text-muted mb-0">Loading...</p>
              ) : assignments.length === 0 ? (
                <p className="text-muted mb-0">No HODs assigned yet.</p>
              ) : (
                <Table responsive hover className="align-middle">
                  <thead>
                    <tr>
                      <th>Teacher</th>
                      <th>Departments</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignments.map((hod) => (
                      <tr key={hod._id}>
                        <td>
                          <div className="fw-semibold">{hod.userId?.name || "Unknown"}</div>
                          <div className="text-muted small">{hod.userId?.email}</div>
                        </td>
                        <td>
                          {hod.hodDepartments?.map((dept) => (
                            <Badge
                              bg="light"
                              text="dark"
                              className="border me-1 mb-1 d-inline-flex align-items-center gap-1"
                              key={dept._id}
                            >
                              {dept.name}
                              <FaTimes
                                role="button"
                                style={{ cursor: "pointer" }}
                                title="Remove this department"
                                onClick={() => handleRevokeDepartment(hod._id, dept._id)}
                              />
                            </Badge>
                          ))}
                        </td>
                        <td className="text-end">
                          <Button
                            size="sm"
                            variant="outline-danger"
                            onClick={() => handleRevokeAll(hod._id)}
                          >
                            Revoke All
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}
