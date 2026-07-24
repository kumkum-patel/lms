import React, { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost:5000/api/placement";
const SERVER_ORIGIN = "http://localhost:5000";
const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const emptyForm = {
  title: "", trainer: "", description: "", date: "", time: "",
  venue: "", onlineLink: "", visibleTo: "all", requiresRegistration: false, file: null,
};

function TrainingSessions() {
  const user = JSON.parse(localStorage.getItem("user"));
  const isStaff = ["tpo", "admin", "super_admin"].includes(user?.role);
  const isStudent = user?.role === "student";

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/training-sessions`, authHeader());
      setSessions(res.data.data);
    } catch (err) {
      console.error("Fetch training sessions failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      if (key === "file") {
        if (value) fd.append("attachment", value);
      } else {
        fd.append(key, value);
      }
    });
    try {
      await axios.post(`${API}/training-sessions`, fd, authHeader());
      setShowModal(false);
      setForm(emptyForm);
      fetchSessions();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create session");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this training session?")) return;
    try {
      await axios.delete(`${API}/training-sessions/${id}`, authHeader());
      fetchSessions();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete");
    }
  };

  const handleRegister = async (id) => {
    try {
      await axios.post(`${API}/training-sessions/${id}/register`, {}, authHeader());
      fetchSessions();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to register");
    }
  };

  return (
    <div>
      <div className="placement-page-header">
        <h2>Training Sessions</h2>
        {isStaff && (
          <button className="placement-btn" onClick={() => setShowModal(true)}>
            + New Session
          </button>
        )}
      </div>

      <div className="placement-cards-grid">
        {loading ? (
          <p>Loading...</p>
        ) : sessions.length === 0 ? (
          <p>No training sessions scheduled yet.</p>
        ) : (
          sessions.map((s) => (
            <div className="placement-card" key={s._id}>
              <div className="label">
                {new Date(s.date).toLocaleDateString()} {s.time && `• ${s.time}`}
              </div>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>{s.title}</div>
              {s.trainer && <p style={{ fontSize: 13, margin: 0 }}>By {s.trainer}</p>}
              {s.description && <p style={{ fontSize: 13, color: "#667085" }}>{s.description}</p>}
              <span className={`placement-badge ${s.visibleTo === "atss" ? "ongoing" : "upcoming"}`}>
                {s.visibleTo === "atss" ? "ATSS Only" : "All Students"}
              </span>{" "}
              {isStaff && <span style={{ fontSize: 12, color: "#667085" }}>{s.registeredCount} registered</span>}

              {s.requiresRegistration && !s.isRegistered && !isStaff && (
                <p style={{ fontSize: 12, color: "#b45309", marginTop: 6 }}>Register to see venue/link details.</p>
              )}
              {(s.venue || s.onlineLink) && (
                <p style={{ fontSize: 13, marginTop: 6 }}>
                  {s.venue && <>Venue: {s.venue}<br /></>}
                  {s.onlineLink && (
                    <a href={s.onlineLink} target="_blank" rel="noreferrer">
                      Join Online
                    </a>
                  )}
                </p>
              )}
              {s.attachment && (
                <a href={`${SERVER_ORIGIN}${s.attachment}`} target="_blank" rel="noreferrer" className="placement-btn secondary" style={{ marginTop: 6, display: "inline-block" }}>
                  View Attachment
                </a>
              )}

              <div style={{ marginTop: 10 }}>
                {isStudent && s.requiresRegistration && !s.isRegistered && (
                  <button className="placement-btn" onClick={() => handleRegister(s._id)}>
                    Register
                  </button>
                )}
                {isStudent && s.isRegistered && <span className="placement-badge completed">Registered</span>}
                {isStaff && (
                  <button className="placement-btn danger" onClick={() => handleDelete(s._id)}>
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="placement-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="placement-modal" onClick={(e) => e.stopPropagation()}>
            <h3>New Training Session</h3>
            <form onSubmit={handleSubmit}>
              <div className="placement-form-grid">
                <label className="full-width">
                  Title
                  <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </label>
                <label>
                  Trainer
                  <input value={form.trainer} onChange={(e) => setForm({ ...form, trainer: e.target.value })} />
                </label>
                <label>
                  Date
                  <input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                </label>
                <label>
                  Time
                  <input value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} placeholder="e.g. 3:00 PM" />
                </label>
                <label>
                  Venue
                  <input value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} />
                </label>
                <label>
                  Online Link
                  <input value={form.onlineLink} onChange={(e) => setForm({ ...form, onlineLink: e.target.value })} />
                </label>
                <label>
                  Visible To
                  <select value={form.visibleTo} onChange={(e) => setForm({ ...form, visibleTo: e.target.value })}>
                    <option value="all">All Students</option>
                    <option value="atss">ATSS Only</option>
                  </select>
                </label>
                <label style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={form.requiresRegistration}
                    onChange={(e) => setForm({ ...form, requiresRegistration: e.target.checked })}
                  />
                  Requires Registration
                </label>
                <label className="full-width">
                  Attachment
                  <input type="file" onChange={(e) => setForm({ ...form, file: e.target.files[0] })} />
                </label>
                <label className="full-width">
                  Description
                  <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </label>
              </div>
              <div className="placement-modal-actions">
                <button type="button" className="placement-btn secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="placement-btn">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default TrainingSessions;
