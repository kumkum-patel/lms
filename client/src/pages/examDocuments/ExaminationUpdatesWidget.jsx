import React, { useEffect, useState } from "react";
import axios from "axios";
import { Card, Badge, Button } from "react-bootstrap";
import { Link } from "react-router-dom";
import { FaBullhorn, FaCalendarAlt, FaDownload, FaClock } from "react-icons/fa";

const EXAM_DOC_API = "http://localhost:5000/api/exam-documents";
const CLASSROOM_API = "http://localhost:5000/api/classroom-allocations";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

// Which Download Center categories feed this widget's "latest updates" list
const WIDGET_CATEGORIES = ["notice", "timetable", "roll_number_sheet", "circulars"];

/**
 * @param {"student"|"faculty"} role - determines the /download-center link target
 */
export default function ExaminationUpdatesWidget({ role = "student" }) {
  const [upcomingExams, setUpcomingExams] = useState([]);
  const [latestItems, setLatestItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWidgetData();
  }, []);

  const fetchWidgetData = async () => {
    setLoading(true);
    try {
      const [centerRes, allocRes] = await Promise.all([
        axios.get(`${EXAM_DOC_API}/download-center`, authHeader()),
        axios.get(`${CLASSROOM_API}/mine`, authHeader()).catch(() => ({ data: { allocations: [] } })),
      ]);

      const categories = (centerRes.data.categories || []).filter((c) => WIDGET_CATEGORIES.includes(c.key));
      const flattened = categories
        .flatMap((c) => c.latest.map((doc) => ({ ...doc, categoryLabel: c.label })))
        .sort((a, b) => new Date(b.publishDate) - new Date(a.publishDate))
        .slice(0, 5);
      setLatestItems(flattened);

      const upcoming = (allocRes.data.allocations || [])
        .filter((a) => new Date(a.examDate) >= new Date(new Date().toDateString()))
        .sort((a, b) => new Date(a.examDate) - new Date(b.examDate))
        .slice(0, 3);
      setUpcomingExams(upcoming);
    } catch (err) {
      // Widget failing to load shouldn't break the rest of the dashboard —
      // fail quietly to an empty state rather than throwing a toast on
      // every visit to the main landing page.
      console.error("Examination widget error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (doc) => {
    window.open(`${EXAM_DOC_API}/${doc._id}/access-download`, "_blank");
  };

  return (
    <Card className="border-0 shadow-sm">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h6 className="fw-bold mb-0">
            <FaBullhorn className="me-2 text-primary" />
            Examination Updates
          </h6>
          <Link to={`/${role}/download-center`} className="small">View Download Center</Link>
        </div>

        {loading ? (
          <p className="text-muted small mb-0">Loading...</p>
        ) : (
          <>
            {upcomingExams.length > 0 && (
              <div className="mb-3">
                <div className="text-muted small fw-semibold mb-1">
                  <FaClock className="me-1" />UPCOMING EXAMS
                </div>
                {upcomingExams.map((a) => (
                  <div key={a._id} className="d-flex justify-content-between small border-bottom py-1">
                    <span>{a.examType} — Room {a.classroomNumber}</span>
                    <span className="text-muted">{new Date(a.examDate).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="text-muted small fw-semibold mb-1">
              <FaCalendarAlt className="me-1" />LATEST UPDATES
            </div>
            {latestItems.length === 0 ? (
              <p className="text-muted small mb-0">No recent exam documents.</p>
            ) : (
              latestItems.map((doc) => (
                <div key={doc._id} className="d-flex justify-content-between align-items-center border-bottom py-2">
                  <div className="pe-2">
                    <div className="small fw-semibold">{doc.title}</div>
                    <Badge bg="light" text="dark" className="border small">{doc.categoryLabel}</Badge>
                  </div>
                  <Button size="sm" variant="outline-primary" onClick={() => handleDownload(doc)}>
                    <FaDownload />
                  </Button>
                </div>
              ))
            )}
          </>
        )}
      </Card.Body>
    </Card>
  );
}
