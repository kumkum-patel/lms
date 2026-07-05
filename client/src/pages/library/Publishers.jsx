import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaPlus, FaEdit, FaTrash, FaBuilding, FaGlobe } from "react-icons/fa";
import ConfirmDialog from "../../components/common_files/ConfirmDialog";
import "../admin/style/dashboard.css";
import "./style/library.css";

const API = "http://localhost:5000/api/library";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const emptyForm = { name: "", address: "", contact: "", email: "", website: "" };

function Publishers() {
  const [publishers, setPublishers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);

  const fetchPublishers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API}/publishers`, authHeader());
      setPublishers(res.data.publishers || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load publishers");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPublishers(); }, [fetchPublishers]);

  const openAdd = () => { setEditing(null); setFormData(emptyForm); setFormError(""); setShowForm(true); };
  const openEdit = (p) => {
    setEditing(p);
    setFormData({
      name: p.name,
      address: p.address || "",
      contact: p.contact || "",
      email: p.email || "",
      website: p.website || "",
    });
    setFormError("");
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) { setFormError("Publisher name is required"); return; }
    setSubmitting(true);
    try {
      if (editing) {
        await axios.put(`${API}/publishers/${editing._id}`, formData, authHeader());
        toast.success("Publisher updated");
      } else {
        await axios.post(`${API}/publishers`, formData, authHeader());
        toast.success("Publisher added");
      }
      setShowForm(false);
      fetchPublishers();
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to save publisher");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (p) => {
    setConfirmDialog({
      title: `Delete "${p.name}"?`,
      message: "This can't be undone. Publishers still used by a book can't be deleted.",
      confirmLabel: "Delete",
      variant: "danger",
      onConfirm: async () => {
        try {
          await axios.delete(`${API}/publishers/${p._id}`, authHeader());
          toast.success("Publisher deleted");
          fetchPublishers();
        } catch (err) {
          toast.error(err.response?.data?.message || "Failed to delete publisher");
        }
      },
    });
  };

  return (
    <div className="dashboard-container">
      <div className="students-header mb-4">
        <div>
          <h2 className="fw-bold"><FaBuilding className="me-2" />Publishers</h2>
          <p className="text-muted mb-0">{publishers.length} publisher{publishers.length === 1 ? "" : "s"}</p>
        </div>
        <button
          className="btn text-white d-flex align-items-center gap-2"
          style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "10px" }}
          onClick={openAdd}
        >
          <FaPlus /> Add Publisher
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <div className="text-center text-muted py-5">Loading...</div>
      ) : publishers.length === 0 ? (
        <div className="card custom-card p-5 text-center text-muted">No publishers yet. Click "Add Publisher" to create one.</div>
      ) : (
        <div className="card custom-card p-0">
          <table className="table table-hover mb-0">
            <thead className="table-dark">
              <tr>
                <th>Name</th>
                <th>Contact</th>
                <th>Email</th>
                <th>Website</th>
                <th style={{ width: 110 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {publishers.map((p) => (
                <tr key={p._id}>
                  <td className="fw-semibold small">{p.name}</td>
                  <td className="small text-muted">{p.contact || "—"}</td>
                  <td className="small text-muted">{p.email || "—"}</td>
                  <td className="small">
                    {p.website ? (
                      <a href={p.website} target="_blank" rel="noreferrer" className="d-flex align-items-center gap-1">
                        <FaGlobe /> Visit
                      </a>
                    ) : "—"}
                  </td>
                  <td>
                    <button className="icon-btn" title="Edit" onClick={() => openEdit(p)}><FaEdit /></button>
                    <button className="icon-btn delete" title="Delete" onClick={() => handleDelete(p)}><FaTrash /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="enquiry-modal-overlay" onClick={() => setShowForm(false)}>
          <div className="enquiry-modal-card" style={{ width: "540px" }} onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">{editing ? "Edit Publisher" : "Add Publisher"}</h5>
              <button className="btn-close" onClick={() => setShowForm(false)}></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                <div className="col-md-8">
                  <label className="form-label small fw-medium">Name *</label>
                  <input
                    type="text"
                    className={`form-control ${formError ? "is-invalid" : ""}`}
                    value={formData.name}
                    onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                    autoFocus
                  />
                  {formError && <div className="invalid-feedback d-block">{formError}</div>}
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-medium">Contact</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.contact}
                    onChange={(e) => setFormData((p) => ({ ...p, contact: e.target.value }))}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-medium">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={formData.email}
                    onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-medium">Website</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="https://..."
                    value={formData.website}
                    onChange={(e) => setFormData((p) => ({ ...p, website: e.target.value }))}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-medium">Address</label>
                  <textarea
                    className="form-control"
                    rows="2"
                    value={formData.address}
                    onChange={(e) => setFormData((p) => ({ ...p, address: e.target.value }))}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn text-white w-100 mt-4"
                style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "10px" }}
                disabled={submitting}
              >
                {submitting ? "Saving..." : editing ? "Update Publisher" : "Add Publisher"}
              </button>
            </form>
          </div>
        </div>
      )}

      {confirmDialog && <ConfirmDialog {...confirmDialog} onCancel={() => setConfirmDialog(null)} />}
    </div>
  );
}

export default Publishers;
