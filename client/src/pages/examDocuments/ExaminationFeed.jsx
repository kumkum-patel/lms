import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Container, Card, Form, Row, Col, Badge, Button, Pagination, InputGroup } from "react-bootstrap";
import {
  FaThumbtack, FaDownload, FaSearch, FaFilePdf, FaFileWord, FaFileExcel,
  FaFileImage, FaFileArchive, FaFile, FaBullhorn, FaCalendarAlt, FaUser,
} from "react-icons/fa";

const EXAM_DOC_API = "http://localhost:5000/api/exam-documents";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const DOCUMENT_ICONS = {
  "SPPU Timetable": FaCalendarAlt,
  "Internal Timetable": FaCalendarAlt,
  "Practical Exam": FaCalendarAlt,
  "Prelim Exam": FaCalendarAlt,
  "Unit Test 1": FaCalendarAlt,
  "Unit Test 2": FaCalendarAlt,
  "Roll Number Sheet": FaFile,
  "Classroom Allocation": FaFile,
  "Hall Ticket": FaFile,
  "Exam Circular": FaBullhorn,
  "General Notice": FaBullhorn,
  "Important Notice": FaBullhorn,
};

const fileTypeIcon = (fileType) => {
  const t = (fileType || "").toLowerCase();
  if (t === "pdf") return FaFilePdf;
  if (["doc", "docx"].includes(t)) return FaFileWord;
  if (["xls", "xlsx", "csv"].includes(t)) return FaFileExcel;
  if (["jpg", "jpeg", "png"].includes(t)) return FaFileImage;
  if (t === "zip") return FaFileArchive;
  return FaFile;
};

