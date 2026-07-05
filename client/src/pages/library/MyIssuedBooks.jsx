import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { FaBook, FaHistory, FaExclamationTriangle } from "react-icons/fa";
import "../admin/style/dashboard.css";
import "./style/library.css";

const API = "http://localhost:5000/api/library";
const SERVER_ORIGIN = "http://localhost:5000";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

function MyIssuedBooks() {
  const [active, setActive] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [activeRes, historyRes] = await Promise.all([
        axios.get(`${API}/issues`, { ...authHeader(), params: { status: "Issued", limit: 50 } }),
        axios.get(`${API}/issues`, { ...authHeader(), params: { status: "Returned", limit: 20, sortBy: "returnDate", sortOrder: "desc" } }),
      ]);
      setActive(activeRes.data.issues || []);
      setHistory(historyRes.data.issues || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load your library records");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  if (loading) return <div className="dashboard-container text-center text-muted py-5">Loading...</div>;

  return (
    <div className="dashboard-container">
      <div className="students-header mb-4">
        <div>
          <h2 className="fw-bold"><FaBook className="me-2" />My Issued Books</h2>
          <p className="text-muted mb-0">{active.length} book(s) currently with you</p>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {active.length === 0 ? (
        <div className="card custom-card p-5 text-center text-muted mb-4">
          You don't have any books issued right now.
        </div>
      ) : (
        <div className="row g-3 mb-4">
          {active.map((i) => (
            <div className="col-md-4 col-sm-6" key={i._id}>
              <div className="book-card">
                <div className="book-cover">
                  {i.book?.coverImage ? (
                    <img src={`${SERVER_ORIGIN}${i.book.coverImage}`} alt={i.book.title} />
                  ) : (
                    <div className="book-cover-placeholder"><FaBook size={32} /></div>
                  )}
                  {i.isOverdue && (
                    <span className="status-badge book-status-badge status-rejected">
                      <FaExclamationTriangle className="me-1" />Overdue
                    </span>
                  )}
                </div>
                <div className="book-info">
                  <h6 className="fw-bold mb-1 text-truncate" title={i.book?.title}>{i.book?.title}</h6>
                  <p className="small mb-1 text-muted">Issued: {new Date(i.issueDate).toLocaleDateString()}</p>
                  <p className={`small mb-0 ${i.isOverdue ? "text-danger fw-semibold" : "text-muted"}`}>
                    Due: {new Date(i.dueDate).toLocaleDateString()}
                    {i.isOverdue && ` — ${i.overdueDays}d late, ₹${i.projectedFine} fine if returned today`}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <h6 className="fw-bold mb-2"><FaHistory className="me-2" />Reading History</h6>
      {history.length === 0 ? (
        <div className="card custom-card p-4 text-center text-muted small">No past returns yet.</div>
      ) : (
        <div className="card custom-card p-0">
          <table className="table table-hover mb-0">
            <thead className="table-dark">
              <tr>
                <th>Book</th>
                <th>Issued</th>
                <th>Returned</th>
                <th>Fine</th>
              </tr>
            </thead>
            <tbody>
              {history.map((i) => (
                <tr key={i._id}>
                  <td className="small">{i.book?.title}</td>
                  <td className="small">{new Date(i.issueDate).toLocaleDateString()}</td>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default MyIssuedBooks;
