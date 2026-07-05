import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaCog, FaSave } from "react-icons/fa";
import "../admin/style/dashboard.css";
import "./style/library.css";

const API = "http://localhost:5000/api/library";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const emptyForm = {
  libraryName: "",
  workingHours: "",
  maxBooksPerStudent: 3,
  maxBooksPerFaculty: 5,
  borrowDurationDays: 14,
  finePerDay: 5,
  gracePeriodDays: 0,
  maxFine: 500,
};

function LibrarySettings() {
  const [formData, setFormData] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const role = JSON.parse(localStorage.getItem("user"))?.role;
  const canEdit = role === "librarian";

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API}/settings`, authHeader());
      const s = res.data.settings;
      setFormData({
        libraryName: s.libraryName || "",
        workingHours: s.workingHours || "",
        maxBooksPerStudent: s.maxBooksPerStudent,
        maxBooksPerFaculty: s.maxBooksPerFaculty,
        borrowDurationDays: s.borrowDurationDays,
        finePerDay: s.finePerDay,
        gracePeriodDays: s.gracePeriodDays,
        maxFine: s.maxFine,
      });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const handleChange = (field, value) => {
    setFormData((p) => ({ ...p, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      await axios.put(`${API}/settings`, formData, authHeader());
      toast.success("Library settings updated");
      fetchSettings();
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="dashboard-container text-center text-muted py-5">Loading...</div>;

  return (
    <div className="dashboard-container">
      <div className="students-header mb-4">
        <div>
          <h2 className="fw-bold"><FaCog className="me-2" />Library Settings</h2>
          <p className="text-muted mb-0">
            {canEdit ? "Configure borrowing limits and fine rules" : "View-only — only librarians can edit these settings"}
          </p>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {formError && <div className="alert alert-danger">{formError}</div>}

      <form onSubmit={handleSubmit}>
        <div className="card custom-card p-4 mb-3">
          <h6 className="fw-bold mb-3">General</h6>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-medium">Library Name</label>
              <input
                type="text"
                className="form-control"
                value={formData.libraryName}
                onChange={(e) => handleChange("libraryName", e.target.value)}
                disabled={!canEdit}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-medium">Working Hours</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. 9:00 AM - 6:00 PM"
                value={formData.workingHours}
                onChange={(e) => handleChange("workingHours", e.target.value)}
                disabled={!canEdit}
              />
            </div>
          </div>
        </div>

        <div className="card custom-card p-4 mb-3">
          <h6 className="fw-bold mb-3">Borrowing Limits</h6>
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label small fw-medium">Max Books Per Student</label>
              <input
                type="number"
                min="1"
                className="form-control"
                value={formData.maxBooksPerStudent}
                onChange={(e) => handleChange("maxBooksPerStudent", e.target.value)}
                disabled={!canEdit}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-medium">Max Books Per Faculty</label>
              <input
                type="number"
                min="1"
                className="form-control"
                value={formData.maxBooksPerFaculty}
                onChange={(e) => handleChange("maxBooksPerFaculty", e.target.value)}
                disabled={!canEdit}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-medium">Borrow Duration (days)</label>
              <input
                type="number"
                min="1"
                className="form-control"
                value={formData.borrowDurationDays}
                onChange={(e) => handleChange("borrowDurationDays", e.target.value)}
                disabled={!canEdit}
              />
            </div>
          </div>
          <p className="small text-muted mt-2 mb-0">
            Applies to new issues going forward — books already issued keep their original due date.
          </p>
        </div>

        <div className="card custom-card p-4 mb-3">
          <h6 className="fw-bold mb-3">Fine Rules</h6>
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label small fw-medium">Fine Per Day (₹)</label>
              <input
                type="number"
                min="0"
                className="form-control"
                value={formData.finePerDay}
                onChange={(e) => handleChange("finePerDay", e.target.value)}
                disabled={!canEdit}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-medium">Grace Period (days)</label>
              <input
                type="number"
                min="0"
                className="form-control"
                value={formData.gracePeriodDays}
                onChange={(e) => handleChange("gracePeriodDays", e.target.value)}
                disabled={!canEdit}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-medium">Maximum Fine (₹)</label>
              <input
                type="number"
                min="0"
                className="form-control"
                value={formData.maxFine}
                onChange={(e) => handleChange("maxFine", e.target.value)}
                disabled={!canEdit}
              />
            </div>
          </div>
          <p className="small text-muted mt-2 mb-0">
            No fine applies for the first {formData.gracePeriodDays || 0} day(s) after the due date. Fines are capped at ₹{formData.maxFine || 0} per book.
          </p>
        </div>

        {canEdit && (
          <button
            type="submit"
            className="btn text-white d-flex align-items-center gap-2"
            style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "10px" }}
            disabled={saving}
          >
            <FaSave /> {saving ? "Saving..." : "Save Settings"}
          </button>
        )}
      </form>
    </div>
  );
}

export default LibrarySettings;