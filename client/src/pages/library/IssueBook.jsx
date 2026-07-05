import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import {
  FaSearch,
  FaBook,
  FaUserGraduate,
  FaChalkboardTeacher,
  FaExchangeAlt,
  FaTimes,
} from "react-icons/fa";
import "../admin/style/dashboard.css";
import "./style/library.css";

const API = "http://localhost:5000/api/library";
const SERVER_ORIGIN = "http://localhost:5000";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const todayPlus = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

function IssueBook() {
  // ── Book search ──
  const [bookQuery, setBookQuery] = useState("");
  const [bookResults, setBookResults] = useState([]);
  const [selectedBook, setSelectedBook] = useState(null);
  const [bookSearching, setBookSearching] = useState(false);

  // ── Member search ──
  const [memberQuery, setMemberQuery] = useState("");
  const [memberResults, setMemberResults] = useState([]);
  const [selectedMember, setSelectedMember] = useState(null);
  const [memberSearching, setMemberSearching] = useState(false);

  const [dueDate, setDueDate] = useState(todayPlus(14));
  const [submitting, setSubmitting] = useState(false);

  const [recent, setRecent] = useState([]);
  const [loadingRecent, setLoadingRecent] = useState(true);

  const fetchRecent = useCallback(async () => {
    setLoadingRecent(true);
    try {
      const res = await axios.get(`${API}/issues`, {
        ...authHeader(),
        params: { status: "Issued", sortBy: "issueDate", sortOrder: "desc", limit: 8 },
      });
      setRecent(res.data.issues || []);
    } catch (err) {
      // non-fatal
    } finally {
      setLoadingRecent(false);
    }
  }, []);

  useEffect(() => { fetchRecent(); }, [fetchRecent]);

  // Debounced book search
  useEffect(() => {
    if (!bookQuery.trim()) { setBookResults([]); return; }
    const t = setTimeout(async () => {
      setBookSearching(true);
      try {
        const res = await axios.get(`${API}/books`, {
          ...authHeader(),
          params: { search: bookQuery.trim(), limit: 6 },
        });
        setBookResults(res.data.books || []);
      } catch (err) {
        // non-fatal
      } finally {
        setBookSearching(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [bookQuery]);

  // Debounced member search
  useEffect(() => {
    if (!memberQuery.trim()) { setMemberResults([]); return; }
    const t = setTimeout(async () => {
      setMemberSearching(true);
      try {
        const res = await axios.get(`${API}/members/search`, {
          ...authHeader(),
          params: { query: memberQuery.trim() },
        });
        setMemberResults(res.data.members || []);
      } catch (err) {
        // non-fatal
      } finally {
        setMemberSearching(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [memberQuery]);

  const handleIssue = async () => {
    if (!selectedBook || !selectedMember) return;
    setSubmitting(true);
    try {
      const res = await axios.post(
        `${API}/issues`,
        { bookId: selectedBook._id, userId: selectedMember._id, dueDate },
        authHeader()
      );
      toast.success(res.data.message || "Book issued");
      setSelectedBook(null);
      setSelectedMember(null);
      setBookQuery("");
      setMemberQuery("");
      setDueDate(todayPlus(14));
      fetchRecent();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to issue book");
    } finally {
      setSubmitting(false);
    }
  };

  const memberLimitReached =
    selectedMember &&
    selectedMember.activeIssues >= (selectedMember.role === "faculty" ? 5 : 3);

  return (
    <div className="dashboard-container">
      <div className="students-header mb-4">
        <div>
          <h2 className="fw-bold"><FaExchangeAlt className="me-2" />Issue Book</h2>
          <p className="text-muted mb-0">Search a book and a member to hand out a copy</p>
        </div>
      </div>

      <div className="row g-3">
        {/* ── BOOK PICKER ── */}
        <div className="col-md-5">
          <div className="card custom-card p-3 h-100">
            <h6 className="fw-bold mb-2"><FaBook className="me-2" />Book</h6>
            {selectedBook ? (
              <div className="d-flex align-items-center gap-2 border rounded p-2">
                {selectedBook.coverImage ? (
                  <img
                    src={`${SERVER_ORIGIN}${selectedBook.coverImage}`}
                    alt={selectedBook.title}
                    style={{ width: 40, height: 56, objectFit: "cover", borderRadius: 4 }}
                  />
                ) : (
                  <div className="book-cover-placeholder" style={{ width: 40, height: 56 }}>
                    <FaBook />
                  </div>
                )}
                <div className="flex-grow-1">
                  <div className="fw-semibold small">{selectedBook.title}</div>
                  <div className="text-muted small">
                    {selectedBook.availableCopies}/{selectedBook.totalCopies} available
                  </div>
                </div>
                <button className="icon-btn" onClick={() => setSelectedBook(null)}><FaTimes /></button>
              </div>
            ) : (
              <>
                <div className="input-group mb-2">
                  <span className="input-group-text bg-white"><FaSearch className="text-muted" /></span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search by title or ISBN..."
                    value={bookQuery}
                    onChange={(e) => setBookQuery(e.target.value)}
                  />
                </div>
                {bookSearching && <div className="text-muted small">Searching...</div>}
                <div className="list-group">
                  {bookResults.map((b) => (
                    <button
                      key={b._id}
                      type="button"
                      className="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
                      disabled={b.availableCopies <= 0}
                      onClick={() => { setSelectedBook(b); setBookResults([]); }}
                    >
                      <span className="small">{b.title}</span>
                      <span className={`small ${b.availableCopies > 0 ? "text-success" : "text-danger"}`}>
                        {b.availableCopies > 0 ? `${b.availableCopies} available` : "None available"}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── MEMBER PICKER ── */}
        <div className="col-md-5">
          <div className="card custom-card p-3 h-100">
            <h6 className="fw-bold mb-2"><FaUserGraduate className="me-2" />Member</h6>
            {selectedMember ? (
              <div className="d-flex align-items-center gap-2 border rounded p-2">
                <div className="flex-grow-1">
                  <div className="fw-semibold small">
                    {selectedMember.name}{" "}
                    <span className="badge bg-secondary text-capitalize">{selectedMember.role}</span>
                  </div>
                  <div className="text-muted small">{selectedMember.email}</div>
                  <div className={`small ${memberLimitReached ? "text-danger" : "text-muted"}`}>
                    {selectedMember.activeIssues} book(s) currently issued
                    {memberLimitReached && " — limit reached"}
                  </div>
                </div>
                <button className="icon-btn" onClick={() => setSelectedMember(null)}><FaTimes /></button>
              </div>
            ) : (
              <>
                <div className="input-group mb-2">
                  <span className="input-group-text bg-white"><FaSearch className="text-muted" /></span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search by name or email..."
                    value={memberQuery}
                    onChange={(e) => setMemberQuery(e.target.value)}
                  />
                </div>
                {memberSearching && <div className="text-muted small">Searching...</div>}
                <div className="list-group">
                  {memberResults.map((m) => (
                    <button
                      key={m._id}
                      type="button"
                      className="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
                      onClick={() => { setSelectedMember(m); setMemberResults([]); }}
                    >
                      <span className="small d-flex align-items-center gap-2">
                        {m.role === "faculty" ? <FaChalkboardTeacher /> : <FaUserGraduate />}
                        {m.name}
                      </span>
                      <span className="text-muted small">{m.activeIssues} out</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── DUE DATE + SUBMIT ── */}
        <div className="col-md-2">
          <div className="card custom-card p-3 h-100 d-flex flex-column justify-content-between">
            <div>
              <label className="form-label small fw-semibold">Due Date</label>
              <input
                type="date"
                className="form-control mb-3"
                value={dueDate}
                min={todayPlus(1)}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <button
              className="btn text-white w-100"
              style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "10px" }}
              disabled={!selectedBook || !selectedMember || submitting || memberLimitReached}
              onClick={handleIssue}
            >
              {submitting ? "Issuing..." : "Issue Book"}
            </button>
          </div>
        </div>
      </div>

      <h6 className="fw-bold mt-4 mb-2">Recently Issued</h6>
      {loadingRecent ? (
        <div className="text-muted small">Loading...</div>
      ) : recent.length === 0 ? (
        <div className="card custom-card p-4 text-center text-muted small">No active issues yet.</div>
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
              </tr>
            </thead>
            <tbody>
              {recent.map((i) => (
                <tr key={i._id}>
                  <td className="small">{i.book?.title}</td>
                  <td className="small">{i.user?.name} <span className="text-muted text-capitalize">({i.user?.role})</span></td>
                  <td className="small">{new Date(i.issueDate).toLocaleDateString()}</td>
                  <td className="small">{new Date(i.dueDate).toLocaleDateString()}</td>
                  <td className="small">
                    {i.isOverdue ? (
                      <span className="status-badge status-rejected">Overdue ({i.overdueDays}d)</span>
                    ) : (
                      <span className="status-badge status-approved">On Time</span>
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

export default IssueBook;
