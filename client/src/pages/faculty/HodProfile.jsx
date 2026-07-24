import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Container, Card, Row, Col, Badge } from "react-bootstrap";
import { FaUserCircle, FaEnvelope, FaPhone, FaIdBadge, FaBuilding, FaGraduationCap } from "react-icons/fa";

const HOD_API = "http://localhost:5000/api/hod";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

function Field({ icon: Icon, label, value }) {
  return (
    <div className="d-flex align-items-start mb-3">
      <Icon className="text-primary me-3 mt-1" />
      <div>
        <div className="text-muted small">{label}</div>
        <div className="fw-semibold">{value}</div>
      </div>
    </div>
  );
}

export default function HodProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${HOD_API}/profile`, authHeader());
      setProfile(res.data.profile);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Container fluid className="py-4">
        <p className="text-muted">Loading profile...</p>
      </Container>
    );
  }

  if (!profile) {
    return (
      <Container fluid className="py-4">
        <p className="text-danger">Failed to load your profile.</p>
      </Container>
    );
  }

  return (
    <Container fluid className="py-4">
      <h3 className="fw-bold mb-1">
        <FaUserCircle className="me-2 text-primary" />
        My Profile
      </h3>
      <p className="text-muted mb-4">Your HOD profile — view only</p>

      <Row className="g-4">
        <Col lg={6}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <h5 className="fw-bold mb-3">{profile.name}</h5>
              <Badge bg="primary" className="mb-3">{profile.designation}</Badge>

              <Field icon={FaEnvelope} label="Email" value={profile.email} />
              <Field icon={FaPhone} label="Phone" value={profile.phone} />
              <Field icon={FaIdBadge} label="Teacher ID" value={profile.teacherId} />
              <Field icon={FaGraduationCap} label="Qualification" value={profile.qualification} />
            </Card.Body>
          </Card>
        </Col>

        <Col lg={6}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <h6 className="fw-bold mb-3">
                <FaBuilding className="me-2 text-primary" />
                Departments Assigned
              </h6>
              {profile.departmentsAssigned?.length > 0 ? (
                profile.departmentsAssigned.map((d) => (
                  <div key={d._id} className="d-flex justify-content-between align-items-center border-bottom py-2">
                    <div>
                      <div className="fw-semibold">{d.name}</div>
                      {d.departmentCode && <div className="text-muted small">{d.departmentCode}</div>}
                    </div>
                    <Badge bg={d.status === "active" ? "success" : "secondary"}>{d.status || "active"}</Badge>
                  </div>
                ))
              ) : (
                <p className="text-muted mb-0">No departments assigned.</p>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}
