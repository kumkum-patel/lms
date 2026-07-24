import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Container, Card, Table, Form, Row, Col, Badge } from "react-bootstrap";
import { FaSchool } from "react-icons/fa";

const HOD_API = "http://localhost:5000/api/hod";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export default function HodClasses() {
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState("");
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDepartments();
  }, []);

  useEffect(() => {
    fetchClasses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDept]);

  const fetchDepartments = async () => {
    try {
      const res = await axios.get(`${HOD_API}/my-departments`, authHeader());
      setDepartments(res.data.departments || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load your departments");
    }
  };

  const fetchClasses = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedDept) params.departmentId = selectedDept;
      const res = await axios.get(`${HOD_API}/classes`, { ...authHeader(), params });
      setClasses(res.data.classes || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load classes");
    } finally {
      setLoading(false);
    }
  };

  // Group by department for a clearer view when an HOD manages multiple
  const grouped = classes.reduce((acc, c) => {
    const deptName = c.department?.name || "Unassigned";
    acc[deptName] = acc[deptName] || [];
    acc[deptName].push(c);
    return acc;
  }, {});

  return (
    <Container fluid className="py-4">
      <h3 className="fw-bold mb-1">
        <FaSchool className="me-2 text-primary" />
        Classes
      </h3>
      <p className="text-muted mb-4">Classes in your department(s)</p>

      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <Row>
            <Col md={4}>
              <Form.Select value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)}>
                <option value="">All my departments</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </Form.Select>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {loading ? (
        <p className="text-muted">Loading...</p>
      ) : classes.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <Card.Body>
            <p className="text-muted mb-0">No classes found for your department(s).</p>
          </Card.Body>
        </Card>
      ) : (
        Object.entries(grouped).map(([deptName, deptClasses]) => (
          <Card className="border-0 shadow-sm mb-3" key={deptName}>
            <Card.Body>
              <h6 className="fw-bold mb-3">{deptName}</h6>
              <Table responsive hover className="align-middle">
                <thead>
                  <tr>
                    <th>Class</th>
                    <th>Year</th>
                    <th>Semester</th>
                    <th>Section</th>
                    <th>Academic Year</th>
                    <th>Class Teacher</th>
                    <th>Students</th>
                  </tr>
                </thead>
                <tbody>
                  {deptClasses.map((c) => (
                    <tr key={c._id}>
                      <td className="fw-semibold">{c.name}</td>
                      <td>{c.year?.name || "—"}</td>
                      <td>{c.semester?.name || "—"}</td>
                      <td>{c.section || "—"}</td>
                      <td>{c.academicYear || "—"}</td>
                      <td>{c.classTeacher?.userId?.name || <span className="text-muted">Unassigned</span>}</td>
                      <td>
                        <Badge bg="light" text="dark" className="border">
                          {c.studentCount}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        ))
      )}
    </Container>
  );
}
