import Book from "../models/Book.js";
import Issue from "../models/LibraryIssue.js";
import Reservation from "../models/Reservation.js";

// ─────────────────────────────────────────────────────────────
// GET /api/library/analytics   (Admin / Librarian)
// Single endpoint returning both the summary cards and all chart
// data, so the dashboard makes one request instead of six.
// ─────────────────────────────────────────────────────────────
export const getAnalytics = async (req, res) => {
  try {
    const now = new Date();
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    // ── Summary cards ──────────────────────────────────────────
    const [
      totalBooks,
      availableBooksAgg,
      issuedCount,
      reservedCount,
      overdueCount,
      lostCount,
    ] = await Promise.all([
      Book.countDocuments(),
      Book.aggregate([{ $group: { _id: null, sum: { $sum: "$availableCopies" } } }]),
      Issue.countDocuments({ status: "Issued" }),
      Reservation.countDocuments({ status: { $in: ["Active", "Notified"] } }),
      Issue.countDocuments({ status: "Issued", dueDate: { $lt: now } }),
      Book.countDocuments({ status: "Lost" }),
    ]);
    const availableBooks = availableBooksAgg[0]?.sum || 0;

    // ── Monthly issues / returns, last 6 months ──────────────────
    const monthlyIssuesRaw = await Issue.aggregate([
      { $match: { issueDate: { $gte: sixMonthsAgo } } },
      { $group: { _id: { year: { $year: "$issueDate" }, month: { $month: "$issueDate" } }, count: { $sum: 1 } } },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]);
    const monthlyReturnsRaw = await Issue.aggregate([
      { $match: { returnDate: { $gte: sixMonthsAgo } } },
      { $group: { _id: { year: { $year: "$returnDate" }, month: { $month: "$returnDate" } }, count: { $sum: 1 } } },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]);

    // Build a fixed 6-month scaffold so months with zero activity
    // still show up as 0 rather than being skipped in the chart.
    const monthLabels = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      monthLabels.push({ year: d.getFullYear(), month: d.getMonth() + 1, label: d.toLocaleString("default", { month: "short" }) });
    }
    const findCount = (rows, year, month) => rows.find((r) => r._id.year === year && r._id.month === month)?.count || 0;
    const monthlyActivity = monthLabels.map(({ year, month, label }) => ({
      month: label,
      issued: findCount(monthlyIssuesRaw, year, month),
      returned: findCount(monthlyReturnsRaw, year, month),
    }));

    // ── Category usage (issue count per category) ────────────────
    const categoryUsageRaw = await Issue.aggregate([
      { $lookup: { from: "books", localField: "book", foreignField: "_id", as: "bookDoc" } },
      { $unwind: "$bookDoc" },
      { $lookup: { from: "bookcategories", localField: "bookDoc.category", foreignField: "_id", as: "categoryDoc" } },
      { $unwind: { path: "$categoryDoc", preserveNullAndEmptyArrays: true } },
      { $group: { _id: { $ifNull: ["$categoryDoc.name", "Uncategorized"] }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]);
    const categoryUsage = categoryUsageRaw.map((c) => ({ category: c._id, count: c.count }));

    // ── Most borrowed books (top 5 by issue count) ────────────────
    const mostBorrowedRaw = await Issue.aggregate([
      { $group: { _id: "$book", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
      { $lookup: { from: "books", localField: "_id", foreignField: "_id", as: "bookDoc" } },
      { $unwind: "$bookDoc" },
      { $project: { title: "$bookDoc.title", count: 1 } },
    ]);

    // ── Top readers (top 5 users by issue count) ─────────────────
    const topReadersRaw = await Issue.aggregate([
      { $group: { _id: "$user", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
      { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "userDoc" } },
      { $unwind: "$userDoc" },
      { $project: { name: "$userDoc.name", role: "$userDoc.role", count: 1 } },
    ]);

    return res.json({
      success: true,
      cards: {
        totalBooks,
        availableBooks,
        issuedBooks: issuedCount,
        reservedBooks: reservedCount,
        overdueBooks: overdueCount,
        lostBooks: lostCount,
      },
      monthlyActivity,
      categoryUsage,
      mostBorrowedBooks: mostBorrowedRaw,
      topReaders: topReadersRaw,
    });
  } catch (err) {
    console.error("GET ANALYTICS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};