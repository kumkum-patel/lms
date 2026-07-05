import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaStar, FaRegStar, FaTrash } from "react-icons/fa";

const API = "http://localhost:5000/api/library";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const StarInput = ({ value, onChange }) => (
  <div className="d-flex gap-1" style={{ fontSize: "22px", cursor: "pointer" }}>
    {[1, 2, 3, 4, 5].map((n) => (
      <span key={n} onClick={() => onChange(n)} style={{ color: "#f59e0b" }}>
        {n <= value ? <FaStar /> : <FaRegStar />}
      </span>
    ))}
  </div>
);

const StarDisplay = ({ value }) => (
  <div className="d-flex gap-1" style={{ fontSize: "14px", color: "#f59e0b" }}>
    {[1, 2, 3, 4, 5].map((n) => (n <= Math.round(value) ? <FaStar key={n} /> : <FaRegStar key={n} />))}
  </div>
);

function BookReviews({ bookId, onRatingChange }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [myRating, setMyRating] = useState(0);
  const [myText, setMyText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const currentUser = JSON.parse(localStorage.getItem("user"));
  const isStaffModerator = ["admin", "librarian"].includes(currentUser?.role);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/books/${bookId}/reviews`, authHeader());
      const list = res.data.reviews || [];
      setReviews(list);

      const mine = list.find((r) => r.user?._id === currentUser?.id || r.user?._id === currentUser?._id);
      if (mine) {
        setMyRating(mine.rating);
        setMyText(mine.reviewText || "");
      }
    } catch (err) {
      toast.error("Failed to load reviews");
    } finally {
      setLoading(false);
    }
  }, [bookId]);

  useEffect(() => { fetchReviews(); }, [fetchReviews]);

  const handleSubmit = async () => {
    if (myRating < 1) {
      toast.error("Please select a star rating");
      return;
    }
    setSubmitting(true);
    try {
      await axios.post(
        `${API}/books/${bookId}/reviews`,
        { rating: myRating, reviewText: myText },
        authHeader()
      );
      toast.success("Review saved");
      fetchReviews();
      onRatingChange?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save review");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId) => {
    try {
      await axios.delete(`${API}/reviews/${reviewId}`, authHeader());
      toast.success("Review deleted");
      fetchReviews();
      onRatingChange?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete review");
    }
  };

  const myReviewId = reviews.find(
    (r) => r.user?._id === currentUser?.id || r.user?._id === currentUser?._id
  )?._id;

  return (
    <div className="mt-3">
      <h6 className="fw-bold mb-2">Ratings & Reviews</h6>

      {/* Add / edit own review */}
      <div className="card custom-card p-3 mb-3">
        <p className="small fw-medium mb-2">Your Rating</p>
        <StarInput value={myRating} onChange={setMyRating} />
        <textarea
          className="form-control mt-2"
          rows="2"
          placeholder="Write a review (optional)"
          value={myText}
          onChange={(e) => setMyText(e.target.value)}
        />
        <button
          className="btn btn-sm text-white mt-2 align-self-start"
          style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "8px" }}
          onClick={handleSubmit}
          disabled={submitting}
        >
          {submitting ? "Saving..." : myReviewId ? "Update Review" : "Post Review"}
        </button>
      </div>

      {/* Review list */}
      {loading ? (
        <p className="small text-muted">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <p className="small text-muted">No reviews yet — be the first to review this book.</p>
      ) : (
        <div className="d-flex flex-column gap-2">
          {reviews.map((r) => {
            const isOwn = r.user?._id === currentUser?.id || r.user?._id === currentUser?._id;
            const canDelete = isOwn || isStaffModerator;
            return (
              <div key={r._id} className="border rounded p-2">
                <div className="d-flex justify-content-between align-items-start">
                  <div>
                    <p className="small fw-semibold mb-0">{r.user?.name || "Unknown"} <span className="text-muted fw-normal">({r.user?.role})</span></p>
                    <StarDisplay value={r.rating} />
                  </div>
                  {canDelete && (
                    <button className="icon-btn delete" title="Delete review" onClick={() => handleDelete(r._id)}>
                      <FaTrash size={12} />
                    </button>
                  )}
                </div>
                {r.reviewText && <p className="small mt-1 mb-0">{r.reviewText}</p>}
                <p className="small text-muted mb-0" style={{ fontSize: "11px" }}>
                  {new Date(r.createdAt).toLocaleDateString()}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default BookReviews;