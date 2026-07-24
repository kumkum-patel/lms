import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Container, Card, Table, Form, Row, Col, Pagination } from "react-bootstrap";
import { FaUserGraduate, FaSearch } from "react-icons/fa";

const HOD_API = "http://localhost:5000/api/hod";
const PAGE_SIZE = 10;

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export default function HodStudents() {
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState("");
  const [year, setYear] = useState("");
  const [semester, setSemester] = useState("");
  const [section, setSection] = useState("");
  const [search, setSearch] = useState("");

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchDepartments();
  }, []);

  useEffect(() => {
    fetchStudents();
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDept, year, semester, section]);

  const fetchDepartments = async () => {
    try {
      const res = await axios.get(`${HOD_API}/my-departments`, authHeader());
      setDepartments(res.data.departments || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load your departments");
    }
  };

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedDept) params.departmentId = selectedDept;
      if (year.trim()) params.year = year.trim();
      if (semester.trim()) params.semester = semester.trim();
      if (section.trim()) params.section = section.trim();

      const res = await axios.get(`${HOD_API}/students`, { ...authHeader(), params });
      setStudents(res.data.students || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load students");
    } finally {
      setLoading(false);
    }
  };

  const filtered = students.filter((s) => {
    if (!search.trim()) return true;
    const term = search.trim().toLowerCase();
    return (
      s.userId?.name?.toLowerCase().includes(term) ||
      s.userId?.email?.toLowerCase().includes(term) ||
      s.rollNo?.toLowerCase().includes(term) ||
      s.prn?.toLowerCase().includes(term)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <Container fluid className="py-4">
      <h3 className="fw-bold mb-1">
        <FaUserGraduate className="me-2 text-primary" />
        Students
      </h3>
      <p className="text-muted mb-4">Students in your department(s) — view only</p>

      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <Row className="g-3 align-items-center">
            <Col md={3}>
              <Form.Select value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)}>
                <option value="">All my departments</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col md={2}>
              <Form.Control placeholder="Year" value={year} onChange={(e) => setYear(e.target.value)} />
            </Col>
            <Col md={2}>
              <Form.Control placeholder="Semester" value={semester} onChange={(e) => setSemester(e.target.value)} />
            </Col>
            <Col md={2}>
              <Form.Control placeholder="Section" value={section} onChange={(e) => setSection(e.target.value)} />
            </Col>
            <Col md={3}>
              <Form.Control
                placeholder="Search name, email, roll no."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </Col>
          </Row>
          <div className="text-muted small mt-2">
            <FaSearch className="me-1" />
            {filtered.length} student{filtered.length !== 1 ? "s" : ""} found
          </div>
        </Card.Body>
      </Card>

      <Card className="border-0 shadow-sm">
        <Card.Body>
          {loading ? (
            <p className="text-muted mb-0">Loading...</p>
          ) : filtered.length === 0 ? (
            <p className="text-muted mb-0">No students found.</p>
          ) : (
            <>
              <Table responsive hover className="align-middle">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Roll No.</th>
                    <th>Class</th>
                    <th>Department</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((s) => (
                    <tr key={s._id}>
                      <td className="fw-semibold">{s.userId?.name || "—"}</td>
                      <td>{s.rollNo || "—"}</td>
                      <td>
                        {s.classRef ? `${s.classRef.name}${s.classRef.section ? ` - ${s.classRef.section}` : ""}` : "—"}
                      </td>
                      <td>{s.departmentRef?.name || "—"}</td>
                      <td>{s.status || "Active"}</td>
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
