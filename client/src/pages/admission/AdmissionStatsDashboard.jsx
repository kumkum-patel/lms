import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  FaInbox,
  FaPhoneAlt,
  FaSyncAlt,
  FaCheckCircle,
  FaTimesCircle,
  FaUserGraduate,
} from "react-icons/fa";
import "../admin/style/dashboard.css";

const API = "http://localhost:5000/api";

function AdmissionStatsDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    total: 0,
    new: 0,
    contacted: 0,
    followUp: 0,
    approved: 0,
    rejected: 0,
    admissionCompleted: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`${API}/enquiries/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) setStats(res.data.stats);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load dashboard stats");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const cards = [
    { label: "Total Enquiries", value: stats.total, icon: <FaInbox />, color: "blue" },
    { label: "New Enquiries", value: stats.new, icon: <FaUserGraduate />, color: "purple" },
    { label: "Contacted", value: stats.contacted, icon: <FaPhoneAlt />, color: "orange" },
    { label: "Follow Up", value: stats.followUp, icon: <FaSyncAlt />, color: "orange" },
    { label: "Approved", value: stats.approved, icon: <FaCheckCircle />, color: "green" },
    { label: "Rejected", value: stats.rejected, icon: <FaTimesCircle />, color: "blue" },
    { label: "Admission Completed", value: stats.admissionCompleted, icon: <FaCheckCircle />, color: "green" },
  ];

  return (
    <div className="dashboard-container">
      <div className="mb-4">
        <h2 className="fw-bold">Admission Dashboard</h2>
        <p className="text-muted">Overview of admission enquiries</p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <div className="text-center text-muted py-5">Loading stats...</div>
      ) : (
        <div className="row g-3 mb-4">
          {cards.map((c) => (
            <div className="col-md-3" key={c.label}>
              <div className="stat-card">
                <div>
                  <p>{c.label}</p>
                  <h3>{c.value}</h3>
                </div>
                <div className={`stat-icon ${c.color}`}>{c.icon}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card custom-card mt-2 p-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold mb-0">Quick Actions</h5>
        </div>
        <button
          className="btn text-white"
          style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "10px", width: "fit-content" }}
          onClick={() => navigate("/admission/enquiries")}
        >
          View All Enquiries
        </button>
      </div>
    </div>
  );
}

export default AdmissionStatsDashboard;
