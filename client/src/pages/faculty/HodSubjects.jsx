import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Container, Card, Table, Form, Row, Col, Badge } from "react-bootstrap";
import { FaBook } from "react-icons/fa";

const HOD_API = "http://localhost:5000/api/hod";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export default function HodSubjects() {
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDepartments();
  }, []);

  useEffect(() => {
    fetchSubjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDept]);

  const fetchDepartments = async () => {
    try {
      const res = await axios.get(`${HOD_API}/my-departments`, authHeader());
      setDepartments(res.data.departments || []);
      if (res.data.departments?.length === 1) {
        setSelectedDept(res.data.departments[0]._id);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load your departments");
    }
  };

  const fetchSubjects = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedDept) params.departmentId = selectedDept;
      const res = await axios.get(`${HOD_API}/subjects`, { ...authHeader(), params });
      setSubjects(res.data.subjects || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load subjects");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container fluid className="py-4">
      <h3 className="fw-bold mb-1">
        <FaBook className="me-2 text-primary" />
        Subjects
      </h3>
      <p className="text-muted mb-4">Subjects offered in your department(s), with performance stats</p>

      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <Row>
            <Col md={4}>
              <Form.Select value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)}>
                {departments.length > 1 && <option value="">All my departments</option>}
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </Form.Select>
              {departments.length > 1 && (
                <Form.Text className="text-muted">
                  Subjects are linked via semester, so pick one department at a time for a clean list.
                </Form.Text>
              )}
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <Card className="border-0 shadow-sm">
        <Card.Body>
          {loading ? (
            <p className="text-muted mb-0">Loading...</p>
          ) : subjects.length === 0 ? (
            <p className="text-muted mb-0">
              {selectedDept
                ? "No subjects found for this department."
                : "Select a department to view its subjects."}
            </p>
          ) : (
            <Table responsive hover className="align-middle">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Subject</th>
                  <th>Type</th>
                  <th>Semester</th>
                  <th>Credits</th>
                  <th>Avg. Marks</th>
                  <th>Records</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((s) => (
                  <tr key={s._id}>
                    <td>{s.code || "—"}</td>
                    <td className="fw-semibold">{s.name || "—"}</td>
                    <td>{s.type || "—"}</td>
                    <td>{s.semester?.name || "—"}</td>
                    <td>{s.credits ?? "—"}</td>
                    <td>
                      {s.stats?.avgPct != null ? (
                        <Badge bg="light" text="dark" className="border">
                          {s.stats.avgPct}%
                        </Badge>
                      ) : (
                        <span className="text-muted">No data</span>
                      )}
                    </td>
                    <td>{s.stats?.recordCount || 0}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>
    </Container>
  );
}
