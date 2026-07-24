import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import {
  Container, Card, Table, Form, Button, Row, Col, Badge, Modal, Pagination, InputGroup,
} from "react-bootstrap";
import {
  FaFileUpload, FaEdit, FaTrash, FaThumbtack, FaArchive, FaEye, FaEyeSlash,
  FaDownload, FaSearch,
} from "react-icons/fa";

const EXAM_DOC_API = "http://localhost:5000/api/exam-documents";
const COURSE_API = "http://localhost:5000/api/course";

const authHeader = (json = true) => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
    ...(json ? {} : {}), // multipart requests let axios set its own Content-Type boundary
  },
});

const EMPTY_FORM = {
  title: "",
  description: "",
  documentType: "",
  examType: "",
  academicYear: "",
  departmentId: "",
  yearId: "",
  semesterId: "",
  section: "",
  examStartDate: "",
  examEndDate: "",
  expiryDate: "",
  visibility: "all",
  isPinned: false,
  notifyOnPublish: true,
};

export default function ManageExamDocuments() {
  const [config, setConfig] = useState({ documentTypes: [], visibilityOptions: [], allowedExtensions: [], maxSizeMB: 20 });
  const [departments, setDepartments] = useState([]);
  const [years, setYears] = useState([]);
  const [semesters, setSemesters] = useState([]);

  const [documents, setDocuments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterDocType, setFilterDocType] = useState("");
  const [filterDept, setFilterDept] = useState("");
  const [search, setSearch] = useState("");
  const [filterArchived, setFilterArchived] = useState("false");
  const [page, setPage] = useState(1);

  // Upload modal
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchConfig();
    fetchDepartments();
  }, []);

  useEffect(() => {
    fetchDocuments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterDocType, filterDept, filterArchived, page]);

  const fetchConfig = async () => {
    try {
      const res = await axios.get(`${EXAM_DOC_API}/config`, authHeader());
      setConfig(res.data);
    } catch (err) {
      toast.error("Failed to load upload configuration");
    }
  };

  const fetchDepartments = async () => {
    try {
      const res = await axios.get(`${COURSE_API}/departments`);
      setDepartments(res.data || []);
    } catch (err) {
      toast.error("Failed to load departments");
    }
  };

  const fetchYears = async (deptId) => {
    if (!deptId) return setYears([]);
    try {
      const res = await axios.get(`${COURSE_API}/years/${deptId}`);
      setYears(res.data || []);
    } catch (err) {
      toast.error("Failed to load years");
    }
  };

  const fetchSemesters = async (yearId) => {
    if (!yearId) return setSemesters([]);
    try {
      const res = await axios.get(`${COURSE_API}/semesters/${yearId}`);
      setSemesters(res.data || []);
    } catch (err) {
      toast.error("Failed to load semesters");
    }
  };

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (filterDocType) params.documentType = filterDocType;
      if (filterDept) params.departmentId = filterDept;
      if (filterArchived !== "") params.isArchived = filterArchived;
      if (search.trim()) params.search = search.trim();

      const res = await axios.get(EXAM_DOC_API, { ...authHeader(), params });
      setDocuments(res.data.documents || []);
      setPagination(res.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load documents");
    } finally {
      setLoading(false);
    }
  };

  const runSearch = () => {
    setPage(1);
    fetchDocuments();
  };

  const openUploadModal = () => {
    setForm(EMPTY_FORM);
    setFile(null);
    setYears([]);
    setSemesters([]);
    setShowModal(true);
  };

  const handleDeptChange = (deptId) => {
    setForm((f) => ({ ...f, departmentId: deptId, yearId: "", semesterId: "" }));
    setSemesters([]);
    fetchYears(deptId);
  };

  const handleYearChange = (yearId) => {
    setForm((f) => ({ ...f, yearId, semesterId: "" }));
    fetchSemesters(yearId);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error("Title is required");
    if (!form.documentType) return toast.error("Document type is required");
    if (!file) return toast.error("Please attach a file");

    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        if (key === "yearId") return; // yearId is only for cascading the Semester dropdown client-side
        if (val !== "" && val !== undefined && val !== null) fd.append(key, val);
      });
      fd.append("file", file);

      await axios.post(EXAM_DOC_API, fd, authHeader(false));
      toast.success("Document uploaded");
      setShowModal(false);
      fetchDocuments();
    } catch (err) {
      toast.error(err.response?.data?.message || "Upload failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this document permanently? This cannot be undone.")) return;
    try {
      await axios.delete(`${EXAM_DOC_API}/${id}`, authHeader());
      toast.success("Document deleted");
      fetchDocuments();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete");
    }
  };

  const handleToggle = async (id, action) => {
    try {
      await axios.put(`${EXAM_DOC_API}/${id}/${action}`, {}, authHeader());
      fetchDocuments();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to update`);
    }
  };

  return (
    <Container fluid className="py-4">
      <Row className="align-items-center mb-4">
        <Col>
          <h3 className="fw-bold mb-0">
            <FaFileUpload className="me-2 text-primary" />
            Manage Examination Documents
          </h3>
          <p className="text-muted mb-0">Upload and manage timetables, notices, roll number sheets, circulars, and more</p>
        </Col>
        <Col xs="auto">
          <Button onClick={openUploadModal}>
            <FaFileUpload className="me-2" /> Upload Document
          </Button>
        </Col>
      </Row>

      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <Row className="g-3 align-items-end">
            <Col md={3}>
              <Form.Label className="small text-muted">Document Type</Form.Label>
              <Form.Select value={filterDocType} onChange={(e) => { setFilterDocType(e.target.value); setPage(1); }}>
                <option value="">All Types</option>
                {config.documentTypes.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </Form.Select>
            </Col>
            <Col md={3}>
              <Form.Label className="small text-muted">Department</Form.Label>
              <Form.Select value={filterDept} onChange={(e) => { setFilterDept(e.target.value); setPage(1); }}>
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>{d.name}</option>
                ))}
              </Form.Select>
            </Col>
            <Col md={2}>
              <Form.Label className="small text-muted">Status</Form.Label>
              <Form.Select value={filterArchived} onChange={(e) => { setFilterArchived(e.target.value); setPage(1); }}>
                <option value="false">Active</option>
                <option value="true">Archived</option>
                <option value="">All</option>
              </Form.Select>
            </Col>
            <Col md={4}>
              <Form.Label className="small text-muted">Search Title</Form.Label>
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

      <Card className="border-0 shadow-sm">
        <Card.Body>
          {loading ? (
            <p className="text-muted mb-0">Loading...</p>
          ) : documents.length === 0 ? (
            <p className="text-muted mb-0">No documents found.</p>
          ) : (
            <>
              <Table responsive hover className="align-middle">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Type</th>
                    <th>Department</th>
                    <th>Semester</th>
                    <th>Uploaded</th>
                    <th>Downloads</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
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
                        <div className="text-muted small">{doc.originalFileName}</div>
                      </td>
                      <td>{doc.documentType}</td>
                      <td>{doc.departmentId?.name || <span className="text-muted">All</span>}</td>
                      <td>{doc.semesterId?.name || <span className="text-muted">—</span>}</td>
                      <td className="small">
                        {new Date(doc.publishDate).toLocaleDateString()}
                        <div className="text-muted">{doc.uploadedBy?.name}</div>
                      </td>
                      <td>{doc.downloadCount}</td>
                      <td>
                        <Badge bg={doc.isPublished ? "success" : "secondary"} className="me-1">
                          {doc.isPublished ? "Published" : "Unpublished"}
                        </Badge>
                        {doc.isArchived && <Badge bg="dark">Archived</Badge>}
                      </td>
                      <td className="text-end">
                        <Button
                          size="sm"
                          variant="outline-secondary"
                          className="me-1"
                          title="Download"
                          onClick={() => window.open(`${EXAM_DOC_API}/${doc._id}/download`, "_blank")}
                        >
                          <FaDownload />
                        </Button>
                        <Button
                          size="sm"
                          variant={doc.isPinned ? "warning" : "outline-warning"}
                          className="me-1"
                          title={doc.isPinned ? "Unpin" : "Pin to Dashboard"}
                          onClick={() => handleToggle(doc._id, "pin")}
                        >
                          <FaThumbtack />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline-secondary"
                          className="me-1"
                          title={doc.isPublished ? "Unpublish" : "Publish"}
                          onClick={() => handleToggle(doc._id, "publish")}
                        >
                          {doc.isPublished ? <FaEyeSlash /> : <FaEye />}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline-secondary"
                          className="me-1"
                          title={doc.isArchived ? "Unarchive" : "Archive"}
                          onClick={() => handleToggle(doc._id, "archive")}
                        >
                          <FaArchive />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline-danger"
                          title="Delete"
                          onClick={() => handleDelete(doc._id)}
                        >
                          <FaTrash />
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

      {/* Upload Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title>Upload Examination Document</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleUpload}>
          <Modal.Body>
            <Row className="g-3">
              <Col md={8}>
                <Form.Label>Title *</Form.Label>
                <Form.Control
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. SPPU Semester IV Timetable"
                  required
                />
              </Col>
              <Col md={4}>
                <Form.Label>Document Type *</Form.Label>
                <Form.Select
                  value={form.documentType}
                  onChange={(e) => setForm({ ...form, documentType: e.target.value })}
                  required
                >
                  <option value="">Select type</option>
                  {config.documentTypes.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </Form.Select>
              </Col>

              <Col md={12}>
                <Form.Label>Description</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </Col>

              <Col md={4}>
                <Form.Label>Exam / Session</Form.Label>
                <Form.Control
                  value={form.examType}
                  onChange={(e) => setForm({ ...form, examType: e.target.value })}
                  placeholder="e.g. Semester End Exam - Apr 2026"
                />
              </Col>
              <Col md={4}>
                <Form.Label>Academic Year</Form.Label>
                <Form.Control
                  value={form.academicYear}
                  onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                  placeholder="e.g. 2025-26"
                />
              </Col>
              <Col md={4}>
                <Form.Label>Department</Form.Label>
                <Form.Select value={form.departmentId} onChange={(e) => handleDeptChange(e.target.value)}>
                  <option value="">All Departments</option>
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>{d.name}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>Division (optional)</Form.Label>
                <Form.Control
                  value={form.section}
                  onChange={(e) => setForm({ ...form, section: e.target.value })}
                  placeholder="e.g. A"
                />
              </Col>

              <Col md={4}>
                <Form.Label>Year</Form.Label>
                <Form.Select
                  value={form.yearId}
                  onChange={(e) => handleYearChange(e.target.value)}
                  disabled={!form.departmentId}
                >
                  <option value="">Select year</option>
                  {years.map((y) => (
                    <option key={y._id} value={y._id}>{y.name}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>Semester</Form.Label>
                <Form.Select
                  value={form.semesterId}
                  onChange={(e) => setForm({ ...form, semesterId: e.target.value })}
                  disabled={!form.yearId}
                >
                  <option value="">Select semester</option>
                  {semesters.map((s) => (
                    <option key={s._id} value={s._id}>{s.name}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>Visibility</Form.Label>
                <Form.Select value={form.visibility} onChange={(e) => setForm({ ...form, visibility: e.target.value })}>
                  {config.visibilityOptions.map((v) => (
                    <option key={v} value={v}>
                      {v.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col md={4}>
                <Form.Label>Exam Start Date</Form.Label>
                <Form.Control type="date" value={form.examStartDate} onChange={(e) => setForm({ ...form, examStartDate: e.target.value })} />
              </Col>
              <Col md={4}>
                <Form.Label>Exam End Date</Form.Label>
                <Form.Control type="date" value={form.examEndDate} onChange={(e) => setForm({ ...form, examEndDate: e.target.value })} />
              </Col>
              <Col md={4}>
                <Form.Label>Expiry Date</Form.Label>
                <Form.Control type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
              </Col>

              <Col md={12}>
                <Form.Label>
                  Attachment * <span className="text-muted small">({config.allowedExtensions.join(", ")} — max {config.maxSizeMB}MB)</span>
                </Form.Label>
                <Form.Control
                  type="file"
                  accept={config.allowedExtensions.map((e) => `.${e}`).join(",")}
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  required
                />
              </Col>

              <Col md={6}>
                <Form.Check
                  type="checkbox"
                  id="isPinned"
                  label="Pin to Dashboard"
                  checked={form.isPinned}
                  onChange={(e) => setForm({ ...form, isPinned: e.target.checked })}
                />
              </Col>
              <Col md={6}>
                <Form.Check
                  type="checkbox"
                  id="notifyOnPublish"
                  label="Send Notification"
                  checked={form.notifyOnPublish}
                  onChange={(e) => setForm({ ...form, notifyOnPublish: e.target.checked })}
                />
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="light" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Uploading..." : "Publish"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}
