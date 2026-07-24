import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAtssStatus, AtssLocked } from "./useAtssStatus";

const API = "http://localhost:5000/api/placement";
const SERVER_ORIGIN = "http://localhost:5000";
const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const CATEGORIES = [
  { value: "hr_interview", label: "HR Interview" },
  { value: "technical_interview", label: "Technical Interview" },
  { value: "aptitude", label: "Aptitude" },
  { value: "group_discussion", label: "Group Discussion" },
  { value: "coding_interview", label: "Coding Interview" },
  { value: "mock_interview", label: "Mock Interview" },
];

const emptyForm = { title: "", description: "", category: "hr_interview", resourceType: "pdf", youtubeLink: "", file: null };

function InterviewPreparation() {
  const { isAtss, checked, isStaff } = useAtssStatus();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const fetchResources = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/interview-resources`, { ...authHeader(), params: { category } });
      setResources(res.data.data);
    } catch (err) {
      console.error("Fetch interview resources failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (checked && (isAtss || isStaff)) fetchResources();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked, isAtss, isStaff, category]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("title", form.title);
    fd.append("description", form.description);
    fd.append("category", form.category);
    fd.append("resourceType", form.resourceType);
    if (form.resourceType === "youtube_link") fd.append("youtubeLink", form.youtubeLink);
    if (form.file) fd.append("file", form.file);

    try {
      await axios.post(`${API}/interview-resources`, fd, authHeader());
      setShowModal(false);
      setForm(emptyForm);
      fetchResources();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to add resource");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this resource?")) return;
    try {
      await axios.delete(`${API}/interview-resources/${id}`, authHeader());
      fetchResources();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete");
    }
  };

  if (!checked) return <p>Checking access…</p>;
  if (!isAtss && !isStaff) return <AtssLocked />;

  return (
    <div>
      <div className="placement-page-header">
        <h2>Interview Preparation</h2>
        {isStaff && (
          <button className="placement-btn" onClick={() => setShowModal(true)}>
            + Add Resource
          </button>
        )}
      </div>

      <div className="placement-toolbar">
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="placement-cards-grid">
        {loading ? (
          <p>Loading...</p>
        ) : resources.length === 0 ? (
          <p>No resources yet in this category.</p>
        ) : (
          resources.map((r) => (
            <div className="placement-card" key={r._id}>
              <div className="label">{CATEGORIES.find((c) => c.value === r.category)?.label}</div>
              <div style={{ fontWeight: 600, marginBottom: 8 }}>{r.title}</div>
              {r.description && <p style={{ fontSize: 13, color: "#667085" }}>{r.description}</p>}
              {r.resourceType === "youtube_link" ? (
                <a href={r.youtubeLink} target="_blank" rel="noreferrer" className="placement-btn secondary">
                  Watch on YouTube
                </a>
              ) : (
                <a href={`${SERVER_ORIGIN}${r.fileUrl}`} target="_blank" rel="noreferrer" className="placement-btn secondary">
                  Open File
                </a>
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
            <h3>Add Interview Resource</h3>
            <form onSubmit={handleSubmit}>
              <div className="placement-form-grid">
                <label className="full-width">
                  Title
                  <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </label>
                <label>
                  Category
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Resource Type
                  <select value={form.resourceType} onChange={(e) => setForm({ ...form, resourceType: e.target.value })}>
                    <option value="pdf">PDF</option>
                    <option value="ppt">PPT</option>
                    <option value="notes">Notes (Doc)</option>
                    <option value="video_file">Video File</option>
                    <option value="youtube_link">YouTube Link</option>
                  </select>
                </label>
                {form.resourceType === "youtube_link" ? (
                  <label className="full-width">
                    YouTube Link
                    <input
                      required
                      value={form.youtubeLink}
                      onChange={(e) => setForm({ ...form, youtubeLink: e.target.value })}
                    />
                  </label>
                ) : (
                  <label className="full-width">
                    File
                    <input type="file" onChange={(e) => setForm({ ...form, file: e.target.files[0] })} />
                  </label>
                )}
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

export default InterviewPreparation;
