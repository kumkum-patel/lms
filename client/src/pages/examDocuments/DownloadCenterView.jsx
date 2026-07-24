import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Container, Card, Row, Col, Button, Badge } from "react-bootstrap";
import {
  FaDownload, FaCalendarAlt, FaListOl, FaTicketAlt, FaBullhorn,
  FaFileAlt, FaClipboardList, FaFlask, FaQuestionCircle,
} from "react-icons/fa";

const EXAM_DOC_API = "http://localhost:5000/api/exam-documents";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const CATEGORY_ICONS = {
  timetable: FaCalendarAlt,
  roll_number_sheet: FaListOl,
  hall_ticket: FaTicketAlt,
  circulars: FaFileAlt,
  notice: FaBullhorn,
  assignment: FaClipboardList,
  practical_schedule: FaFlask,
  question_pattern: FaQuestionCircle,
};

export default function DownloadCenterView() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCenter();
  }, []);

  const fetchCenter = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${EXAM_DOC_API}/download-center`, authHeader());
      setCategories(res.data.categories || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load Download Center");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (doc) => {
    window.open(`${EXAM_DOC_API}/${doc._id}/access-download`, "_blank");
  };

  return (
    <Container fluid className="py-4">
      <h3 className="fw-bold mb-1">
        <FaDownload className="me-2 text-primary" />
        Download Center
      </h3>
      <p className="text-muted mb-4">All your exam documents, grouped by category</p>

      {loading ? (
        <p className="text-muted">Loading...</p>
      ) : (
        <Row className="g-3">
          {categories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.key] || FaFileAlt;
            return (
              <Col md={6} lg={4} key={cat.key}>
                <Card className="border-0 shadow-sm h-100">
                  <Card.Body>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h6 className="fw-bold mb-0">
                        <Icon className="me-2 text-primary" />
                        {cat.label}
                      </h6>
                      <Badge bg="light" text="dark" className="border">{cat.totalCount}</Badge>
                    </div>

                    {cat.latest.length === 0 ? (
                      <p className="text-muted small mb-0">Nothing available yet.</p>
                    ) : (
                      <ul className="list-unstyled mb-0">
                        {cat.latest.map((doc) => (
                          <li key={doc._id} className="d-flex justify-content-between align-items-center border-bottom py-2">
                            <div className="pe-2">
                              <div className="small fw-semibold">{doc.title}</div>
                              <div className="text-muted small">{new Date(doc.publishDate).toLocaleDateString()}</div>
                            </div>
                            <Button size="sm" variant="outline-primary" onClick={() => handleDownload(doc)}>
                              <FaDownload />
                            </Button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card.Body>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}
    </Container>
  );
}
