import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Container, Card, Table, Form, Row, Col, Badge, Pagination } from "react-bootstrap";
import { FaChalkboardTeacher, FaSearch } from "react-icons/fa";

const HOD_API = "http://localhost:5000/api/hod";
const PAGE_SIZE = 10;

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export default function HodTeachers() {
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState("");
  const [teachers, setTeachers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchDepartments();
  }, []);

  useEffect(() => {
    fetchTeachers();
    setPage(1);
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

  const fetchTeachers = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedDept) params.departmentId = selectedDept;
      const res = await axios.get(`${HOD_API}/teachers`, { ...authHeader(), params });
      setTeachers(res.data.teachers || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load teachers");
    } finally {
      setLoading(false);
    }
  };

  const filtered = teachers.filter((t) => {
    if (!search.trim()) return true;
    const term = search.trim().toLowerCase();
    return (
      t.userId?.name?.toLowerCase().includes(term) ||
      t.userId?.email?.toLowerCase().includes(term) ||
      t.teacherId?.toLowerCase().includes(term)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <Container fluid className="py-4">
      <h3 className="fw-bold mb-1">
        <FaChalkboardTeacher className="me-2 text-primary" />
        Teachers
      </h3>
      <p className="text-muted mb-4">Teachers in your department(s) — view only</p>

      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <Row className="g-3 align-items-center">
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
            <Col md={5}>
              <Form.Control
                placeholder="Search by name, email, or teacher ID"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </Col>
            <Col md={3} className="text-muted small">
              <FaSearch className="me-1" />
              {filtered.length} teacher{filtered.length !== 1 ? "s" : ""} found
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <Card className="border-0 shadow-sm">
        <Card.Body>
          {loading ? (
            <p className="text-muted mb-0">Loading...</p>
          ) : filtered.length === 0 ? (
            <p className="text-muted mb-0">No teachers found.</p>
          ) : (
            <>
              <Table responsive hover className="align-middle">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Qualification</th>
                    <th>Experience</th>
                    <th>Roles</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((t) => (
                    <tr key={t._id}>
                      <td className="fw-semibold">{t.userId?.name || "—"}</td>
                      <td>{t.userId?.email || "—"}</td>
                      <td>{t.department || "—"}</td>
                      <td>{t.qualification || "—"}</td>
                      <td>{t.experience || "—"}</td>
                      <td>
                        {t.isHOD && <Badge bg="primary" className="me-1">HOD</Badge>}
                        {t.isClassTeacher && <Badge bg="info" className="me-1">Class Teacher</Badge>}
                        {!t.isHOD && !t.isClassTeacher && <span className="text-muted">Teacher</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>

              {totalPages > 1 && (
                <Pagination className="mb-0 justify-content-end">
                  {Array.from({ length: totalPages }, (_, i) => (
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
    </Container>
  );
}
