import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import Book from "../models/Book.js";
import Issue from "../models/LibraryIssue.js";
import User from "../models/User.js";
import Department from "../models/Department.js";

const REPORT_FETCHERS = {
  books: async () => {
    const books = await Book.find()
      .populate("category", "name")
      .populate("author", "name")
      .populate("publisher", "name")
      .sort({ title: 1 });

    return {
      title: "Books Catalog",
      columns: [
        { header: "Title", key: "title" },
        { header: "ISBN", key: "isbn" },
        { header: "Category", key: "category" },
        { header: "Author", key: "author" },
        { header: "Publisher", key: "publisher" },
        { header: "Total Copies", key: "totalCopies" },
        { header: "Available", key: "availableCopies" },
        { header: "Status", key: "status" },
      ],
      rows: books.map((b) => ({
        title: b.title,
        isbn: b.isbn,
        category: b.category?.name || "-",
        author: b.author?.name || "-",
        publisher: b.publisher?.name || "-",
        totalCopies: b.totalCopies,
        availableCopies: b.availableCopies,
        status: b.status,
      })),
    };
  },

  issues: async () => {
    const issues = await Issue.find()
      .populate("book", "title isbn")
      .populate("user", "name role")
      .sort({ issueDate: -1 });

    return {
      title: "Issue History",
      columns: [
        { header: "Book", key: "book" },
        { header: "ISBN", key: "isbn" },
        { header: "Member", key: "member" },
        { header: "Role", key: "role" },
        { header: "Issue Date", key: "issueDate" },
        { header: "Due Date", key: "dueDate" },
        { header: "Return Date", key: "returnDate" },
        { header: "Status", key: "status" },
        { header: "Fine", key: "fine" },
      ],
      rows: issues.map((i) => ({
        book: i.book?.title || "-",
        isbn: i.book?.isbn || "-",
        member: i.user?.name || "-",
        role: i.user?.role || "-",
        issueDate: i.issueDate ? new Date(i.issueDate).toLocaleDateString() : "-",
        dueDate: i.dueDate ? new Date(i.dueDate).toLocaleDateString() : "-",
        returnDate: i.returnDate ? new Date(i.returnDate).toLocaleDateString() : "-",
        status: i.status,
        fine: i.fine || 0,
      })),
    };
  },

  overdue: async () => {
    const now = new Date();
    const issues = await Issue.find({ status: "Issued", dueDate: { $lt: now } })
      .populate("book", "title isbn")
      .populate("user", "name role email")
      .sort({ dueDate: 1 });

    return {
      title: "Overdue Books",
      columns: [
        { header: "Book", key: "book" },
        { header: "Member", key: "member" },
        { header: "Role", key: "role" },
        { header: "Email", key: "email" },
        { header: "Due Date", key: "dueDate" },
        { header: "Days Overdue", key: "daysOverdue" },
      ],
      rows: issues.map((i) => ({
        book: i.book?.title || "-",
        member: i.user?.name || "-",
        role: i.user?.role || "-",
        email: i.user?.email || "-",
        dueDate: new Date(i.dueDate).toLocaleDateString(),
        daysOverdue: Math.ceil((now - new Date(i.dueDate)) / (1000 * 60 * 60 * 24)),
      })),
    };
  },

  fines: async () => {
    const issues = await Issue.find({ fine: { $gt: 0 } })
      .populate("book", "title")
      .populate("user", "name role")
      .sort({ returnDate: -1 });

    return {
      title: "Fine Collection",
      columns: [
        { header: "Book", key: "book" },
        { header: "Member", key: "member" },
        { header: "Role", key: "role" },
        { header: "Fine Amount", key: "fine" },
        { header: "Status", key: "paidStatus" },
        { header: "Return Date", key: "returnDate" },
      ],
      rows: issues.map((i) => ({
        book: i.book?.title || "-",
        member: i.user?.name || "-",
        role: i.user?.role || "-",
        fine: i.fine,
        paidStatus: i.finePaid ? "Paid" : "Pending",
        returnDate: i.returnDate ? new Date(i.returnDate).toLocaleDateString() : "-",
      })),
    };
  },

  department: async () => {
    const rows = await Issue.aggregate([
      { $lookup: { from: "books", localField: "book", foreignField: "_id", as: "bookDoc" } },
      { $unwind: "$bookDoc" },
      { $lookup: { from: "departments", localField: "bookDoc.department", foreignField: "_id", as: "deptDoc" } },
      { $unwind: { path: "$deptDoc", preserveNullAndEmptyArrays: true } },
      { $group: { _id: { $ifNull: ["$deptDoc.name", "Unassigned"] }, totalIssues: { $sum: 1 } } },
      { $sort: { totalIssues: -1 } },
    ]);

    return {
      title: "Department Usage Report",
      columns: [
        { header: "Department", key: "department" },
        { header: "Total Books Issued", key: "totalIssues" },
      ],
      rows: rows.map((r) => ({ department: r._id, totalIssues: r.totalIssues })),
    };
  },

  students: async () => {
    const rows = await Issue.aggregate([
      { $lookup: { from: "users", localField: "user", foreignField: "_id", as: "userDoc" } },
      { $unwind: "$userDoc" },
      { $match: { "userDoc.role": "student" } },
      {
        $group: {
          _id: "$userDoc._id",
          name: { $first: "$userDoc.name" },
          totalIssued: { $sum: 1 },
          currentlyHeld: { $sum: { $cond: [{ $eq: ["$status", "Issued"] }, 1, 0] } },
          totalFines: { $sum: "$fine" },
        },
      },
      { $sort: { totalIssued: -1 } },
    ]);

    return {
      title: "Student Borrowing Report",
      columns: [
        { header: "Student", key: "name" },
        { header: "Total Books Issued", key: "totalIssued" },
        { header: "Currently Held", key: "currentlyHeld" },
        { header: "Total Fines (₹)", key: "totalFines" },
      ],
      rows,
    };
  },

  faculty: async () => {
    const rows = await Issue.aggregate([
      { $lookup: { from: "users", localField: "user", foreignField: "_id", as: "userDoc" } },
      { $unwind: "$userDoc" },
      { $match: { "userDoc.role": "faculty" } },
      {
        $group: {
          _id: "$userDoc._id",
          name: { $first: "$userDoc.name" },
          totalIssued: { $sum: 1 },
          currentlyHeld: { $sum: { $cond: [{ $eq: ["$status", "Issued"] }, 1, 0] } },
          totalFines: { $sum: "$fine" },
        },
      },
      { $sort: { totalIssued: -1 } },
    ]);

    return {
      title: "Faculty Borrowing Report",
      columns: [
        { header: "Faculty", key: "name" },
        { header: "Total Books Issued", key: "totalIssued" },
        { header: "Currently Held", key: "currentlyHeld" },
        { header: "Total Fines (₹)", key: "totalFines" },
      ],
      rows,
    };
  },
};

