import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Container, Card, Table, Form, Row, Col, Badge, Button } from "react-bootstrap";
import { FaClipboardCheck, FaFilePdf, FaFileExcel } from "react-icons/fa";

const HOD_API = "http://localhost:5000/api/hod";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const GROUP_OPTIONS = [
  { value: "subject", label: "Subject Wise" },
  { value: "semester", label: "Semester Wise" },
  { value: "teacher", label: "Teacher Wise" },
  { value: "department", label: "Department Wise" },
  { value: "month", label: "Monthly" },
];

export default function HodAttendance() {
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState("");
  const [groupBy, setGroupBy] = useState("subject");
  const [month, setMonth] = useState("");

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchDepartments();
  }, []);

  useEffect(() => {
    fetchReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDept, groupBy, month]);

  const fetchDepartments = async () => {
    try {
      const res = await axios.get(`${HOD_API}/my-departments`, authHeader());
      setDepartments(res.data.departments || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load your departments");
    }
  };

  const buildParams = () => {
    const params = { groupBy };
    if (selectedDept) params.departmentId = selectedDept;
    if (month.trim()) params.month = month.trim();
    return params;
  };

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${HOD_API}/attendance/report`, { ...authHeader(), params: buildParams() });
      setRows(res.data.rows || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load attendance report");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format) => {
    setExporting(true);
    try {
      const res = await axios.get(`${HOD_API}/attendance/export`, {
        ...authHeader(),
        params: { ...buildParams(), format },
        responseType: "blob",
      });
      const blob = new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `attendance-${groupBy}.${format === "excel" ? "xlsx" : "pdf"}`;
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
        <FaClipboardCheck className="me-2 text-primary" />
        Attendance Reports
      </h3>
      <p className="text-muted mb-4">Attendance breakdowns for your department(s)</p>

      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <Row className="g-3 align-items-end">
            <Col md={3}>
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
            <Col md={3}>
              <Form.Label className="small text-muted">Group By</Form.Label>
              <Form.Select value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
                {GROUP_OPTIONS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col md={3}>
              <Form.Label className="small text-muted">Month (optional, YYYY-MM)</Form.Label>
              <Form.Control placeholder="e.g. 2026-06" value={month} onChange={(e) => setMonth(e.target.value)} />
            </Col>
            <Col md={3} className="d-flex gap-2">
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

      <Card className="border-0 shadow-sm">
        <Card.Body>
          {loading ? (
            <p className="text-muted mb-0">Loading...</p>
          ) : rows.length === 0 ? (
            <p className="text-muted mb-0">No attendance records found for this selection.</p>
          ) : (
            <Table responsive hover className="align-middle">
              <thead>
                <tr>
                  <th>{GROUP_OPTIONS.find((g) => g.value === groupBy)?.label}</th>
                  <th>Present</th>
                  <th>Total</th>
                  <th>Attendance %</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label}>
                    <td className="fw-semibold">{r.label}</td>
                    <td>{r.present}</td>
                    <td>{r.total}</td>
                    <td>
                      <Badge bg={r.percent >= 75 ? "success" : r.percent >= 50 ? "warning" : "danger"}>
                        {r.percent}%
                      </Badge>
                    </td>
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
