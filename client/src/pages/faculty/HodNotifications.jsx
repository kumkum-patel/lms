import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Container, Card, ListGroup, Badge, Form, Row, Col } from "react-bootstrap";
import {
  FaBell,
  FaChalkboardTeacher,
  FaUserGraduate,
  FaExclamationTriangle,
  FaFileAlt,
} from "react-icons/fa";

const HOD_API = "http://localhost:5000/api/hod";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const TYPE_META = {
  new_teacher: { icon: FaChalkboardTeacher, color: "info", label: "New Teacher" },
  student_admission: { icon: FaUserGraduate, color: "success", label: "Admission" },
  attendance_shortage: { icon: FaExclamationTriangle, color: "danger", label: "Attendance Shortage" },
  result_published: { icon: FaFileAlt, color: "primary", label: "Result Published" },
};

export default function HodNotifications() {
  const [items, setItems] = useState([]);
  const [days, setDays] = useState(14);
  const [loading, setLoading] = useState(true);
  const [threshold, setThreshold] = useState(75);

  useEffect(() => {
    fetchNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${HOD_API}/notifications`, { ...authHeader(), params: { days } });
      setItems(res.data.items || []);
      setThreshold(res.data.thresholdPercent || 75);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container fluid className="py-4">
      <h3 className="fw-bold mb-1">
        <FaBell className="me-2 text-primary" />
        Notifications
      </h3>
      <p className="text-muted mb-3">
        A rolling activity feed for your department(s) — new teachers, admissions, attendance shortages
        (below {threshold}%), and published results.
      </p>

      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <Row className="align-items-center">
            <Col md={4}>
              <Form.Label className="small text-muted">Show activity from the last</Form.Label>
              <Form.Select value={days} onChange={(e) => setDays(Number(e.target.value))}>
                <option value={7}>7 days</option>
                <option value={14}>14 days</option>
                <option value={30}>30 days</option>
                <option value={90}>90 days</option>
              </Form.Select>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <Card className="border-0 shadow-sm">
        <Card.Body>
          {loading ? (
            <p className="text-muted mb-0">Loading...</p>
          ) : items.length === 0 ? (
            <p className="text-muted mb-0">No notifications for this period.</p>
          ) : (
            <ListGroup variant="flush">
              {items.map((item, idx) => {
                const meta = TYPE_META[item.type] || { icon: FaBell, color: "secondary", label: "Update" };
                const Icon = meta.icon;
                return (
                  <ListGroup.Item key={idx} className="d-flex justify-content-between align-items-start">
                    <div className="d-flex align-items-start">
                      <Icon className={`me-2 mt-1 text-${meta.color}`} />
                      <div>
                        <Badge bg={meta.color} className="mb-1">
                          {meta.label}
                        </Badge>
                        <div>{item.message}</div>
                      </div>
                    </div>
                    <span className="text-muted small text-nowrap ms-3">
                      {item.time ? new Date(item.time).toLocaleString() : "Current"}
                    </span>
                  </ListGroup.Item>
                );
              })}
            </ListGroup>
          )}
        </Card.Body>
      </Card>
    </Container>
  );
}
