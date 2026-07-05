import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import {
  FaSearch,
  FaPlus,
  FaEdit,
  FaTrash,
  FaEye,
  FaBook,
  FaSortAmountDown,
  FaSortAmountUp,
  FaFileExcel,
  FaBookmark,
  FaHeart,
  FaRegHeart,
} from "react-icons/fa";
import ConfirmDialog from "../../components/common_files/ConfirmDialog";
import BookFormModal from "./BookFormModal";
import "../admin/style/dashboard.css";
import "./style/library.css";
import BulkImportModal from "./BulkImportModal";
import BookReviews from "./BookReviews";

const API = "http://localhost:5000/api/library";
const SERVER_ORIGIN = "http://localhost:5000";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const STATUS_CLASS = {
  Active: "status-approved",
  Inactive: "status-new",
  Lost: "status-rejected",
  Damaged: "status-followup",
};


function Books() {
  const [books, setBooks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState(new Set());

  const [showForm, setShowForm] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [viewingBook, setViewingBook] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [minRatingFilter, setMinRatingFilter] = useState("");

  const role = JSON.parse(localStorage.getItem("user"))?.role;
  const canManage = role === "librarian";

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setSearch(searchInput);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/categories`, authHeader());
      setCategories(res.data.categories || []);
    } catch (err) {
      // non-fatal — filter dropdown just stays empty
    }
  }, []);

  const fetchFavoriteIds = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/favorites/mine/ids`, authHeader());
      setFavoriteIds(new Set(res.data.bookIds || []));
    } catch (err) {
      // non-fatal — hearts just stay unfilled
    }
  }, []);

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API}/books`, {
        ...authHeader(),
        params: {
          search,
          category: categoryFilter,
          availability: availabilityFilter,
          minRating: minRatingFilter,
          sortBy,
          sortOrder,
          page,
          limit: 12,
        },
      });
      setBooks(res.data.books || []);
      setPagination(res.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load books");
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, availabilityFilter, minRatingFilter, sortBy, sortOrder, page]);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);
  useEffect(() => { fetchFavoriteIds(); }, [fetchFavoriteIds]);
  useEffect(() => { fetchBooks(); }, [fetchBooks]);

  const toggleSortOrder = () => setSortOrder((p) => (p === "asc" ? "desc" : "asc"));

  const handleDelete = (book) => {

    setConfirmDialog({
      title: `Delete "${book.title}"?`,
      message: "This action cannot be undone.",
      confirmLabel: "Delete",
      variant: "danger",
      onConfirm: async () => {
        try {
          await axios.delete(`${API}/books/${book._id}`, authHeader());
          toast.success("Book deleted");
          fetchBooks();
        } catch (err) {
          toast.error(err.response?.data?.message || "Failed to delete book");
        }
      },
    });
  };
  const handleReserve = async (book) => {
    try {
      await axios.post(`${API}/reservations`, { bookId: book._id }, authHeader());
      toast.success(`Reserved "${book.title}" — you'll be emailed when a copy is available`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to reserve book");
    }
  };

  const handleToggleFavorite = async (book) => {
    const isFav = favoriteIds.has(book._id);
    try {
      if (isFav) {
        await axios.delete(`${API}/books/${book._id}/favorite`, authHeader());
        setFavoriteIds((prev) => {
          const next = new Set(prev);
          next.delete(book._id);
          return next;
        });
      } else {
        await axios.post(`${API}/books/${book._id}/favorite`, {}, authHeader());
        setFavoriteIds((prev) => new Set(prev).add(book._id));
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update favorites");
    }
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setEditingBook(null);
    fetchBooks();
  };

  return (
    <div className="dashboard-container">
      <div className="students-header mb-4">
        <div>
          <h2 className="fw-bold"><FaBook className="me-2" />Books</h2>
          <p className="text-muted mb-0">{pagination.total} book{pagination.total === 1 ? "" : "s"} in the catalog</p>
        </div>
        {canManage && (
          <div className="d-flex gap-2">
            <button
              className="btn btn-outline-primary d-flex align-items-center gap-2"
              onClick={() => setShowBulkImport(true)}
            >
              <FaFileExcel /> Bulk Import
            </button>
            <button
              className="btn text-white d-flex align-items-center gap-2"
              style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "10px" }}
              onClick={() => { setEditingBook(null); setShowForm(true); }}
            >
              <FaPlus /> Add Book
            </button>
          </div>
        )}
      </div>

      <div className="card custom-card mb-3 p-3">
        <div className="row g-2 align-items-center">
          <div className="col-md-3">
            <div className="input-group">
              <span className="input-group-text bg-white"><FaSearch className="text-muted" /></span>
              <input
                type="text"
                className="form-control"
                placeholder="Title, ISBN, author, publisher..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
          </div>

          <div className="col-md-2">
            <select
              className="form-select"
              value={categoryFilter}
              onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="col-md-2">
            <select
              className="form-select"
              value={availabilityFilter}
              onChange={(e) => { setAvailabilityFilter(e.target.value); setPage(1); }}
            >
              <option value="">Any Availability</option>
              <option value="available">Available</option>
              <option value="unavailable">Unavailable</option>
              <option value="reserved">Reserved</option>
            </select>
          </div>

          <div className="col-md-2">
            <select
              className="form-select"
              value={minRatingFilter}
              onChange={(e) => { setMinRatingFilter(e.target.value); setPage(1); }}
            >
              <option value="">Any Rating</option>
              <option value="4">4★ & up</option>
              <option value="3">3★ & up</option>
              <option value="2">2★ & up</option>
              <option value="1">1★ & up</option>
            </select>
          </div>

          <div className="col-md-3">
            <div className="d-flex gap-1">
              <select
                className="form-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="createdAt">Date Added</option>
                <option value="title">Title</option>
                <option value="totalCopies">Total Copies</option>
                <option value="availableCopies">Available</option>
                <option value="totalReviews">Most Popular</option>
                <option value="averageRating">Highest Rated</option>
              </select>
              <button className="btn btn-outline-secondary" onClick={toggleSortOrder} title="Toggle sort order">
                {sortOrder === "asc" ? <FaSortAmountUp /> : <FaSortAmountDown />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <div className="text-center text-muted py-5">Loading books...</div>
      ) : books.length === 0 ? (
        <div className="card custom-card p-5 text-center text-muted">
          No books found. {canManage && "Click \"Add Book\" to create your first entry."}
        </div>
      ) : (
        <div className="row g-3">
          {books.map((book) => (
            <div className="col-md-3 col-sm-6" key={book._id}>
              <div className="book-card">
                <div className="book-cover">
                  {book.coverImage ? (
                    <img src={`${SERVER_ORIGIN}${book.coverImage}`} alt={book.title} />
                  ) : (
                    <div className="book-cover-placeholder"><FaBook size={32} /></div>
                  )}
                  <span className={`status-badge book-status-badge ${STATUS_CLASS[book.status] || "status-new"}`}>
                    {book.status}
                  </span>
                </div>
                <div className="book-info">
                  <h6 className="fw-bold mb-1 text-truncate" title={book.title}>{book.title}</h6>
                  <p className="text-muted small mb-1">{book.author?.name || "Unknown Author"}</p>
                  {book.totalReviews > 0 && (
                    <p className="small mb-1 text-warning">★ {book.averageRating} ({book.totalReviews})</p>
                  )}
                  <p className="small mb-2">
                    <span className={book.availableCopies > 0 ? "text-success" : "text-danger"}>
                      {book.availableCopies}/{book.totalCopies} available
                    </span>
                  </p>
                  <div className="d-flex gap-2">
                    <button className="icon-btn" title="View Details" onClick={() => setViewingBook(book)}>
                      <FaEye />
                    </button>
                    {canManage && (
                      <>
                        <button className="icon-btn" title="Edit" onClick={() => { setEditingBook(book); setShowForm(true); }}>
                          <FaEdit />
                        </button>
                        <button className="icon-btn delete" title="Delete" onClick={() => handleDelete(book)}>
                          <FaTrash />
                        </button>
                      </>
                    )}
                    {!canManage && book.availableCopies <= 0 && (
                      <button className="icon-btn" title="Reserve this book" onClick={() => handleReserve(book)}>
                        <FaBookmark />
                      </button>
                    )}
                    {!canManage && (
                      <button className="icon-btn" title={favoriteIds.has(book._id) ? "Remove from favorites" : "Add to favorites"} onClick={() => handleToggleFavorite(book)}>
                        {favoriteIds.has(book._id) ? <FaHeart color="#dc2626" /> : <FaRegHeart />}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="d-flex justify-content-center gap-2 mt-4">
          <button className="btn btn-sm btn-outline-secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </button>
          <span className="align-self-center small text-muted">Page {page} of {pagination.pages}</span>
          <button className="btn btn-sm btn-outline-secondary" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)}>
            Next
          </button>
        </div>
      )}

      {showForm && (
        <BookFormModal
          book={editingBook}
          onClose={() => { setShowForm(false); setEditingBook(null); }}
          onSuccess={handleFormSuccess}
        />
      )}

      {viewingBook && (
        <div className="enquiry-modal-overlay" onClick={() => setViewingBook(null)}>
          <div className="enquiry-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">{viewingBook.title}</h5>
              <button className="btn-close" onClick={() => setViewingBook(null)}></button>
            </div>
            <div className="row g-3">
              {viewingBook.coverImage && (
                <div className="col-12 text-center mb-2">
                  <img
                    src={`${SERVER_ORIGIN}${viewingBook.coverImage}`}
                    alt={viewingBook.title}
                    style={{ maxHeight: "200px", borderRadius: "8px" }}
                  />
                </div>
              )}
              <div className="col-6 small"><strong>ISBN:</strong><br />{viewingBook.isbn}</div>
              <div className="col-6 small"><strong>Category:</strong><br />{viewingBook.category?.name || "-"}</div>
              <div className="col-6 small"><strong>Author:</strong><br />{viewingBook.author?.name || "-"}</div>
              <div className="col-6 small"><strong>Publisher:</strong><br />{viewingBook.publisher?.name || "-"}</div>
              <div className="col-6 small"><strong>Department:</strong><br />{viewingBook.department?.name || "-"}</div>
              <div className="col-6 small"><strong>Subject:</strong><br />{viewingBook.subject?.name || "-"}</div>
              <div className="col-6 small"><strong>Edition:</strong><br />{viewingBook.edition || "-"}</div>
              <div className="col-6 small"><strong>Language:</strong><br />{viewingBook.language}</div>
              <div className="col-6 small"><strong>Shelf / Rack:</strong><br />{viewingBook.shelfNumber || "-"} / {viewingBook.rackNumber || "-"}</div>
              <div className="col-6 small"><strong>Copies:</strong><br />{viewingBook.availableCopies} available of {viewingBook.totalCopies}</div>
              <div className="col-12 small"><strong>Description:</strong><br />{viewingBook.description || "No description provided."}</div>
            </div>

            <BookReviews bookId={viewingBook._id} onRatingChange={fetchBooks} />
          </div>
        </div>
      )}

      {showBulkImport && (
        <BulkImportModal
          onClose={() => setShowBulkImport(false)}
          onImportComplete={fetchBooks}
        />
      )}

      {confirmDialog && (
        <ConfirmDialog {...confirmDialog} onCancel={() => setConfirmDialog(null)} />
      )}
    </div>
  );
}

export default Books;