export default function ExaminationFeed() {
  const [documents, setDocuments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errored, setErrored] = useState(false);

  const [documentType, setDocumentType] = useState("");
  const [examType, setExamType] = useState("");
  const [month, setMonth] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchFeed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentType, examType, month, academicYear, page]);

  const fetchFeed = async () => {
    setLoading(true);
    setErrored(false);
    try {
      const params = { page, limit: 12 };
      if (documentType) params.documentType = documentType;
      if (examType.trim()) params.examType = examType.trim();
      if (month) params.month = month;
      if (academicYear.trim()) params.academicYear = academicYear.trim();
      if (search.trim()) params.search = search.trim();

      const res = await axios.get(`${EXAM_DOC_API}/feed`, { ...authHeader(), params });
      setDocuments(res.data.documents || []);
      setPagination(res.data.pagination || { page: 1, pages: 1, total: 0 });
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      setErrored(true);
      toast.error(err.response?.data?.message || "Failed to load the examination feed");
    } finally {
      setLoading(false);
    }
  };

  const runSearch = () => {
    setPage(1);
    fetchFeed();
  };

  const handleView = (doc) => {
    // "View" and "Download" both go through the same access-checked
    // redirect endpoint (marks read + increments download count) —
    // opening in a new tab lets PDFs/images preview natively.
    window.open(`${EXAM_DOC_API}/${doc._id}/access-download`, "_blank");
    setDocuments((docs) => docs.map((d) => (d._id === doc._id ? { ...d, isRead: true } : d)));
    setUnreadCount((c) => (doc.isRead ? c : Math.max(0, c - 1)));
  };

  if (errored) {
    return (
      <Container fluid className="py-4">
        <Card className="border-0 shadow-sm">
          <Card.Body>
            <p className="text-danger mb-0">
              Couldn't load the examination feed. If this keeps happening, contact your administrator.
            </p>
          </Card.Body>
        </Card>
      </Container>
    );
  }

  return (
    <Container fluid className="py-4">
      <div className="d-flex justify-content-between align-items-center mb-1">
        <h3 className="fw-bold mb-0">
          <FaBullhorn className="me-2 text-primary" />
          Examination Dashboard
        </h3>
        {unreadCount > 0 && <Badge bg="danger">{unreadCount} unread</Badge>}
      </div>
      <p className="text-muted mb-4">Live feed of exam timetables, notices, roll number sheets, and circulars</p>

      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <Row className="g-3 align-items-end">
            <Col md={3}>
              <Form.Label className="small text-muted">Document Type</Form.Label>
              <Form.Select value={documentType} onChange={(e) => { setDocumentType(e.target.value); setPage(1); }}>
                <option value="">All Types</option>
                {[
                  "SPPU Timetable", "Internal Timetable", "Practical Exam", "Prelim Exam",
                  "Unit Test 1", "Unit Test 2", "Assignment Submission", "Hall Ticket",
                  "Roll Number Sheet", "Classroom Allocation", "Exam Circular",
                  "General Notice", "Important Notice", "Question Pattern", "Other",
                ].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </Form.Select>
            </Col>
            <Col md={2}>
              <Form.Label className="small text-muted">Exam Type</Form.Label>
              <Form.Control
                value={examType}
                onChange={(e) => { setExamType(e.target.value); setPage(1); }}
                placeholder="e.g. Prelim"
              />
            </Col>
            <Col md={2}>
              <Form.Label className="small text-muted">Month</Form.Label>
              <Form.Control
                type="month"
                value={month}
                onChange={(e) => { setMonth(e.target.value); setPage(1); }}
              />
            </Col>
            <Col md={2}>
              <Form.Label className="small text-muted">Academic Year</Form.Label>
              <Form.Control
                value={academicYear}
                onChange={(e) => { setAcademicYear(e.target.value); setPage(1); }}
                placeholder="e.g. 2025-26"
              />
            </Col>
            <Col md={3}>
              <Form.Label className="small text-muted">Search</Form.Label>
              <InputGroup>
                <Form.Control
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && runSearch()}
                  placeholder="Search by title..."
                />
                <Button variant="outline-secondary" onClick={runSearch}>
                  <FaSearch />
                </Button>
              </InputGroup>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {loading ? (
        <p className="text-muted">Loading...</p>
      ) : documents.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <Card.Body>
            <p className="text-muted mb-0">No exam documents available right now.</p>
          </Card.Body>
        </Card>
      ) : (
        <Row className="g-3">
          {documents.map((doc) => {
            const TypeIcon = DOCUMENT_ICONS[doc.documentType] || FaFile;
            const FileIcon = fileTypeIcon(doc.fileType);
            return (
              <Col md={6} lg={4} key={doc._id}>
                <Card
                  className="h-100 shadow-sm"
                  style={{
                    border: doc.isPinned ? "2px solid #f59e0b" : undefined,
                    opacity: doc.isRead ? 0.85 : 1,
                  }}
                >
                  <Card.Body>
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <div className="d-flex align-items-center gap-2">
                        <TypeIcon className="text-primary" />
                        <Badge bg="light" text="dark" className="border">{doc.documentType}</Badge>
                      </div>
                      <div className="d-flex gap-1">
                        {doc.isPinned && <Badge bg="warning" text="dark"><FaThumbtack /></Badge>}
                        {!doc.isRead && <Badge bg="danger">New</Badge>}
                      </div>
                    </div>

                    <h6 className="fw-bold">{doc.title}</h6>
                    {doc.description && <p className="text-muted small mb-2">{doc.description}</p>}

                    <div className="small text-muted mb-2">
                      {doc.departmentId?.name && <div>Department: {doc.departmentId.name}</div>}
                      {doc.semesterId?.name && <div>Semester: {doc.semesterId.name}</div>}
                      {doc.examType && <div>Exam: {doc.examType}</div>}
                    </div>

                    <div className="d-flex justify-content-between align-items-center small text-muted mb-3">
                      <span><FaCalendarAlt className="me-1" />{new Date(doc.publishDate).toLocaleDateString()}</span>
                      <span><FaUser className="me-1" />{doc.uploadedBy?.name || "Admin"}</span>
                    </div>

                    <div className="d-flex gap-2">
                      <Button size="sm" variant="primary" className="flex-grow-1" onClick={() => handleView(doc)}>
                        <FileIcon className="me-1" /> View
                      </Button>
                      <Button size="sm" variant="outline-secondary" onClick={() => handleView(doc)}>
                        <FaDownload />
                      </Button>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}

      {pagination.pages > 1 && (
        <Pagination className="justify-content-end mt-3">
          {Array.from({ length: pagination.pages }, (_, i) => (
            <Pagination.Item key={i + 1} active={i + 1 === page} onClick={() => setPage(i + 1)}>
              {i + 1}
            </Pagination.Item>
          ))}
        </Pagination>
      )}
    </Container>
  );
}
