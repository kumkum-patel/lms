import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Container, Card, Table, Form, Row, Col, Badge, Button, Pagination, InputGroup } from "react-bootstrap";
import { FaSearch, FaDownload, FaThumbtack } from "react-icons/fa";

const EXAM_DOC_API = "http://localhost:5000/api/exam-documents";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const PRIORITY_COLORS = { high: "danger", medium: "warning", low: "secondary" };

/**
 * @param {string} title - page heading
 * @param {React.ComponentType} icon - react-icons component for the heading
 * @param {string[]} documentTypes - which ExamDocument.documentType values to include
 * @param {boolean} showPriority - show a Priority column (Notices/Circulars)
 * @param {string} emptyMessage - shown when there's nothing to display
 */
export default function ExamDocumentListPage({ title, icon: Icon, documentTypes, showPriority = false, emptyMessage }) {
  const [documents, setDocuments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchDocs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, month, academicYear]);

  const fetchDocs = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15, documentTypes: documentTypes.join(",") };
      if (search.trim()) params.search = search.trim();
      if (month) params.month = month;
      if (academicYear.trim()) params.academicYear = academicYear.trim();

      const res = await axios.get(`${EXAM_DOC_API}/feed`, { ...authHeader(), params });
      setDocuments(res.data.documents || []);
      setPagination(res.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to load ${title.toLowerCase()}`);
    } finally {
      setLoading(false);
    }
  };

  const runSearch = () => {
    setPage(1);
    fetchDocs();
  };

  const handleOpen = (doc) => {
    window.open(`${EXAM_DOC_API}/${doc._id}/access-download`, "_blank");
  };

  return (
    <Container fluid className="py-4">
      <h3 className="fw-bold mb-1">
        <Icon className="me-2 text-primary" />
        {title}
      </h3>
      <p className="text-muted mb-4">View and download {title.toLowerCase()} relevant to you</p>

      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <Row className="g-3 align-items-end">
            <Col md={5}>
              <Form.Label className="small text-muted">Search</Form.Label>
              <InputGroup>
                <Form.Control
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && runSearch()}
                  placeholder={`Search ${title.toLowerCase()} by title...`}
                />
                <Button variant="outline-secondary" onClick={runSearch}>
                  <FaSearch />
                </Button>
              </InputGroup>
            </Col>
            <Col md={3}>
              <Form.Label className="small text-muted">Month</Form.Label>
              <Form.Control type="month" value={month} onChange={(e) => { setMonth(e.target.value); setPage(1); }} />
            </Col>
            <Col md={4}>
              <Form.Label className="small text-muted">Academic Year</Form.Label>
              <Form.Control
                value={academicYear}
                onChange={(e) => { setAcademicYear(e.target.value); setPage(1); }}
                placeholder="e.g. 2025-26"
              />
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <Card className="border-0 shadow-sm">
        <Card.Body>
          {loading ? (
            <p className="text-muted mb-0">Loading...</p>
          ) : documents.length === 0 ? (
            <p className="text-muted mb-0">{emptyMessage || `No ${title.toLowerCase()} available right now.`}</p>
          ) : (
            <>
              <Table responsive hover className="align-middle">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Type</th>
                    <th>Department</th>
                    <th>Semester</th>
                    {showPriority && <th>Priority</th>}
                    <th>Published</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((doc) => (
                    <tr key={doc._id}>
                      <td>
                        <div className="fw-semibold">
                          {doc.isPinned && <FaThumbtack className="me-1 text-warning" title="Pinned" />}
                          {doc.title}
                        </div>
                        {doc.description && <div className="text-muted small">{doc.description}</div>}
                      </td>
                      <td>{doc.documentType}</td>
                      <td>{doc.departmentId?.name || <span className="text-muted">All</span>}</td>
                      <td>{doc.semesterId?.name || <span className="text-muted">—</span>}</td>
                      {showPriority && (
                        <td>
                          <Badge bg={PRIORITY_COLORS[doc.priority] || "secondary"}>{doc.priority}</Badge>
                        </td>
                      )}
                      <td className="small">{new Date(doc.publishDate).toLocaleDateString()}</td>
                      <td className="text-end">
                        <Button size="sm" variant="outline-primary" onClick={() => handleOpen(doc)}>
                          <FaDownload className="me-1" /> View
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
    </Container>
  );
}
