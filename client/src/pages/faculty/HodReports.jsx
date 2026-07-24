import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Container, Card, Table, Form, Row, Col, Button, Nav } from "react-bootstrap";
import { Link } from "react-router-dom";
import { FaFileAlt, FaFilePdf, FaFileExcel, FaClipboardCheck, FaChartLine } from "react-icons/fa";

const HOD_API = "http://localhost:5000/api/hod";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const REPORT_TABS = [
  { key: "department", label: "Department Report", endpoint: "department", columns: [
    { key: "department", label: "Department" },
    { key: "departmentCode", label: "Code" },
    { key: "status", label: "Status" },
    { key: "totalStudents", label: "Students" },
    { key: "totalTeachers", label: "Teachers" },
    { key: "totalClasses", label: "Classes" },
    { key: "attendancePercent", label: "Attendance %" },
    { key: "averageMarksPercent", label: "Avg Marks %" },
  ]},
  { key: "teachers", label: "Teacher Report", endpoint: "teachers", columns: [
    { key: "name", label: "Name" },
    { key: "email", label: "Email" },
    { key: "department", label: "Department" },
    { key: "isHOD", label: "HOD" },
    { key: "isClassTeacher", label: "Class Teacher" },
    { key: "subjectsAssigned", label: "Subjects" },
    { key: "attendanceMarked", label: "Attendance Marked" },
  ]},
  { key: "students", label: "Student Report", endpoint: "students", columns: [
    { key: "name", label: "Name" },
    { key: "rollNo", label: "Roll No." },
    { key: "department", label: "Department" },
    { key: "className", label: "Class" },
    { key: "attendancePercent", label: "Attendance %" },
    { key: "marksPercent", label: "Marks %" },
  ]},
  { key: "semester-analysis", label: "Semester Analysis", endpoint: "semester-analysis", columns: [
    { key: "semester", label: "Semester" },
    { key: "totalStudents", label: "Students" },
    { key: "attendancePercent", label: "Attendance %" },
    { key: "averageMarksPercent", label: "Avg Marks %" },
  ]},
];

export default function HodReports() {
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState("");
  const [activeTab, setActiveTab] = useState("department");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const activeConfig = REPORT_TABS.find((t) => t.key === activeTab);

  useEffect(() => {
    fetchDepartments();
  }, []);

  useEffect(() => {
    fetchReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDept, activeTab]);

  const fetchDepartments = async () => {
    try {
      const res = await axios.get(`${HOD_API}/my-departments`, authHeader());
      setDepartments(res.data.departments || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load your departments");
    }
  };

  const fetchReport = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedDept) params.departmentId = selectedDept;
      const res = await axios.get(`${HOD_API}/reports/${activeConfig.endpoint}`, { ...authHeader(), params });
      setRows(res.data.rows || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load report");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format) => {
    setExporting(true);
    try {
      const params = { type: activeTab, format };
      if (selectedDept) params.departmentId = selectedDept;

      const res = await axios.get(`${HOD_API}/reports/export`, {
        ...authHeader(),
        params,
        responseType: "blob",
      });
      const blob = new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${activeTab}-report.${format === "excel" ? "xlsx" : "pdf"}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error("Failed to export report");
    } finally {
      setExporting(false);
    }
  };

  return (
    <Container fluid className="py-4">
      <h3 className="fw-bold mb-1">
        <FaFileAlt className="me-2 text-primary" />
        Reports
      </h3>
      <p className="text-muted mb-3">
        Generate department, teacher, student, and semester-wise reports for your department(s).{" "}
        For Attendance Report or Result Analysis specifically, see{" "}
        <Link to="/faculty/hod-attendance">HOD Attendance</Link> and{" "}
        <Link to="/faculty/hod-results">HOD Results</Link>.
      </p>

      <Nav variant="tabs" activeKey={activeTab} onSelect={(k) => setActiveTab(k)} className="mb-3">
        {REPORT_TABS.map((t) => (
          <Nav.Item key={t.key}>
            <Nav.Link eventKey={t.key}>{t.label}</Nav.Link>
          </Nav.Item>
        ))}
      </Nav>

      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <Row className="g-3 align-items-end">
            <Col md={4}>
              <Form.Label className="small text-muted">Department</Form.Label>
              <Form.Select value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)}>
                <option value="">All my departments</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col md={8} className="d-flex gap-2">
              <Button variant="outline-danger" size="sm" disabled={exporting} onClick={() => handleExport("pdf")}>
                <FaFilePdf className="me-1" /> Export PDF
              </Button>
              <Button variant="outline-success" size="sm" disabled={exporting} onClick={() => handleExport("excel")}>
                <FaFileExcel className="me-1" /> Export Excel
              </Button>
              <Button as={Link} to="/faculty/hod-attendance" variant="outline-secondary" size="sm">
                <FaClipboardCheck className="me-1" /> Attendance Report
              </Button>
              <Button as={Link} to="/faculty/hod-results" variant="outline-secondary" size="sm">
                <FaChartLine className="me-1" /> Result Analysis
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <Card className="border-0 shadow-sm">
        <Card.Body>
          {loading ? (
            <p className="text-muted mb-0">Loading...</p>
          ) : rows.length === 0 ? (
            <p className="text-muted mb-0">No data found for this report.</p>
          ) : (
            <Table responsive hover className="align-middle">
              <thead>
                <tr>
                  {activeConfig.columns.map((c) => (
                    <th key={c.key}>{c.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={idx}>
                    {activeConfig.columns.map((c) => (
                      <td key={c.key}>{row[c.key] ?? "—"}</td>
                    ))}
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
