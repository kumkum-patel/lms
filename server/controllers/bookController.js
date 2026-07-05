import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import Book from "../models/Book.js";
import Reservation from "../models/Reservation.js";
import ExcelJS from "exceljs";
import BookCategory from "../models/BookCategory.js";
import Author from "../models/Author.js";
import Publisher from "../models/Publisher.js";
import Department from "../models/Department.js";
import Semester from "../models/Semester.js";
import Subject from "../models/Subject.js";


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const POPULATE_FIELDS = [
  { path: "category", select: "name" },
  { path: "department", select: "name" },
  { path: "semester", select: "name" },
  { path: "subject", select: "name code" },
  { path: "author", select: "name" },
  { path: "publisher", select: "name" },
];

// ─────────────────────────────────────────────────────────────
// POST /api/library/books   (Admin / Librarian)
// multipart/form-data — coverImage is optional
// ─────────────────────────────────────────────────────────────
export const createBook = async (req, res) => {
  try {
    const {
      title, isbn, category, department, semester, subject,
      author, publisher, edition, language, shelfNumber, rackNumber,
      totalCopies, description, status,
    } = req.body;

    const errors = [];
    if (!title?.trim()) errors.push("Title is required");
    if (!isbn?.trim()) errors.push("ISBN is required");
    if (!category) errors.push("Category is required");
    if (!author) errors.push("Author is required");
    if (!publisher) errors.push("Publisher is required");
    if (totalCopies !== undefined && Number(totalCopies) < 0) {
      errors.push("Total copies cannot be negative");
    }

    if (errors.length > 0) {
      if (req.file) fs.unlink(req.file.path, () => { });
      return res.status(400).json({ success: false, message: errors[0], errors });
    }

    const existing = await Book.findOne({ isbn: isbn.trim() });
    if (existing) {
      if (req.file) fs.unlink(req.file.path, () => { });
      return res.status(409).json({ success: false, message: `A book with ISBN "${isbn}" already exists` });
    }

    const book = await Book.create({
      title: title.trim(),
      isbn: isbn.trim(),
      coverImage: req.file ? `/uploads/library-covers/${req.file.filename}` : "",
      category,
      department: department || undefined,
      semester: semester || undefined,
      subject: subject || undefined,
      author,
      publisher,
      edition: edition?.trim(),
      language: language?.trim() || "English",
      shelfNumber: shelfNumber?.trim(),
      rackNumber: rackNumber?.trim(),
      totalCopies: totalCopies !== undefined ? Number(totalCopies) : 1,
      availableCopies: totalCopies !== undefined ? Number(totalCopies) : 1,
      description: description?.trim(),
      status: status || "Active",
      addedBy: req.user?.id,
    });

    const populated = await Book.findById(book._id).populate(POPULATE_FIELDS);

    return res.status(201).json({ success: true, message: "Book added successfully", book: populated });
  } catch (err) {
    if (req.file) fs.unlink(req.file.path, () => { });
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: "A book with this ISBN already exists" });
    }
    console.error("CREATE BOOK ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/library/books   (any authenticated role)
// Advanced search: title/ISBN/author-name/publisher-name.
// Filters: category, department, semester, subject, author,
// publisher, language, status, availability (available/
// unavailable/reserved), minRating.
// Sort: title, createdAt, totalCopies, availableCopies,
// averageRating, totalReviews (popularity).
// ─────────────────────────────────────────────────────────────
export const getBooks = async (req, res) => {
  try {
    const {
      search, category, department, semester, subject, author, publisher,
      language, status, availability, minRating,
      sortBy = "createdAt", sortOrder = "desc",
      page = 1, limit = 20,
    } = req.query;

    const filter = {};

    if (search?.trim()) {
      const term = search.trim();
      const [matchingAuthors, matchingPublishers] = await Promise.all([
        Author.find({ name: { $regex: term, $options: "i" } }).select("_id"),
        Publisher.find({ name: { $regex: term, $options: "i" } }).select("_id"),
      ]);
      filter.$or = [
        { title: { $regex: term, $options: "i" } },
        { isbn: { $regex: term, $options: "i" } },
        { author: { $in: matchingAuthors.map((a) => a._id) } },
        { publisher: { $in: matchingPublishers.map((p) => p._id) } },
      ];
    }
    if (category) filter.category = category;
    if (department) filter.department = department;
    if (semester) filter.semester = semester;
    if (subject) filter.subject = subject;
    if (author) filter.author = author;
    if (publisher) filter.publisher = publisher;
    if (language) filter.language = language;
    if (status) filter.status = status;
    if (minRating) filter.averageRating = { $gte: Number(minRating) };

    if (availability === "available") filter.availableCopies = { $gt: 0 };
    if (availability === "unavailable") filter.availableCopies = { $lte: 0 };

    let reservedBookIds = null;
    if (availability === "reserved") {
      const activeReservations = await Reservation.find({ status: { $in: ["Active", "Notified"] } }).select("book");
      reservedBookIds = [...new Set(activeReservations.map((r) => r.book.toString()))];
      filter._id = { $in: reservedBookIds };
    }

    const ALLOWED_SORT_FIELDS = ["title", "createdAt", "totalCopies", "availableCopies", "averageRating", "totalReviews"];
    const sortField = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : "createdAt";
    const sortDirection = sortOrder === "asc" ? 1 : -1;

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);

    const [books, total] = await Promise.all([
      Book.find(filter)
        .populate(POPULATE_FIELDS)
        .sort({ [sortField]: sortDirection })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Book.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      books,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    console.error("GET BOOKS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/library/books/:id   (any authenticated role)
// ─────────────────────────────────────────────────────────────
export const getBookById = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id).populate(POPULATE_FIELDS);
    if (!book) {
      return res.status(404).json({ success: false, message: "Book not found" });
    }
    return res.json({ success: true, book });
  } catch (err) {
    console.error("GET BOOK ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/library/books/:id   (Admin / Librarian)
// ─────────────────────────────────────────────────────────────
export const updateBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      if (req.file) fs.unlink(req.file.path, () => { });
      return res.status(404).json({ success: false, message: "Book not found" });
    }

    if (req.body.isbn && req.body.isbn.trim() !== book.isbn) {
      const dup = await Book.findOne({ isbn: req.body.isbn.trim(), _id: { $ne: book._id } });
      if (dup) {
        if (req.file) fs.unlink(req.file.path, () => { });
        return res.status(409).json({ success: false, message: `A book with ISBN "${req.body.isbn}" already exists` });
      }
    }

    const updatableFields = [
      "title", "isbn", "category", "department", "semester", "subject",
      "author", "publisher", "edition", "language", "shelfNumber",
      "rackNumber", "totalCopies", "availableCopies", "description", "status",
    ];

    for (const field of updatableFields) {
      if (req.body[field] !== undefined && req.body[field] !== "") {
        book[field] = field === "totalCopies" || field === "availableCopies"
          ? Number(req.body[field])
          : req.body[field];
      }
    }

    if (req.file) {
      if (book.coverImage) {
        const oldPath = path.join(__dirname, "..", book.coverImage);
        fs.unlink(oldPath, () => { });
      }
      book.coverImage = `/uploads/library-covers/${req.file.filename}`;
    }

    await book.save();

    const populated = await Book.findById(book._id).populate(POPULATE_FIELDS);

    return res.json({ success: true, message: "Book updated successfully", book: populated });
  } catch (err) {
    if (req.file) fs.unlink(req.file.path, () => { });
    if (err.name === "ValidationError") {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error("UPDATE BOOK ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// DELETE /api/library/books/:id   (Admin / Librarian)
// ─────────────────────────────────────────────────────────────
export const deleteBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: "Book not found" });
    }

    if (book.availableCopies < book.totalCopies) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete this book while copies are currently issued",
      });
    }

    if (book.coverImage) {
      const coverPath = path.join(__dirname, "..", book.coverImage);
      fs.unlink(coverPath, () => { });
    }

    await Book.findByIdAndDelete(req.params.id);

    return res.json({ success: true, message: "Book deleted successfully" });
  } catch (err) {
    console.error("DELETE BOOK ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/library/books/bulk-import/template   (Librarian only)
// Generates a blank .xlsx with the correct headers so the
// librarian doesn't have to guess column names/order.
// ─────────────────────────────────────────────────────────────
export const downloadImportTemplate = async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Books");

    sheet.columns = [
      { header: "Title *", key: "title", width: 30 },
      { header: "ISBN *", key: "isbn", width: 18 },
      { header: "Category *", key: "category", width: 18 },
      { header: "Author *", key: "author", width: 22 },
      { header: "Publisher *", key: "publisher", width: 22 },
      { header: "Department", key: "department", width: 18 },
      { header: "Semester", key: "semester", width: 14 },
      { header: "Subject", key: "subject", width: 20 },
      { header: "Edition", key: "edition", width: 12 },
      { header: "Language", key: "language", width: 12 },
      { header: "Shelf Number", key: "shelfNumber", width: 14 },
      { header: "Rack Number", key: "rackNumber", width: 14 },
      { header: "Total Copies *", key: "totalCopies", width: 14 },
      { header: "Description", key: "description", width: 30 },
    ];

    sheet.getRow(1).font = { bold: true };

    sheet.addRow({
      title: "Introduction to Algorithms",
      isbn: "9780262046305",
      category: "Computer Science",
      author: "Thomas H. Cormen",
      publisher: "MIT Press",
      department: "",
      semester: "",
      subject: "",
      edition: "4th",
      language: "English",
      shelfNumber: "A1",
      rackNumber: "R3",
      totalCopies: 5,
      description: "",
    });

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=book-import-template.xlsx"
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error("DOWNLOAD TEMPLATE ERROR:", err);
    return res.status(500).json({ success: false, message: "Failed to generate template" });
  }
};

