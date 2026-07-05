import Reservation from "../models/Reservation.js";
import Book from "../models/Book.js";
import { sendMail, reservationAvailableEmail } from "../utils/mailer.js";

const POPULATE_RESERVATION = [
  { path: "book", select: "title isbn coverImage totalCopies availableCopies" },
  { path: "user", select: "name email role" },
];

// ─────────────────────────────────────────────────────────────
// POST /api/library/reservations   (Student / Faculty)
// body: { bookId }
// Only allowed while the book currently has zero available copies
// — if copies exist, the librarian should just issue it directly.
// ─────────────────────────────────────────────────────────────
export const createReservation = async (req, res) => {
  try {
    const { bookId } = req.body;
    if (!bookId) {
      return res.status(400).json({ success: false, message: "bookId is required" });
    }

    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ success: false, message: "Book not found" });
    }

    if (book.availableCopies > 0) {
      return res.status(400).json({
        success: false,
        message: `"${book.title}" currently has copies available — no need to reserve, ask the librarian to issue it`,
      });
    }

    const existing = await Reservation.findOne({
      book: bookId,
      user: req.user.id,
      status: { $in: ["Active", "Notified"] },
    });
    if (existing) {
      return res.status(409).json({ success: false, message: "You already have an active reservation for this book" });
    }

    const reservation = await Reservation.create({
      book: bookId,
      user: req.user.id,
      status: "Active",
    });

    const populated = await Reservation.findById(reservation._id).populate(POPULATE_RESERVATION);

    return res.status(201).json({
      success: true,
      message: `Reserved "${book.title}" — you'll be emailed when a copy becomes available`,
      reservation: populated,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: "You already have an active reservation for this book" });
    }
    console.error("CREATE RESERVATION ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/library/reservations/my   (any authenticated role)
// ─────────────────────────────────────────────────────────────
export const getMyReservations = async (req, res) => {
  try {
    const reservations = await Reservation.find({ user: req.user.id })
      .populate(POPULATE_RESERVATION)
      .sort({ createdAt: -1 });

    return res.json({ success: true, reservations });
  } catch (err) {
    console.error("GET MY RESERVATIONS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/library/reservations   (Admin / Librarian)
// Optional filters: status, bookId
// ─────────────────────────────────────────────────────────────
export const getReservations = async (req, res) => {
  try {
    const { status, bookId, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (bookId) filter.book = bookId;

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);

    const [reservations, total] = await Promise.all([
      Reservation.find(filter)
        .populate(POPULATE_RESERVATION)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Reservation.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      reservations,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    console.error("GET RESERVATIONS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/library/reservations/:id/cancel
// Owner can cancel their own; admin/librarian can cancel any.
// ─────────────────────────────────────────────────────────────
export const cancelReservation = async (req, res) => {
  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      return res.status(404).json({ success: false, message: "Reservation not found" });
    }

    const isStaff = ["admin", "librarian"].includes(req.user.role);
    if (!isStaff && reservation.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    if (["Fulfilled", "Cancelled"].includes(reservation.status)) {
      return res.status(400).json({ success: false, message: `This reservation is already ${reservation.status.toLowerCase()}` });
    }

    reservation.status = "Cancelled";
    reservation.cancelledBy = req.user.id;
    await reservation.save();

    return res.json({ success: true, message: "Reservation cancelled" });
  } catch (err) {
    console.error("CANCEL RESERVATION ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// Internal helper — NOT a route. Called from returnBook() once a
// copy becomes available again. Emails everyone with an Active
// reservation for that book and flips them to "Notified" so the
// same person doesn't get emailed twice for the same availability.
// Errors here are logged but never thrown — a failed notification
// email shouldn't fail the return-book request itself.
// ─────────────────────────────────────────────────────────────
export const notifyReservationsForBook = async (bookId, bookTitle) => {
  try {
    const activeReservations = await Reservation.find({ book: bookId, status: "Active" }).populate("user", "name email");

    for (const reservation of activeReservations) {
      if (reservation.user?.email) {
        const { subject, html } = reservationAvailableEmail({
          userName: reservation.user.name,
          bookTitle,
        });
        await sendMail({ to: reservation.user.email, subject, html });
      }
      reservation.status = "Notified";
      reservation.notifiedAt = new Date();
      await reservation.save();
    }
  } catch (err) {
    console.error("NOTIFY RESERVATIONS ERROR:", err);
  }
};

// ─────────────────────────────────────────────────────────────
// Internal helper — NOT a route. Called from issueBook() right
// after a book is issued, to mark any matching reservation by
// that same user for that same book as Fulfilled.
// ─────────────────────────────────────────────────────────────
export const fulfillReservationIfAny = async (bookId, userId) => {
  try {
    await Reservation.findOneAndUpdate(
      { book: bookId, user: userId, status: { $in: ["Active", "Notified"] } },
      { status: "Fulfilled" }
    );
  } catch (err) {
    console.error("FULFILL RESERVATION ERROR:", err);
  }
};