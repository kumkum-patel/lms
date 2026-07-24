import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Container, Card, Table, Badge } from "react-bootstrap";
import { FaSchool, FaDoorOpen, FaBuilding, FaCalendarAlt, FaClock, FaUserTie } from "react-icons/fa";

const CLASSROOM_API = "http://localhost:5000/api/classroom-allocations";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export default function ClassroomAllocationView() {
  const [allocations, setAllocations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllocations();
  }, []);

  const fetchAllocations = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${CLASSROOM_API}/mine`, authHeader());
      setAllocations(res.data.allocations || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load classroom allocation");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container fluid className="py-4">
      <h3 className="fw-bold mb-1">
        <FaSchool className="me-2 text-primary" />
        Classroom Allocation
      </h3>
      <p className="text-muted mb-4">Room, building, floor, and timing for your upcoming exams</p>

      <Card className="border-0 shadow-sm">
        <Card.Body>
          {loading ? (
            <p className="text-muted mb-0">Loading...</p>
          ) : allocations.length === 0 ? (
            <p className="text-muted mb-0">No classroom allocation published yet.</p>
          ) : (
            <Table responsive hover className="align-middle">
              <thead>
                <tr>
                  <th>Exam</th>
                  <th><FaDoorOpen className="me-1" />Room</th>
                  <th><FaBuilding className="me-1" />Building / Floor</th>
                  <th><FaCalendarAlt className="me-1" />Date</th>
                  <th><FaClock className="me-1" />Time</th>
                  <th>Seats</th>
                  <th><FaUserTie className="me-1" />Invigilator</th>
                </tr>
              </thead>
              <tbody>
                {allocations.map((a) => (
                  <tr key={a._id}>
                    <td>
                      <div className="fw-semibold">{a.examType}</div>
                      <div className="text-muted small">
                        {a.departmentId?.name} {a.semesterId?.name ? `· ${a.semesterId.name}` : ""}
                        {a.section && ` · Div ${a.section}`}
                      </div>
                    </td>
                    <td><Badge bg="primary">{a.classroomNumber}</Badge></td>
                    <td>{[a.building, a.floor].filter(Boolean).join(" · ") || "—"}</td>
                    <td>{new Date(a.examDate).toLocaleDateString()}</td>
                    <td>{a.examTime || "—"}</td>
                    <td>{a.seatNumbers || "—"}</td>
                    <td>{a.invigilator?.userId?.name || <span className="text-muted">TBA</span>}</td>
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
