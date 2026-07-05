import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaPlus, FaEdit, FaTrash, FaFolder } from "react-icons/fa";
import ConfirmDialog from "../../components/common_files/ConfirmDialog";
import "../admin/style/dashboard.css";
import "./style/library.css";

const API = "http://localhost:5000/api/library";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const emptyForm = { name: "", description: "" };

function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API}/categories`, authHeader());
      setCategories(res.data.categories || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load categories");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  const openAdd = () => { setEditing(null); setFormData(emptyForm); setFormError(""); setShowForm(true); };
  const openEdit = (cat) => {
    setEditing(cat);
    setFormData({ name: cat.name, description: cat.description || "" });
    setFormError("");
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) { setFormError("Category name is required"); return; }
    setSubmitting(true);
    try {
      if (editing) {
        await axios.put(`${API}/categories/${editing._id}`, formData, authHeader());
        toast.success("Category updated");
      } else {
        await axios.post(`${API}/categories`, formData, authHeader());
        toast.success("Category added");
      }
      setShowForm(false);
      fetchCategories();
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to save category");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (cat) => {
    setConfirmDialog({
      title: `Delete "${cat.name}"?`,
      message: "This can't be undone. Categories still used by a book can't be deleted.",
      confirmLabel: "Delete",
      variant: "danger",
      onConfirm: async () => {
        try {
          await axios.delete(`${API}/categories/${cat._id}`, authHeader());
          toast.success("Category deleted");
          fetchCategories();
        } catch (err) {
          toast.error(err.response?.data?.message || "Failed to delete category");
        }
      },
    });
  };

  return (
    <div className="dashboard-container">
      <div className="students-header mb-4">
        <div>
          <h2 className="fw-bold"><FaFolder className="me-2" />Categories</h2>
          <p className="text-muted mb-0">{categories.length} categor{categories.length === 1 ? "y" : "ies"}</p>
        </div>
        <button
          className="btn text-white d-flex align-items-center gap-2"
          style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "10px" }}
          onClick={openAdd}
        >
          <FaPlus /> Add Category
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <div className="text-center text-muted py-5">Loading...</div>
      ) : categories.length === 0 ? (
        <div className="card custom-card p-5 text-center text-muted">No categories yet. Click "Add Category" to create one.</div>
      ) : (
        <div className="card custom-card p-0">
          <table className="table table-hover mb-0">
            <thead className="table-dark">
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th style={{ width: 110 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c._id}>
                  <td className="fw-semibold small">{c.name}</td>
                  <td className="small text-muted">{c.description || "—"}</td>
                  <td>
                    <button className="icon-btn" title="Edit" onClick={() => openEdit(c)}><FaEdit /></button>
                    <button className="icon-btn delete" title="Delete" onClick={() => handleDelete(c)}><FaTrash /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="enquiry-modal-overlay" onClick={() => setShowForm(false)}>
          <div className="enquiry-modal-card" style={{ width: "480px" }} onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">{editing ? "Edit Category" : "Add Category"}</h5>
              <button className="btn-close" onClick={() => setShowForm(false)}></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label small fw-medium">Category Name *</label>
                <input
                  type="text"
                  className={`form-control ${formError ? "is-invalid" : ""}`}
                  value={formData.name}
                  onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                  autoFocus
                />
                {formError && <div className="invalid-feedback d-block">{formError}</div>}
              </div>
              <div className="mb-3">
                <label className="form-label small fw-medium">Description</label>
                <textarea
                  className="form-control"
                  rows="3"
                  value={formData.description}
                  onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
              <button
                type="submit"
                className="btn text-white w-100"
                style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "10px" }}
                disabled={submitting}
              >
                {submitting ? "Saving..." : editing ? "Update Category" : "Add Category"}
              </button>
            </form>
          </div>
        </div>
      )}

      {confirmDialog && <ConfirmDialog {...confirmDialog} onCancel={() => setConfirmDialog(null)} />}
    </div>
  );
}

export default Categories;
