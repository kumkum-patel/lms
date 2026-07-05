import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaSearch, FaUndo, FaExclamationTriangle, FaMoneyBillWave } from "react-icons/fa";
import ConfirmDialog from "../../components/common_files/ConfirmDialog";
import "../admin/style/dashboard.css";
import "./style/library.css";

const API = "http://localhost:5000/api/library";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

function ReturnBook() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);

  const [returned, setReturned] = useState([]);
  const [loadingReturned, setLoadingReturned] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API}/issues`, {
        ...authHeader(),
        params: {
          status: "Issued",
          overdue: overdueOnly ? "true" : undefined,
          search: search || undefined,
          sortBy: "dueDate",
          sortOrder: "asc",
          limit: 50,
        },
      });
      setIssues(res.data.issues || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load issued books");
    } finally {
      setLoading(false);
    }
  }, [search, overdueOnly]);

  const fetchReturned = useCallback(async () => {
    setLoadingReturned(true);
    try {
      const res = await axios.get(`${API}/issues`, {
        ...authHeader(),
        params: { status: "Returned", sortBy: "returnDate", sortOrder: "desc", limit: 8 },
      });
      setReturned(res.data.issues || []);
    } catch (err) {
      // non-fatal
    } finally {
      setLoadingReturned(false);
    }
  }, []);

  useEffect(() => { fetchIssues(); }, [fetchIssues]);
  useEffect(() => { fetchReturned(); }, [fetchReturned]);

  const handleReturn = (issue) => {
    setConfirmDialog({
      title: `Return "${issue.book?.title}"?`,
      message: issue.isOverdue
        ? `This is ${issue.overdueDays} day(s) overdue — a fine of ₹${issue.projectedFine} will be recorded.`
        : "This book is being returned on time.",
      confirmLabel: "Confirm Return",
      variant: issue.isOverdue ? "danger" : "primary",
      onConfirm: async () => {
        try {
          const res = await axios.put(`${API}/issues/${issue._id}/return`, {}, authHeader());
          toast.success(res.data.message || "Book returned");
          fetchIssues();
          fetchReturned();
        } catch (err) {
          toast.error(err.response?.data?.message || "Failed to return book");
        }
      },
    });
  };

  const handleMarkPaid = async (issue) => {
    try {
      await axios.put(`${API}/issues/${issue._id}/fine-paid`, {}, authHeader());
      toast.success("Fine marked as paid");
      fetchReturned();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update fine");
    }
  };

  return (
    <div className="dashboard-container">
      <div className="students-header mb-4">
        <div>
          <h2 className="fw-bold"><FaUndo className="me-2" />Return Book</h2>
          <p className="text-muted mb-0">{issues.length} book(s) currently issued</p>
        </div>
      </div>

      <div className="card custom-card mb-3 p-3">
        <div className="row g-2 align-items-center">
          <div className="col-md-6">
            <div className="input-group">
              <span className="input-group-text bg-white"><FaSearch className="text-muted" /></span>
              <input
                type="text"
                className="form-control"
                placeholder="Search by book title, ISBN, or member name..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-6 d-flex justify-content-end">
            <div className="form-check form-switch">
              <input
                className="form-check-input"
                type="checkbox"
                id="overdueSwitch"
                checked={overdueOnly}
                onChange={(e) => setOverdueOnly(e.target.checked)}
              />
              <label className="form-check-label small" htmlFor="overdueSwitch">
                Overdue only
              </label>
            </div>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <div className="text-center text-muted py-5">Loading...</div>
      ) : issues.length === 0 ? (
        <div className="card custom-card p-5 text-center text-muted">No matching issued books.</div>
      ) : (
        <div className="card custom-card p-0">
          <table className="table table-hover mb-0">
            <thead className="table-dark">
              <tr>
                <th>Book</th>
                <th>Member</th>
                <th>Issue Date</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {issues.map((i) => (
                <tr key={i._id}>
                  <td className="small">{i.book?.title}</td>
                  <td className="small">{i.user?.name} <span className="text-muted text-capitalize">({i.user?.role})</span></td>
                  <td className="small">{new Date(i.issueDate).toLocaleDateString()}</td>
                  <td className="small">{new Date(i.dueDate).toLocaleDateString()}</td>
                  <td className="small">
                    {i.isOverdue ? (
                      <span className="status-badge status-rejected">
                        <FaExclamationTriangle className="me-1" />
                        {i.overdueDays}d late · ₹{i.projectedFine}
                      </span>
                    ) : (
                      <span className="status-badge status-approved">On Time</span>
                    )}
                  </td>
                  <td>
                    <button className="btn btn-sm btn-outline-primary" onClick={() => handleReturn(i)}>
                      Return
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h6 className="fw-bold mt-4 mb-2">Recently Returned</h6>
      {loadingReturned ? (
        <div className="text-muted small">Loading...</div>
      ) : returned.length === 0 ? (
        <div className="card custom-card p-4 text-center text-muted small">No returns yet.</div>
      ) : (
        <div className="card custom-card p-0">
          <table className="table table-hover mb-0">
            <thead className="table-dark">
              <tr>
                <th>Book</th>
                <th>Member</th>
                <th>Return Date</th>
                <th>Fine</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {returned.map((i) => (
                <tr key={i._id}>
                  <td className="small">{i.book?.title}</td>
                  <td className="small">{i.user?.name}</td>
                  <td className="small">{new Date(i.returnDate).toLocaleDateString()}</td>
                  <td className="small">
                    {i.fine > 0 ? (
                      <span className={i.finePaid ? "text-success" : "text-danger"}>
                        ₹{i.fine} {i.finePaid ? "(paid)" : "(pending)"}
                      </span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td>
                    {i.fine > 0 && !i.finePaid && (
                      <button className="btn btn-sm btn-outline-success" onClick={() => handleMarkPaid(i)}>
                        <FaMoneyBillWave className="me-1" />Mark Paid
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {confirmDialog && <ConfirmDialog {...confirmDialog} onCancel={() => setConfirmDialog(null)} />}
    </div>
  );
}

export default ReturnBook;
