import Issue from "../models/LibraryIssue.js";
import Book from "../models/Book.js";
import User from "../models/User.js";
import { notifyReservationsForBook, fulfillReservationIfAny } from "./reservationController.js";
import { getLibrarySettings } from "../models/LibrarySetting.js";

const POPULATE_ISSUE = [
  { path: "book", select: "title isbn coverImage totalCopies availableCopies" },
  { path: "user", select: "name email role" },
  { path: "issuedBy", select: "name" },
  { path: "returnedBy", select: "name" },
];

const addDays = (date, days) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

const daysBetween = (from, to) =>
  Math.max(0, Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24)));

// Applies grace period + max fine cap from settings to a raw
// overdue-day count. Used both for the live "if returned today"
// projection and the real fine calculated on actual return.
const calculateFine = (overdueDays, settings) => {
  const billableDays = Math.max(0, overdueDays - settings.gracePeriodDays);
  const rawFine = billableDays * settings.finePerDay;
  return Math.min(rawFine, settings.maxFine);
};

// Adds derived, never-stale fields for the frontend: whether it's
// overdue right now, and what the fine WOULD be if returned today.
const withDerivedFields = (issueDoc, settings) => {
  const issue = issueDoc.toObject ? issueDoc.toObject() : issueDoc;
  if (issue.status === "Issued") {
    const now = new Date();
    const overdueDays = daysBetween(issue.dueDate, now);
    issue.isOverdue = overdueDays > settings.gracePeriodDays;
    issue.overdueDays = overdueDays;
    issue.projectedFine = calculateFine(overdueDays, settings);
  } else {
    issue.isOverdue = false;
    issue.overdueDays = 0;
    issue.projectedFine = 0;
  }
  return issue;
};

