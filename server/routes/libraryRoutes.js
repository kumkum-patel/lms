import express from "express";
import {
  createBook,
  getBooks,
  getBookById,
  updateBook,
  deleteBook,
  downloadImportTemplate,
  bulkImportBooks,
} from "../controllers/bookController.js";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getAuthors,
  createAuthor,
  updateAuthor,
  deleteAuthor,
  getPublishers,
  createPublisher,
  updatePublisher,
  deletePublisher,
} from "../controllers/libraryLookupController.js";
import {
  issueBook,
  returnBook,
  markFinePaid,
  getIssues,
  getIssueById,
} from "../controllers/libraryIssueController.js";
import { searchMembers } from "../controllers/libraryMemberController.js";
import {
  createReservation,
  getMyReservations,
  getReservations,
  cancelReservation,
} from "../controllers/reservationController.js";

import bookUpload from "../middleware/bookUpload.js";
import authorUpload from "../middleware/authorUpload.js";
import excelUpload from "../middleware/excelUpload.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import { getSettings, updateSettings } from "../controllers/librarySettingController.js";
import { submitReview, getReviewsForBook, deleteReview } from "../controllers/reviewController.js";
import { addFavorite, removeFavorite, getMyFavorites, getMyFavoriteIds } from "../controllers/favoriteController.js";
import { getAnalytics } from "../controllers/libraryAnalyticsController.js";
import { exportReport, listReportTypes } from "../controllers/reportExportController.js";

const router = express.Router();

const coverUpload = (req, res, next) => {
  bookUpload.single("coverImage")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message || "File upload failed" });
    }
    next();
  });
};

const photoUpload = (req, res, next) => {
  authorUpload.single("photo")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message || "File upload failed" });
    }
    next();
  });
};

// ── BOOKS ──────────────────────────────────────────────────────────
router.get("/books", protect, getBooks);
router.get("/books/:id", protect, getBookById);

router.post("/books", protect, authorizeRoles("librarian"), coverUpload, createBook);
router.put("/books/:id", protect, authorizeRoles("librarian"), coverUpload, updateBook);
router.delete("/books/:id", protect, authorizeRoles("librarian"), deleteBook);

// ── BULK IMPORT (librarian only) ─────────────────────────────
router.get("/books/bulk-import/template", protect, authorizeRoles("librarian"), downloadImportTemplate);
router.post("/books/bulk-import", protect, authorizeRoles("librarian"), excelUpload.single("file"), bulkImportBooks);


// ── CATEGORIES ───────────────────────────────────────────────────────
router.get("/categories", protect, getCategories);
router.post("/categories", protect, authorizeRoles("librarian"), createCategory);
router.put("/categories/:id", protect, authorizeRoles("librarian"), updateCategory);
router.delete("/categories/:id", protect, authorizeRoles("librarian"), deleteCategory);

// ── AUTHORS ────────────────────────────────────────────────────────
router.get("/authors", protect, getAuthors);
router.post("/authors", protect, authorizeRoles("librarian"), photoUpload, createAuthor);
router.put("/authors/:id", protect, authorizeRoles("librarian"), photoUpload, updateAuthor);
router.delete("/authors/:id", protect, authorizeRoles("librarian"), deleteAuthor);

// ── PUBLISHERS ────────────────────────────────────────────────────────
router.get("/publishers", protect, getPublishers);
router.post("/publishers", protect, authorizeRoles("librarian"), createPublisher);
router.put("/publishers/:id", protect, authorizeRoles("librarian"), updatePublisher);
router.delete("/publishers/:id", protect, authorizeRoles("librarian"), deletePublisher);

// ── MEMBER SEARCH (for the Issue Book form) ─────────────────────────
router.get("/members/search", protect, authorizeRoles("librarian"), searchMembers);

// ── ISSUE / RETURN ───────────────────────────────────────────────────
// GET /issues and /issues/:id are role-aware inside the controller:
// admin/librarian see everyone's transactions, student/faculty are
// always scoped to their own.
router.get("/issues", protect, getIssues);
router.get("/issues/:id", protect, getIssueById);
router.post("/issues", protect, authorizeRoles("librarian"), issueBook);
router.put("/issues/:id/return", protect, authorizeRoles("librarian"), returnBook);
router.put("/issues/:id/fine-paid", protect, authorizeRoles("librarian"), markFinePaid);

// ── RESERVATIONS ──────────────────────────────────────────────
router.post("/reservations", protect, createReservation);
router.get("/reservations/my", protect, getMyReservations);
router.get("/reservations", protect, authorizeRoles("admin", "librarian"), getReservations);
router.put("/reservations/:id/cancel", protect, cancelReservation);
// ── LIBRARY SETTINGS ──────────────────────────────────────────
router.get("/settings", protect, authorizeRoles("admin", "librarian"), getSettings);
router.put("/settings", protect, authorizeRoles("librarian"), updateSettings);
// ── REVIEWS ────────────────────────────────────────────────────
router.post("/books/:bookId/reviews", protect, submitReview);
router.get("/books/:bookId/reviews", protect, getReviewsForBook);
router.delete("/reviews/:id", protect, deleteReview);
// ── FAVORITES ──────────────────────────────────────────────────
router.post("/books/:bookId/favorite", protect, addFavorite);
router.delete("/books/:bookId/favorite", protect, removeFavorite);
router.get("/favorites/my", protect, getMyFavorites);
router.get("/favorites/mine/ids", protect, getMyFavoriteIds);
// ── ANALYTICS ──────────────────────────────────────────────────
router.get("/analytics", protect, authorizeRoles("admin", "librarian"), getAnalytics);
// ── REPORTS / EXPORTS ────────────────────────────────────────
router.get("/reports", protect, authorizeRoles("admin", "librarian"), listReportTypes);
router.get("/reports/:reportType/export", protect, authorizeRoles("admin", "librarian"), exportReport);

export default router;
