import React, { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost:5000/api/placement";
const SERVER_ORIGIN = "http://localhost:5000";
const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const NOTICE_TYPES = [
  { value: "company_visit", label: "Company Visit" },
  { value: "job_fair", label: "Job Fair" },
  { value: "placement_drive", label: "Placement Drive" },
  { value: "internship", label: "Internship" },
  { value: "off_campus_drive", label: "Off Campus Drive" },
  { value: "mega_drive", label: "Mega Drive" },
  { value: "walk_in", label: "Walk-in" },
];

const emptyForm = { title: "", noticeType: "placement_drive", description: "", companyName: "", eventDate: "", file: null };

function CompanyNotices() {
  const user = JSON.parse(localStorage.getItem("user"));
  const isStaff = ["tpo", "admin", "super_admin"].includes(user?.role);

  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [noticeType, setNoticeType] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const fetchNotices = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/company-notices`, { ...authHeader(), params: { noticeType } });
      setNotices(res.data.data);
    } catch (err) {
      console.error("Fetch company notices failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noticeType]);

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
      await axios.post(`${API}/company-notices`, fd, authHeader());
      setShowModal(false);
      setForm(emptyForm);
      fetchNotices();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to post notice");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this notice?")) return;
    try {
      await axios.delete(`${API}/company-notices/${id}`, authHeader());
      fetchNotices();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete");
    }
  };

  return (
    <div>
      <div className="placement-page-header">
        <h2>Company Notices</h2>
        {isStaff && (
          <button className="placement-btn" onClick={() => setShowModal(true)}>
            + Post Notice
          </button>
        )}
      </div>

      <div className="placement-toolbar">
        <select value={noticeType} onChange={(e) => setNoticeType(e.target.value)}>
          <option value="">All Types</option>
          {NOTICE_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      <div className="placement-cards-grid">
        {loading ? (
          <p>Loading...</p>
        ) : notices.length === 0 ? (
          <p>No notices posted yet.</p>
        ) : (
          notices.map((n) => (
            <div className="placement-card" key={n._id}>
              <div className="label">{NOTICE_TYPES.find((t) => t.value === n.noticeType)?.label}</div>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>{n.title}</div>
              {n.companyName && <p style={{ fontSize: 13, margin: 0 }}>{n.companyName}</p>}
              {n.eventDate && (
                <p style={{ fontSize: 13, color: "#667085", margin: "4px 0" }}>
                  {new Date(n.eventDate).toLocaleDateString()}
                </p>
              )}
              {n.description && <p style={{ fontSize: 13, color: "#667085" }}>{n.description}</p>}
              {n.attachment && (
                <a href={`${SERVER_ORIGIN}${n.attachment}`} target="_blank" rel="noreferrer" className="placement-btn secondary">
                  View Attachment
                </a>
              )}
              {isStaff && (
                <button className="placement-btn danger" style={{ marginLeft: 8 }} onClick={() => handleDelete(n._id)}>
                  Delete
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="placement-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="placement-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Post Company Notice</h3>
            <form onSubmit={handleSubmit}>
              <div className="placement-form-grid">
                <label className="full-width">
                  Title
                  <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </label>
                <label>
                  Notice Type
                  <select value={form.noticeType} onChange={(e) => setForm({ ...form, noticeType: e.target.value })}>
                    {NOTICE_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Company Name
                  <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
                </label>
                <label>
                  Event Date
                  <input type="date" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} />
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
                  Post
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default CompanyNotices;