// ─────────────────────────────────────────────────────────────
// POST /api/library/issues   (Admin / Librarian)
// body: { bookId, userId, dueDate? }
// ─────────────────────────────────────────────────────────────
export const issueBook = async (req, res) => {
  try {
    const { bookId, userId, dueDate } = req.body;

    if (!bookId || !userId) {
      return res.status(400).json({ success: false, message: "Book and member are required" });
    }

    const settings = await getLibrarySettings();

    const [book, member] = await Promise.all([
      Book.findById(bookId),
      User.findById(userId),
    ]);

    if (!book) {
      return res.status(404).json({ success: false, message: "Book not found" });
    }
    if (!member) {
      return res.status(404).json({ success: false, message: "Member not found" });
    }
    if (!["student", "faculty"].includes(member.role)) {
      return res.status(400).json({ success: false, message: "Books can only be issued to students or faculty" });
    }
    if (book.availableCopies <= 0) {
      return res.status(400).json({ success: false, message: `No copies of "${book.title}" are currently available` });
    }

    const duplicate = await Issue.findOne({ book: bookId, user: userId, status: "Issued" });
    if (duplicate) {
      return res.status(409).json({ success: false, message: `${member.name} already has this book issued` });
    }

    const activeCount = await Issue.countDocuments({ user: userId, status: "Issued" });
    const limit = member.role === "student" ? settings.maxBooksPerStudent : settings.maxBooksPerFaculty;
    if (activeCount >= limit) {
      return res.status(400).json({
        success: false,
        message: `${member.name} has reached the limit of ${limit} issued books for a ${member.role}`,
      });
    }

    const issueDate = new Date();
    const computedDueDate = dueDate ? new Date(dueDate) : addDays(issueDate, settings.borrowDurationDays);
    if (Number.isNaN(computedDueDate.getTime()) || computedDueDate <= issueDate) {
      return res.status(400).json({ success: false, message: "Due date must be a valid date after today" });
    }

    const issue = await Issue.create({
      book: bookId,
      user: userId,
      issuedBy: req.user?.id,
      issueDate,
      dueDate: computedDueDate,
      status: "Issued",
    });

    book.availableCopies -= 1;
    await book.save();

    await fulfillReservationIfAny(bookId, userId);

    const populated = await Issue.findById(issue._id).populate(POPULATE_ISSUE);

    return res.status(201).json({
      success: true,
      message: `"${book.title}" issued to ${member.name}`,
      issue: withDerivedFields(populated, settings),
    });
  } catch (err) {
    console.error("ISSUE BOOK ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/library/issues/:id/return   (Admin / Librarian)
// ─────────────────────────────────────────────────────────────
export const returnBook = async (req, res) => {
  try {
    const settings = await getLibrarySettings();

    const issue = await Issue.findById(req.params.id).populate("book");
    if (!issue) {
      return res.status(404).json({ success: false, message: "Issue record not found" });
    }
    if (issue.status !== "Issued") {
      return res.status(400).json({ success: false, message: `This book was already marked "${issue.status}"` });
    }

    const returnDate = new Date();
    const overdueDays = daysBetween(issue.dueDate, returnDate);
    const fine = calculateFine(overdueDays, settings);

    issue.returnDate = returnDate;
    issue.status = "Returned";
    issue.fine = fine;
    issue.returnedBy = req.user?.id;
    await issue.save();

    const book = issue.book;
    if (book) {
      book.availableCopies = Math.min(book.availableCopies + 1, book.totalCopies);
      await book.save();

      if (book.availableCopies > 0) {
        await notifyReservationsForBook(book._id, book.title);
      }
    }

    const populated = await Issue.findById(issue._id).populate(POPULATE_ISSUE);

    return res.json({
      success: true,
      message: fine > 0
        ? `Book returned — ${overdueDays} day(s) overdue, fine of ₹${fine} applies`
        : "Book returned on time",
      issue: withDerivedFields(populated, settings),
    });
  } catch (err) {
    console.error("RETURN BOOK ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/library/issues/:id/fine-paid   (Admin / Librarian)
// ─────────────────────────────────────────────────────────────
export const markFinePaid = async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      return res.status(404).json({ success: false, message: "Issue record not found" });
    }
    if (issue.fine <= 0) {
      return res.status(400).json({ success: false, message: "This record has no fine to pay" });
    }
    issue.finePaid = true;
    await issue.save();

    const populated = await Issue.findById(issue._id).populate(POPULATE_ISSUE);
    const settings = await getLibrarySettings();
    return res.json({ success: true, message: "Fine marked as paid", issue: withDerivedFields(populated, settings) });
  } catch (err) {
    console.error("MARK FINE PAID ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/library/issues   (any authenticated role)
// ─────────────────────────────────────────────────────────────
export const getIssues = async (req, res) => {
  try {
    const settings = await getLibrarySettings();
    const {
      status, overdue, bookId, search,
      sortBy = "issueDate", sortOrder = "desc",
      page = 1, limit = 20,
    } = req.query;

    const filter = {};
    const isStaff = ["admin", "librarian"].includes(req.user.role);

    if (isStaff) {
      if (req.query.userId) filter.user = req.query.userId;
    } else {
      filter.user = req.user.id;
    }

    if (status) filter.status = status;
    if (bookId) filter.book = bookId;
    if (overdue === "true") {
      filter.status = "Issued";
      filter.dueDate = { $lt: new Date() };
    }

    const ALLOWED_SORT_FIELDS = ["issueDate", "dueDate", "returnDate", "fine"];
    const sortField = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : "issueDate";
    const sortDirection = sortOrder === "asc" ? 1 : -1;

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);

    let query = Issue.find(filter)
      .populate(POPULATE_ISSUE)
      .sort({ [sortField]: sortDirection });

    if (search?.trim()) {
      const all = await query;
      const term = search.trim().toLowerCase();
      const filtered = all.filter(
        (i) =>
          i.book?.title?.toLowerCase().includes(term) ||
          i.user?.name?.toLowerCase().includes(term) ||
          i.book?.isbn?.toLowerCase().includes(term)
      );
      const total = filtered.length;
      const paged = filtered.slice((pageNum - 1) * limitNum, pageNum * limitNum);
      return res.json({
        success: true,
        issues: paged.map((i) => withDerivedFields(i, settings)),
        pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
      });
    }

    const [issues, total] = await Promise.all([
      query.skip((pageNum - 1) * limitNum).limit(limitNum),
      Issue.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      issues: issues.map((i) => withDerivedFields(i, settings)),
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    console.error("GET ISSUES ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/library/issues/:id   (any authenticated role)
// ─────────────────────────────────────────────────────────────
export const getIssueById = async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id).populate(POPULATE_ISSUE);
    if (!issue) {
      return res.status(404).json({ success: false, message: "Issue record not found" });
    }
    const isStaff = ["admin", "librarian"].includes(req.user.role);
    if (!isStaff && issue.user._id.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }
    const settings = await getLibrarySettings();
    return res.json({ success: true, issue: withDerivedFields(issue, settings) });
  } catch (err) {
    console.error("GET ISSUE ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};