// ─────────────────────────────────────────────────────────────
// Case-insensitive find-or-create helpers.
// Category/Author/Publisher are auto-created if not found, since
// a librarian typing a new category/author/publisher name in the
// sheet is treated the same as filling out the Add form manually.
// ─────────────────────────────────────────────────────────────
const findOrCreateByName = async (Model, name) => {
  const trimmed = name.trim();
  const existing = await Model.findOne({
    name: { $regex: `^${trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
  });
  if (existing) return existing;
  return Model.create({ name: trimmed });
};

// Department/Semester/Subject are NOT auto-created — they belong
// to the existing academic structure, so an unmatched name is left
// blank on the book rather than creating a fake department.
const findByNameOnly = async (Model, name) => {
  if (!name?.trim()) return null;
  const trimmed = name.trim();
  return Model.findOne({
    name: { $regex: `^${trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
  });
};

// ─────────────────────────────────────────────────────────────
// POST /api/library/books/bulk-import   (Librarian only)
// multipart/form-data, field name "file" — one .xlsx matching
// the template above. Processes row by row so one bad row
// doesn't block the rest; returns a per-row result summary.
// ─────────────────────────────────────────────────────────────
export const bulkImportBooks = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    const sheet = workbook.worksheets[0];

    if (!sheet) {
      return res.status(400).json({ success: false, message: "The uploaded file has no sheets" });
    }

    const results = [];
    let created = 0;
    let failed = 0;

    const seenIsbns = new Set();

    for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
      const row = sheet.getRow(rowNumber);

      const isBlank = row.values.every((v) => v === null || v === undefined || v === "");
      if (isBlank) continue;

      const get = (col) => {
        const cell = row.getCell(col);
        return cell.value === null || cell.value === undefined ? "" : String(cell.value).trim();
      };

      const title = get(1);
      const isbn = get(2);
      const categoryName = get(3);
      const authorName = get(4);
      const publisherName = get(5);
      const departmentName = get(6);
      const semesterName = get(7);
      const subjectName = get(8);
      const edition = get(9);
      const language = get(10);
      const shelfNumber = get(11);
      const rackNumber = get(12);
      const totalCopiesRaw = get(13);
      const description = get(14);

      const rowLabel = `Row ${rowNumber}`;

      const errors = [];
      if (!title) errors.push("Title is required");
      if (!isbn) errors.push("ISBN is required");
      if (!categoryName) errors.push("Category is required");
      if (!authorName) errors.push("Author is required");
      if (!publisherName) errors.push("Publisher is required");

      const totalCopies = totalCopiesRaw ? Number(totalCopiesRaw) : 1;
      if (totalCopiesRaw && (Number.isNaN(totalCopies) || totalCopies < 0)) {
        errors.push("Total Copies must be a non-negative number");
      }

      if (errors.length > 0) {
        results.push({ row: rowLabel, title: title || "(blank)", status: "failed", message: errors.join("; ") });
        failed++;
        continue;
      }

      if (seenIsbns.has(isbn.toLowerCase())) {
        results.push({ row: rowLabel, title, status: "failed", message: `Duplicate ISBN "${isbn}" within this file` });
        failed++;
        continue;
      }
      const existingBook = await Book.findOne({ isbn });
      if (existingBook) {
        results.push({ row: rowLabel, title, status: "failed", message: `A book with ISBN "${isbn}" already exists` });
        failed++;
        continue;
      }

      try {
        const [category, author, publisher] = await Promise.all([
          findOrCreateByName(BookCategory, categoryName),
          findOrCreateByName(Author, authorName),
          findOrCreateByName(Publisher, publisherName),
        ]);

        const [department, semester, subject] = await Promise.all([
          findByNameOnly(Department, departmentName),
          findByNameOnly(Semester, semesterName),
          findByNameOnly(Subject, subjectName),
        ]);

        await Book.create({
          title,
          isbn,
          category: category._id,
          department: department?._id,
          semester: semester?._id,
          subject: subject?._id,
          author: author._id,
          publisher: publisher._id,
          edition,
          language: language || "English",
          shelfNumber,
          rackNumber,
          totalCopies,
          description,
          addedBy: req.user?.id,
        });

        seenIsbns.add(isbn.toLowerCase());
        created++;

        const warnings = [];
        if (departmentName && !department) warnings.push(`Department "${departmentName}" not found — left blank`);
        if (semesterName && !semester) warnings.push(`Semester "${semesterName}" not found — left blank`);
        if (subjectName && !subject) warnings.push(`Subject "${subjectName}" not found — left blank`);

        results.push({
          row: rowLabel,
          title,
          status: warnings.length ? "created-with-warnings" : "created",
          message: warnings.length ? warnings.join("; ") : "Imported successfully",
        });
      } catch (err) {
        failed++;
        results.push({ row: rowLabel, title, status: "failed", message: err.message || "Failed to create book" });
      }
    }

    return res.status(200).json({
      success: true,
      message: `Import complete: ${created} created, ${failed} failed`,
      totalRows: results.length,
      created,
      failed,
      results,
    });
  } catch (err) {
    console.error("BULK IMPORT ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error during import" });
  }
};
