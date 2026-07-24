import React, { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost:5000/api/placement";
const SERVER_ORIGIN = "http://localhost:5000";
const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const emptyForm = {
  companyName: "",
  website: "",
  description: "",
  industry: "",
  packageMin: "",
  packageMax: "",
  hiringStatus: "hiring",
  priority: "medium",
  displayOrder: 0,
  isActive: true,
  logoFile: null,
};

function HiringPartners() {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const fetchPartners = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/hiring-partners`, {
        ...authHeader(),
        params: { all: true, search },
      });
      setPartners(res.data.data);
    } catch (err) {
      console.error("Fetch hiring partners failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (partner) => {
    setEditingId(partner._id);
    setForm({
      companyName: partner.companyName,
      website: partner.website || "",
      description: partner.description || "",
      industry: partner.industry || "",
      packageMin: partner.packageRange?.min || "",
      packageMax: partner.packageRange?.max || "",
      hiringStatus: partner.hiringStatus,
      priority: partner.priority,
      displayOrder: partner.displayOrder,
      isActive: partner.isActive,
      logoFile: null,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      if (key === "logoFile") {
        if (value) fd.append("logo", value);
      } else {
        fd.append(key, value);
      }
    });

    try {
      if (editingId) {
        await axios.put(`${API}/hiring-partners/${editingId}`, fd, authHeader());
      } else {
        await axios.post(`${API}/hiring-partners`, fd, authHeader());
      }
      setShowModal(false);
      fetchPartners();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save hiring partner");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this hiring partner?")) return;
    try {
      await axios.delete(`${API}/hiring-partners/${id}`, authHeader());
      fetchPartners();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete");
    }
  };

  const handleToggleVisibility = async (id) => {
    try {
      await axios.patch(`${API}/hiring-partners/${id}/toggle-visibility`, {}, authHeader());
      fetchPartners();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to toggle visibility");
    }
  };

  return (
    <div>
      <div className="placement-page-header">
        <h2>Hiring Partners</h2>
        <button className="placement-btn" onClick={openAddModal}>
          + Add Company
        </button>
      </div>

      <div className="placement-toolbar">
        <input
          placeholder="Search company..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="placement-table-wrap">
        <table className="placement-table">
          <thead>
            <tr>
              <th>Logo</th>
              <th>Company</th>
              <th>Industry</th>
              <th>Package Range</th>
              <th>Status</th>
              <th>Order</th>
              <th>Visible</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8}>Loading...</td>
              </tr>
            ) : partners.length === 0 ? (
              <tr>
                <td colSpan={8}>No hiring partners yet.</td>
              </tr>
            ) : (
              partners.map((p) => (
                <tr key={p._id}>
                  <td>
                    {p.logo ? (
                      <img className="placement-avatar" src={`${SERVER_ORIGIN}${p.logo}`} alt={p.companyName} />
                    ) : (
                      <div className="placement-avatar" />
                    )}
                  </td>
                  <td>{p.companyName}</td>
                  <td>{p.industry || "—"}</td>
                  <td>
                    {p.packageRange?.min || 0}–{p.packageRange?.max || 0} LPA
                  </td>
                  <td>{p.hiringStatus}</td>
                  <td>{p.displayOrder}</td>
                  <td>
                    <button className="placement-btn secondary" onClick={() => handleToggleVisibility(p._id)}>
                      {p.isActive ? "Visible" : "Hidden"}
                    </button>
                  </td>
                  <td>
                    <button className="placement-btn secondary" onClick={() => openEditModal(p)}>
                      Edit
                    </button>{" "}
                    <button className="placement-btn danger" onClick={() => handleDelete(p._id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="placement-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="placement-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{editingId ? "Edit Hiring Partner" : "Add Hiring Partner"}</h3>
            <form onSubmit={handleSubmit}>
              <div className="placement-form-grid">
                <label className="full-width">
                  Company Name
                  <input
                    required
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  />
                </label>

                <label>
                  Website
                  <input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
                </label>

                <label>
                  Industry
                  <input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
                </label>

                <label>
                  Package Min (LPA)
                  <input
                    type="number"
                    value={form.packageMin}
                    onChange={(e) => setForm({ ...form, packageMin: e.target.value })}
                  />
                </label>

                <label>
                  Package Max (LPA)
                  <input
                    type="number"
                    value={form.packageMax}
                    onChange={(e) => setForm({ ...form, packageMax: e.target.value })}
                  />
                </label>

                <label>
                  Hiring Status
                  <select
                    value={form.hiringStatus}
                    onChange={(e) => setForm({ ...form, hiringStatus: e.target.value })}
                  >
                    <option value="hiring">Hiring</option>
                    <option value="not_hiring">Not Hiring</option>
                    <option value="upcoming">Upcoming</option>
                  </select>
                </label>

                <label>
                  Priority
                  <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </label>

                <label>
                  Display Order
                  <input
                    type="number"
                    value={form.displayOrder}
                    onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
                  />
                </label>

                <label className="full-width">
                  Logo
                  <input type="file" accept="image/*" onChange={(e) => setForm({ ...form, logoFile: e.target.files[0] })} />
                </label>

                <label className="full-width">
                  Description
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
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

export default HiringPartners;
