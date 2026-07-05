import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaBookmark, FaBook, FaCheckCircle, FaTimes } from "react-icons/fa";
import ConfirmDialog from "../../components/common_files/ConfirmDialog";
import "../admin/style/dashboard.css";
import "./style/library.css";

const API = "http://localhost:5000/api/library";
const SERVER_ORIGIN = "http://localhost:5000";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

function MyReservations() {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmDialog, setConfirmDialog] = useState(null);

  const fetchReservations = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API}/reservations/my`, authHeader());
      setReservations(res.data.reservations || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load your reservations");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchReservations(); }, [fetchReservations]);

  const handleCancel = (reservation) => {
    setConfirmDialog({
      title: `Cancel reservation for "${reservation.book?.title}"?`,
      message: "You'll need to reserve it again if you change your mind.",
      confirmLabel: "Cancel Reservation",
      variant: "danger",
      onConfirm: async () => {
        try {
          await axios.put(`${API}/reservations/${reservation._id}/cancel`, {}, authHeader());
          toast.success("Reservation cancelled");
          fetchReservations();
        } catch (err) {
          toast.error(err.response?.data?.message || "Failed to cancel reservation");
        }
      },
    });
  };

  if (loading) return <div className="dashboard-container text-center text-muted py-5">Loading...</div>;

  const live = reservations.filter((r) => ["Active", "Notified"].includes(r.status));
  const past = reservations.filter((r) => ["Fulfilled", "Cancelled"].includes(r.status));

  return (
    <div className="dashboard-container">
      <div className="students-header mb-4">
        <div>
          <h2 className="fw-bold"><FaBookmark className="me-2" />My Reservations</h2>
          <p className="text-muted mb-0">{live.length} active reservation{live.length === 1 ? "" : "s"}</p>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {live.length === 0 ? (
        <div className="card custom-card p-5 text-center text-muted mb-4">
          You don't have any active reservations. Reserve a book from the Books page when it's out of copies.
        </div>
      ) : (
        <div className="row g-3 mb-4">
          {live.map((r) => (
            <div className="col-md-4 col-sm-6" key={r._id}>
              <div className="book-card">
                <div className="book-cover">
                  {r.book?.coverImage ? (
                    <img src={`${SERVER_ORIGIN}${r.book.coverImage}`} alt={r.book.title} />
                  ) : (
                    <div className="book-cover-placeholder"><FaBook size={32} /></div>
                  )}
                  {r.status === "Notified" ? (
                    <span className="status-badge book-status-badge status-approved">
                      <FaCheckCircle className="me-1" />Available now!
                    </span>
                  ) : (
                    <span className="status-badge book-status-badge status-new">Waiting</span>
                  )}
                </div>
                <div className="book-info">
                  <h6 className="fw-bold mb-1 text-truncate" title={r.book?.title}>{r.book?.title}</h6>
                  <p className="small mb-2 text-muted">Reserved: {new Date(r.createdAt).toLocaleDateString()}</p>
                  {r.status === "Notified" && (
                    <p className="small mb-2 text-success fw-semibold">
                      A copy is available — visit the library soon to collect it!
                    </p>
                  )}
                  <button
                    className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1"
                    onClick={() => handleCancel(r)}
                  >
                    <FaTimes /> Cancel
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {past.length > 0 && (
        <>
          <h6 className="fw-bold mb-2">Past Reservations</h6>
          <div className="card custom-card p-0">
            <table className="table table-hover mb-0">
              <thead className="table-dark">
                <tr>
                  <th>Book</th>
                  <th>Reserved</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {past.map((r) => (
                  <tr key={r._id}>
                    <td className="small">{r.book?.title}</td>
                    <td className="small">{new Date(r.createdAt).toLocaleDateString()}</td>
                    <td className="small">
                      <span className={r.status === "Fulfilled" ? "text-success" : "text-muted"}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {confirmDialog && (
        <ConfirmDialog {...confirmDialog} onCancel={() => setConfirmDialog(null)} />
      )}
    </div>
  );
}

export default MyReservations;