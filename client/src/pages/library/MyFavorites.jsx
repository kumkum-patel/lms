import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaHeart, FaBook, FaTrash } from "react-icons/fa";
import "../admin/style/dashboard.css";
import "./style/library.css";

const API = "http://localhost:5000/api/library";
const SERVER_ORIGIN = "http://localhost:5000";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

function MyFavorites() {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchFavorites = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API}/favorites/my`, authHeader());
      setFavorites(res.data.favorites || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load favorites");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchFavorites(); }, [fetchFavorites]);

  const handleRemove = async (bookId) => {
    try {
      await axios.delete(`${API}/books/${bookId}/favorite`, authHeader());
      toast.success("Removed from favorites");
      fetchFavorites();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to remove favorite");
    }
  };

  if (loading) return <div className="dashboard-container text-center text-muted py-5">Loading...</div>;

  return (
    <div className="dashboard-container">
      <div className="students-header mb-4">
        <div>
          <h2 className="fw-bold"><FaHeart className="me-2" />My Favorites</h2>
          <p className="text-muted mb-0">{favorites.length} book{favorites.length === 1 ? "" : "s"} saved</p>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {favorites.length === 0 ? (
        <div className="card custom-card p-5 text-center text-muted">
          You haven't favorited any books yet. Tap the heart icon on a book to save it here.
        </div>
      ) : (
        <div className="row g-3">
          {favorites.map((f) => (
            <div className="col-md-3 col-sm-6" key={f._id}>
              <div className="book-card">
                <div className="book-cover">
                  {f.book?.coverImage ? (
                    <img src={`${SERVER_ORIGIN}${f.book.coverImage}`} alt={f.book.title} />
                  ) : (
                    <div className="book-cover-placeholder"><FaBook size={32} /></div>
                  )}
                </div>
                <div className="book-info">
                  <h6 className="fw-bold mb-1 text-truncate" title={f.book?.title}>{f.book?.title}</h6>
                  {f.book?.totalReviews > 0 && (
                    <p className="small mb-1 text-warning">★ {f.book.averageRating} ({f.book.totalReviews})</p>
                  )}
                  <p className="small mb-2">
                    <span className={f.book?.availableCopies > 0 ? "text-success" : "text-danger"}>
                      {f.book?.availableCopies}/{f.book?.totalCopies} available
                    </span>
                  </p>
                  <button
                    className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1"
                    onClick={() => handleRemove(f.book?._id)}
                  >
                    <FaTrash /> Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyFavorites;