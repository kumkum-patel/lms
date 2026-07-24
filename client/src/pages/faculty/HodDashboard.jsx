import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Container, Row, Col, Card, Badge } from "react-bootstrap";
import {
  FaUserGraduate,
  FaChalkboardTeacher,
  FaSchool,
  FaClipboardCheck,
  FaChartLine,
  FaHourglassHalf,
  FaBuilding,
} from "react-icons/fa";

const HOD_API = "http://localhost:5000/api/hod";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

function StatCard({ label, value, icon: Icon, color, suffix = "" }) {
  return (
    <Card className="border-0 shadow-sm h-100">
      <Card.Body className="d-flex align-items-center justify-content-between">
        <div>
          <p className="text-muted mb-1 small">{label}</p>
          <h3 className="fw-bold mb-0">
            {value == null ? "—" : `${value}${suffix}`}
          </h3>
        </div>
        <div
          className="d-flex align-items-center justify-content-center rounded-circle"
          style={{ width: 48, height: 48, background: color }}
        >
          <Icon size={20} color="#fff" />
        </div>
      </Card.Body>
    </Card>
  );
}

export default function HodDashboard() {
  const [departments, setDepartments] = useState([]);
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    setLoading(true);
    setErrored(false);
    try {
      const res = await axios.get(`${HOD_API}/dashboard`, authHeader());
      setDepartments(res.data.departments || []);
      setStats(res.data.stats);
      setActivities(res.data.activities || []);
    } catch (err) {
      setErrored(true);
      toast.error(err.response?.data?.message || "Failed to load HOD dashboard");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Container fluid className="py-4">
        <p className="text-muted">Loading HOD dashboard...</p>
      </Container>
    );
  }

  if (errored) {
    return (
      <Container fluid className="py-4">
        <Card className="border-0 shadow-sm">
          <Card.Body>
            <p className="mb-0 text-danger">
              You don't have HOD access, or something went wrong loading your dashboard.
            </p>
          </Card.Body>
        </Card>
      </Container>
    );
  }

  return (
    <Container fluid className="py-4">
      <div className="mb-4">
        <h3 className="fw-bold mb-1">HOD Dashboard</h3>
        <div className="text-muted">
          <FaBuilding className="me-1" />
          Managing:{" "}
          {departments.map((d, i) => (
            <Badge bg="light" text="dark" className="border me-1" key={d._id}>
              {d.name}
            </Badge>
          ))}
        </div>
      </div>

      <Row className="g-3 mb-4">
        <Col md={4} lg={2}>
          <StatCard label="Total Students" value={stats?.totalStudents} icon={FaUserGraduate} color="#4f46e5" />
        </Col>
        <Col md={4} lg={2}>
          <StatCard label="Total Teachers" value={stats?.totalTeachers} icon={FaChalkboardTeacher} color="#0891b2" />
        </Col>
        <Col md={4} lg={2}>
          <StatCard label="Total Classes" value={stats?.totalClasses} icon={FaSchool} color="#059669" />
        </Col>
        <Col md={4} lg={2}>
          <StatCard label="Attendance" value={stats?.attendancePercent} suffix="%" icon={FaClipboardCheck} color="#d97706" />
        </Col>
        <Col md={4} lg={2}>
          <StatCard label="Avg Marks" value={stats?.averageMarksPercent} suffix="%" icon={FaChartLine} color="#7c3aed" />
        </Col>
        <Col md={4} lg={2}>
          <StatCard label="Pending Approvals" value={stats?.pendingApprovals} icon={FaHourglassHalf} color="#dc2626" />
        </Col>
      </Row>

      <Card className="border-0 shadow-sm">
        <Card.Body>
          <h5 className="fw-bold mb-3">Recent Activity</h5>
          {activities.length === 0 ? (
            <p className="text-muted mb-0">No recent activity for your departments yet.</p>
          ) : (
            <ul className="list-unstyled mb-0">
              {activities.map((a, idx) => (
                <li key={idx} className="d-flex justify-content-between border-bottom py-2 small">
                  <span>{a.message}</span>
                  <span className="text-muted">{new Date(a.time).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </Card.Body>
      </Card>
    </Container>
  );
}
