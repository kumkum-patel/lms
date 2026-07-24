import React, { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost:5000/api/placement";
const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const emptyForm = { companyName: "", jobRole: "", eligibility: "", package: "", lastDate: "", registrationLink: "", location: "" };

function ExternalJobDrives() {
  const user = JSON.parse(localStorage.getItem("user"));
  const isStaff = ["tpo", "admin", "super_admin"].includes(user?.role);

  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const fetchDrives = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/external-drives`, authHeader());
      setDrives(res.data.data);
    } catch (err) {
      console.error("Fetch external drives failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrives();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/external-drives`, form, authHeader());
      setShowModal(false);
      setForm(emptyForm);
      fetchDrives();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to add external drive");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this external drive?")) return;
    try {
      await axios.delete(`${API}/external-drives/${id}`, authHeader());
      fetchDrives();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete");
    }
  };

  return (
    <div>
      <div className="placement-page-header">
        <h2>External Job Drives</h2>
        {isStaff && (
          <button className="placement-btn" onClick={() => setShowModal(true)}>
            + Add External Drive
          </button>
        )}
      </div>

      <div className="placement-table-wrap">
        <table className="placement-table">
          <thead>
            <tr>
              <th>Company</th>
              <th>Role</th>
              <th>Eligibility</th>
              <th>Package</th>
              <th>Last Date</th>
              <th>Location</th>
              <th>Apply</th>
              {isStaff && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8}>Loading...</td>
              </tr>
            ) : drives.length === 0 ? (
              <tr>
                <td colSpan={8}>No external drives posted yet.</td>
              </tr>
            ) : (
              drives.map((d) => (
                <tr key={d._id}>
                  <td>{d.companyName}</td>
                  <td>{d.jobRole || "—"}</td>
                  <td>{d.eligibility || "—"}</td>
                  <td>{d.package || "—"}</td>
                  <td>{new Date(d.lastDate).toLocaleDateString()}</td>
                  <td>{d.location || "—"}</td>
                  <td>
                    <a href={d.registrationLink} target="_blank" rel="noreferrer" className="placement-btn">
                      Apply
                    </a>
                  </td>
                  {isStaff && (
                    <td>
                      <button className="placement-btn danger" onClick={() => handleDelete(d._id)}>
                        Delete
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="placement-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="placement-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Add External Job Drive</h3>
            <form onSubmit={handleSubmit}>
              <div className="placement-form-grid">
                <label>
                  Company Name
                  <input required value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
                </label>
                <label>
                  Job Role
                  <input value={form.jobRole} onChange={(e) => setForm({ ...form, jobRole: e.target.value })} />
                </label>
                <label>
                  Eligibility
                  <input value={form.eligibility} onChange={(e) => setForm({ ...form, eligibility: e.target.value })} />
                </label>
                <label>
                  Package
                  <input value={form.package} onChange={(e) => setForm({ ...form, package: e.target.value })} placeholder="e.g. 6-8 LPA" />
                </label>
                <label>
                  Last Date
                  <input required type="date" value={form.lastDate} onChange={(e) => setForm({ ...form, lastDate: e.target.value })} />
                </label>
                <label>
                  Location
                  <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                </label>
                <label className="full-width">
                  Registration Link
                  <input
                    required
                    value={form.registrationLink}
                    onChange={(e) => setForm({ ...form, registrationLink: e.target.value })}
                  />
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

export default ExternalJobDrives;
