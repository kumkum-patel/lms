import Favorite from "../models/Favorite.js";
import Book from "../models/Book.js";

const POPULATE_FAVORITE = [
  { path: "book", select: "title isbn coverImage totalCopies availableCopies averageRating totalReviews" },
];

// ─────────────────────────────────────────────────────────────
// POST /api/library/books/:bookId/favorite   (any authenticated role)
// Adds the book to the user's favorites. No-op with a friendly
// message if it's already favorited (idempotent on repeat clicks).
// ─────────────────────────────────────────────────────────────
export const addFavorite = async (req, res) => {
  try {
    const { bookId } = req.params;

    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ success: false, message: "Book not found" });
    }

    const existing = await Favorite.findOne({ user: req.user.id, book: bookId });
    if (existing) {
      return res.status(200).json({ success: true, message: "Already in favorites", alreadyFavorited: true });
    }

    await Favorite.create({ user: req.user.id, book: bookId });
    return res.status(201).json({ success: true, message: `Added "${book.title}" to favorites` });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(200).json({ success: true, message: "Already in favorites", alreadyFavorited: true });
    }
    console.error("ADD FAVORITE ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// DELETE /api/library/books/:bookId/favorite   (any authenticated role)
// ─────────────────────────────────────────────────────────────
export const removeFavorite = async (req, res) => {
  try {
    const { bookId } = req.params;
    await Favorite.findOneAndDelete({ user: req.user.id, book: bookId });
    return res.json({ success: true, message: "Removed from favorites" });
  } catch (err) {
    console.error("REMOVE FAVORITE ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/library/favorites/my   (any authenticated role)
// ─────────────────────────────────────────────────────────────
export const getMyFavorites = async (req, res) => {
  try {
    const favorites = await Favorite.find({ user: req.user.id })
      .populate(POPULATE_FAVORITE)
      .sort({ createdAt: -1 });

    return res.json({ success: true, favorites });
  } catch (err) {
    console.error("GET MY FAVORITES ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/library/favorites/mine/ids   (any authenticated role)
// Returns just an array of favorited book IDs — lightweight call
// the Books page uses to know which hearts to render filled-in,
// without pulling full book details for every favorite.
// ─────────────────────────────────────────────────────────────
export const getMyFavoriteIds = async (req, res) => {
  try {
    const favorites = await Favorite.find({ user: req.user.id }).select("book");
    return res.json({ success: true, bookIds: favorites.map((f) => f.book.toString()) });
  } catch (err) {
    console.error("GET MY FAVORITE IDS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};