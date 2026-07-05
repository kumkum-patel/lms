import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaPlus, FaEdit, FaTrash, FaUserEdit } from "react-icons/fa";
import ConfirmDialog from "../../components/common_files/ConfirmDialog";
import "../admin/style/dashboard.css";
import "./style/library.css";

const API = "http://localhost:5000/api/library";
const SERVER_ORIGIN = "http://localhost:5000";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const emptyForm = { name: "", biography: "", country: "", email: "" };

function Authors() {
  const [authors, setAuthors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [photoFile, setPhotoFile] = useState(null);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);

  const fetchAuthors = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API}/authors`, authHeader());
      setAuthors(res.data.authors || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load authors");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAuthors(); }, [fetchAuthors]);

  const openAdd = () => { setEditing(null); setFormData(emptyForm); setPhotoFile(null); setFormError(""); setShowForm(true); };
  const openEdit = (a) => {
    setEditing(a);
    setFormData({ name: a.name, biography: a.biography || "", country: a.country || "", email: a.email || "" });
    setPhotoFile(null);
    setFormError("");
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) { setFormError("Author name is required"); return; }
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(formData).forEach(([key, value]) => fd.append(key, value));
      if (photoFile) fd.append("photo", photoFile);

      if (editing) {
        await axios.put(`${API}/authors/${editing._id}`, fd, {
          headers: { ...authHeader().headers, "Content-Type": "multipart/form-data" },
        });
        toast.success("Author updated");
      } else {
        await axios.post(`${API}/authors`, fd, {
          headers: { ...authHeader().headers, "Content-Type": "multipart/form-data" },
        });
        toast.success("Author added");
      }
      setShowForm(false);
      fetchAuthors();
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to save author");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (a) => {
    setConfirmDialog({
      title: `Delete "${a.name}"?`,
      message: "This can't be undone. Authors still used by a book can't be deleted.",
      confirmLabel: "Delete",
      variant: "danger",
      onConfirm: async () => {
        try {
          await axios.delete(`${API}/authors/${a._id}`, authHeader());
          toast.success("Author deleted");
          fetchAuthors();
        } catch (err) {
          toast.error(err.response?.data?.message || "Failed to delete author");
        }
      },
    });
  };

  return (
    <div className="dashboard-container">
      <div className="students-header mb-4">
        <div>
          <h2 className="fw-bold"><FaUserEdit className="me-2" />Authors</h2>
          <p className="text-muted mb-0">{authors.length} author{authors.length === 1 ? "" : "s"}</p>
        </div>
        <button
          className="btn text-white d-flex align-items-center gap-2"
          style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "10px" }}
          onClick={openAdd}
        >
          <FaPlus /> Add Author
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <div className="text-center text-muted py-5">Loading...</div>
      ) : authors.length === 0 ? (
        <div className="card custom-card p-5 text-center text-muted">No authors yet. Click "Add Author" to create one.</div>
      ) : (
        <div className="card custom-card p-0">
          <table className="table table-hover mb-0 align-middle">
            <thead className="table-dark">
              <tr>
                <th></th>
                <th>Name</th>
                <th>Country</th>
                <th>Email</th>
                <th style={{ width: 110 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {authors.map((a) => (
                <tr key={a._id}>
                  <td>
                    {a.photo ? (
                      <img
                        src={`${SERVER_ORIGIN}${a.photo}`}
                        alt={a.name}
                        style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }}
                      />
                    ) : (
                      <div
                        className="book-cover-placeholder"
                        style={{ width: 36, height: 36, borderRadius: "50%" }}
                      >
                        <FaUserEdit size={14} />
                      </div>
                    )}
                  </td>
                  <td className="fw-semibold small">{a.name}</td>
                  <td className="small text-muted">{a.country || "—"}</td>
                  <td className="small text-muted">{a.email || "—"}</td>
                  <td>
                    <button className="icon-btn" title="Edit" onClick={() => openEdit(a)}><FaEdit /></button>
                    <button className="icon-btn delete" title="Delete" onClick={() => handleDelete(a)}><FaTrash /></button>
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
              <h5 className="fw-bold mb-0">{editing ? "Edit Author" : "Add Author"}</h5>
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
                  <label className="form-label small fw-medium">Country</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.country}
                    onChange={(e) => setFormData((p) => ({ ...p, country: e.target.value }))}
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
                  <label className="form-label small fw-medium">Photo</label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="form-control"
                    onChange={(e) => setPhotoFile(e.target.files[0])}
                  />
                  {editing?.photo && !photoFile && (
                    <div className="form-text">Leave blank to keep the current photo.</div>
                  )}
                </div>
                <div className="col-12">
                  <label className="form-label small fw-medium">Biography</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    value={formData.biography}
                    onChange={(e) => setFormData((p) => ({ ...p, biography: e.target.value }))}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn text-white w-100 mt-4"
                style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "10px" }}
                disabled={submitting}
              >
                {submitting ? "Saving..." : editing ? "Update Author" : "Add Author"}
              </button>
            </form>
          </div>
        </div>
      )}

      {confirmDialog && <ConfirmDialog {...confirmDialog} onCancel={() => setConfirmDialog(null)} />}
    </div>
  );
}

export default Authors;