const renderExcel = async (res, { title, columns, rows }) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(title.slice(0, 31));
  sheet.columns = columns.map((c) => ({ header: c.header, key: c.key, width: 20 }));
  sheet.getRow(1).font = { bold: true };
  rows.forEach((r) => sheet.addRow(r));

  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename=${title.replace(/\s+/g, "_")}.xlsx`);
  await workbook.xlsx.write(res);
  res.end();
};

const renderCSV = (res, { title, columns, rows }) => {
  const escape = (val) => {
    const str = String(val ?? "");
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const header = columns.map((c) => escape(c.header)).join(",");
  const lines = rows.map((r) => columns.map((c) => escape(r[c.key])).join(","));
  const csv = [header, ...lines].join("\n");

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename=${title.replace(/\s+/g, "_")}.csv`);
  res.send(csv);
};

const renderPDF = (res, { title, columns, rows }) => {
  const doc = new PDFDocument({ margin: 30, size: "A4", layout: "landscape" });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename=${title.replace(/\s+/g, "_")}.pdf`);
  doc.pipe(res);

  doc.fontSize(16).text(title, { align: "center" });
  doc.moveDown();
  doc.fontSize(9).fillColor("gray").text(`Generated: ${new Date().toLocaleString()}`, { align: "center" });
  doc.moveDown(1.5);

  const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const colWidth = pageWidth / columns.length;
  let y = doc.y;

  doc.fontSize(9).fillColor("black").font("Helvetica-Bold");
  columns.forEach((c, i) => {
    doc.text(c.header, doc.page.margins.left + i * colWidth, y, { width: colWidth, ellipsis: true });
  });
  y += 18;
  doc.moveTo(doc.page.margins.left, y - 4).lineTo(doc.page.width - doc.page.margins.right, y - 4).stroke();

  doc.font("Helvetica").fontSize(8);
  rows.forEach((row) => {
    if (y > doc.page.height - doc.page.margins.bottom - 20) {
      doc.addPage();
      y = doc.page.margins.top;
    }
    columns.forEach((c, i) => {
      doc.text(String(row[c.key] ?? "-"), doc.page.margins.left + i * colWidth, y, { width: colWidth, ellipsis: true });
    });
    y += 16;
  });

  doc.end();
};

export const exportReport = async (req, res) => {
  try {
    const { reportType } = req.params;
    const { format = "xlsx" } = req.query;

    const fetcher = REPORT_FETCHERS[reportType];
    if (!fetcher) {
      return res.status(400).json({ success: false, message: `Unknown report type: ${reportType}` });
    }

    const data = await fetcher();

    if (format === "xlsx") return renderExcel(res, data);
    if (format === "csv") return renderCSV(res, data);
    if (format === "pdf") return renderPDF(res, data);

    return res.status(400).json({ success: false, message: `Unknown format: ${format}` });
  } catch (err) {
    console.error("EXPORT REPORT ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error generating report" });
  }
};

export const listReportTypes = async (req, res) => {
  return res.json({
    success: true,
    reportTypes: [
      { key: "books", label: "Books Catalog" },
      { key: "issues", label: "Issue History" },
      { key: "overdue", label: "Overdue Books" },
      { key: "fines", label: "Fine Collection" },
      { key: "department", label: "Department Usage" },
      { key: "students", label: "Student Borrowing" },
      { key: "faculty", label: "Faculty Borrowing" },
    ],
  });
};