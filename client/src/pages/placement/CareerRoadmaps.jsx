import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAtssStatus, AtssLocked } from "./useAtssStatus";

const API = "http://localhost:5000/api/placement";
const SERVER_ORIGIN = "http://localhost:5000";
const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const emptyForm = { title: "", description: "", track: "", file: null };

function CareerRoadmaps() {
  const { isAtss, checked, isStaff } = useAtssStatus();
  const [roadmaps, setRoadmaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const fetchRoadmaps = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/roadmaps`, { ...authHeader(), params: { search } });
      setRoadmaps(res.data.data);
    } catch (err) {
      console.error("Fetch roadmaps failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (checked && (isAtss || isStaff)) fetchRoadmaps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked, isAtss, isStaff, search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("title", form.title);
    fd.append("description", form.description);
    fd.append("track", form.track);
    if (form.file) fd.append("file", form.file);

    try {
      await axios.post(`${API}/roadmaps`, fd, authHeader());
      setShowModal(false);
      setForm(emptyForm);
      fetchRoadmaps();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to add roadmap");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this roadmap?")) return;
    try {
      await axios.delete(`${API}/roadmaps/${id}`, authHeader());
      fetchRoadmaps();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete");
    }
  };

  const handleTrack = async (id) => {
    try {
      await axios.post(`${API}/roadmaps/${id}/track`, {}, authHeader());
      fetchRoadmaps();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update tracking");
    }
  };

  if (!checked) return <p>Checking access…</p>;
  if (!isAtss && !isStaff) return <AtssLocked />;

  return (
    <div>
      <div className="placement-page-header">
        <h2>Career Roadmaps</h2>
        {isStaff && (
          <button className="placement-btn" onClick={() => setShowModal(true)}>
            + Add Roadmap
          </button>
        )}
      </div>

      <div className="placement-toolbar">
        <input placeholder="Search track or title..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="placement-cards-grid">
        {loading ? (
          <p>Loading...</p>
        ) : roadmaps.length === 0 ? (
          <p>No roadmaps uploaded yet.</p>
        ) : (
          roadmaps.map((r) => (
            <div className="placement-card" key={r._id}>
              <div className="label">{r.track}</div>
              <div style={{ fontWeight: 600, marginBottom: 8 }}>{r.title}</div>
              {r.description && <p style={{ fontSize: 13, color: "#667085" }}>{r.description}</p>}
              <a href={`${SERVER_ORIGIN}${r.pdfUrl}`} target="_blank" rel="noreferrer" className="placement-btn secondary">
                Download PDF
              </a>
              {!isStaff && (
                <button className="placement-btn" style={{ marginLeft: 8 }} onClick={() => handleTrack(r._id)}>
                  Track Progress
                </button>
              )}
              {isStaff && (
                <button className="placement-btn danger" style={{ marginLeft: 8 }} onClick={() => handleDelete(r._id)}>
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
            <h3>Add Career Roadmap</h3>
            <form onSubmit={handleSubmit}>
              <div className="placement-form-grid">
                <label className="full-width">
                  Title
                  <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </label>
                <label className="full-width">
                  Track (e.g. Full Stack Developer)
                  <input required value={form.track} onChange={(e) => setForm({ ...form, track: e.target.value })} />
                </label>
                <label className="full-width">
                  PDF File
                  <input type="file" accept="application/pdf" onChange={(e) => setForm({ ...form, file: e.target.files[0] })} />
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
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default CareerRoadmaps;
