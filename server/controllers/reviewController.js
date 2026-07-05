import Review from "../models/Review.js";
import Book from "../models/Book.js";

const POPULATE_REVIEW = [{ path: "user", select: "name role" }];

// ─────────────────────────────────────────────────────────────
// Recalculates and persists Book.averageRating / totalReviews.
// Called after every create, update, and delete so book reads
// never need to aggregate reviews live.
// ─────────────────────────────────────────────────────────────
const recalculateBookRating = async (bookId) => {
  const reviews = await Review.find({ book: bookId });
  const totalReviews = reviews.length;
  const averageRating = totalReviews === 0
    ? 0
    : Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews) * 10) / 10;

  await Book.findByIdAndUpdate(bookId, { averageRating, totalReviews });
};

// ─────────────────────────────────────────────────────────────
// POST /api/library/books/:bookId/reviews   (Student / Faculty)
// body: { rating, reviewText }
// Upsert — submitting again edits the user's existing review for
// this book instead of creating a second one.
// ─────────────────────────────────────────────────────────────
export const submitReview = async (req, res) => {
  try {
    const { bookId } = req.params;
    const { rating, reviewText } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: "Rating must be between 1 and 5" });
    }

    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ success: false, message: "Book not found" });
    }

    const review = await Review.findOneAndUpdate(
      { book: bookId, user: req.user.id },
      { rating, reviewText: reviewText?.trim() || "" },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    await recalculateBookRating(bookId);

    const populated = await Review.findById(review._id).populate(POPULATE_REVIEW);

    return res.status(200).json({ success: true, message: "Review saved", review: populated });
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error("SUBMIT REVIEW ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/library/books/:bookId/reviews   (any authenticated role)
// ─────────────────────────────────────────────────────────────
export const getReviewsForBook = async (req, res) => {
  try {
    const { bookId } = req.params;
    const reviews = await Review.find({ book: bookId })
      .populate(POPULATE_REVIEW)
      .sort({ createdAt: -1 });

    return res.json({ success: true, reviews });
  } catch (err) {
    console.error("GET REVIEWS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// DELETE /api/library/reviews/:id
// Owner can delete their own; admin/librarian can delete any
// (moderation of inappropriate reviews, per spec).
// ─────────────────────────────────────────────────────────────
export const deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found" });
    }

    const isStaff = ["admin", "librarian"].includes(req.user.role);
    if (!isStaff && review.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const bookId = review.book;
    await Review.findByIdAndDelete(req.params.id);
    await recalculateBookRating(bookId);

    return res.json({ success: true, message: "Review deleted" });
  } catch (err) {
    console.error("DELETE REVIEW ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};