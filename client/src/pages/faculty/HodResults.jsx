import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Container, Card, Table, Form, Row, Col, Badge, Button } from "react-bootstrap";
import { FaChartLine, FaFilePdf, FaFileExcel, FaTrophy } from "react-icons/fa";

const HOD_API = "http://localhost:5000/api/hod";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const EXAM_TYPE_OPTIONS = [
  { value: "ALL", label: "All Exams" },
  { value: "UNIT_TEST_1", label: "Unit Test 1" },
  { value: "UNIT_TEST_2", label: "Unit Test 2" },
  { value: "PRELIM", label: "Prelim" },
  { value: "SEMESTER", label: "Semester" },
];

export default function HodResults() {
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState("");
  const [examType, setExamType] = useState("ALL");

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchDepartments();
  }, []);

  useEffect(() => {
    fetchReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDept, examType]);

  const fetchDepartments = async () => {
    try {
      const res = await axios.get(`${HOD_API}/my-departments`, authHeader());
      setDepartments(res.data.departments || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load your departments");
    }
  };

  const buildParams = () => {
    const params = { examType };
    if (selectedDept) params.departmentId = selectedDept;
    return params;
  };

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${HOD_API}/results/report`, { ...authHeader(), params: buildParams() });
      setReport(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load results report");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format) => {
    setExporting(true);
    try {
      const res = await axios.get(`${HOD_API}/results/export`, {
        ...authHeader(),
        params: { ...buildParams(), format },
        responseType: "blob",
      });
      const blob = new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `results-${examType}.${format === "excel" ? "xlsx" : "pdf"}`;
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
        <FaChartLine className="me-2 text-primary" />
        Results
      </h3>
      <p className="text-muted mb-4">
        Exam results overview for your department(s). Pass/Fail uses a {40}% threshold, matching this
        project's existing exam convention.
      </p>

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
            <Col md={4}>
              <Form.Label className="small text-muted">Exam Type</Form.Label>
              <Form.Select value={examType} onChange={(e) => setExamType(e.target.value)}>
                {EXAM_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col md={4} className="d-flex gap-2">
              <Button variant="outline-danger" size="sm" disabled={exporting} onClick={() => handleExport("pdf")}>
                <FaFilePdf className="me-1" /> PDF
              </Button>
              <Button variant="outline-success" size="sm" disabled={exporting} onClick={() => handleExport("excel")}>
                <FaFileExcel className="me-1" /> Excel
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {loading ? (
        <p className="text-muted">Loading...</p>
      ) : !report || report.totalRecords === 0 ? (
        <Card className="border-0 shadow-sm">
          <Card.Body>
            <p className="text-muted mb-0">No marks records found for this selection.</p>
          </Card.Body>
        </Card>
      ) : (
        <>
          <Row className="g-3 mb-3">
            <Col md={3}>
              <Card className="border-0 shadow-sm h-100">
                <Card.Body>
                  <p className="text-muted small mb-1">Pass %</p>
                  <h3 className="fw-bold text-success mb-0">{report.passPercent}%</h3>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3}>
              <Card className="border-0 shadow-sm h-100">
                <Card.Body>
                  <p className="text-muted small mb-1">Fail %</p>
                  <h3 className="fw-bold text-danger mb-0">{report.failPercent}%</h3>
                </Card.Body>
              </Card>
            </Col>
            <Col md={6}>
              <Card className="border-0 shadow-sm h-100">
                <Card.Body>
                  <p className="text-muted small mb-1">
                    <FaTrophy className="me-1 text-warning" />
                    Department Topper
                  </p>
                  {report.departmentTopper ? (
                    <h5 className="fw-bold mb-0">
                      {report.departmentTopper.name}{" "}
                      <span className="text-muted small">({report.departmentTopper.rollNo})</span> —{" "}
                      {report.departmentTopper.avgPercent}%
                    </h5>
                  ) : (
                    <p className="text-muted mb-0">No data</p>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>

          <Card className="border-0 shadow-sm">
            <Card.Body>
              <h5 className="fw-bold mb-3">Subject Toppers</h5>
              <Table responsive hover className="align-middle">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Topper</th>
                    <th>Roll No.</th>
                    <th>%</th>
                  </tr>
                </thead>
                <tbody>
                  {report.subjectToppers.map((s) => (
                    <tr key={s.subject}>
                      <td className="fw-semibold">{s.subject}</td>
                      <td>{s.topper?.name || "—"}</td>
                      <td>{s.topper?.rollNo || "—"}</td>
                      <td>
                        {s.topper?.percent != null ? (
                          <Badge bg="light" text="dark" className="border">
                            {s.topper.percent}%
                          </Badge>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        </>
      )}
    </Container>
  );
}
