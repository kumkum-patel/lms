import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import BookCategory from "../models/BookCategory.js";
import Author from "../models/Author.js";
import Publisher from "../models/Publisher.js";
import Book from "../models/Book.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ─────────────────────────────────────────────────────────────
// Full CRUD for Category / Author / Publisher — the "minimal"
// list+quick-create from Book Management is now the read/create
// half of this; update/delete are added here, each guarded so you
// can't delete something a Book is still pointing at (Book.category
// /author/publisher are `required` refs — an orphaned reference
// would 500 the very next book fetch that tries to populate it).
// ─────────────────────────────────────────────────────────────

// ══════════════════════════════ CATEGORY ══════════════════════════════

export const getCategories = async (req, res) => {
  try {
    const categories = await BookCategory.find().sort({ name: 1 });
    return res.json({ success: true, categories });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

export const createCategory = async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ success: false, message: "Category name is required" });
    }
    const category = await BookCategory.create({ name: name.trim(), description });
    return res.status(201).json({ success: true, category });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: "This category already exists" });
    }
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const { name, description } = req.body;
    const category = await BookCategory.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }
    if (!name?.trim()) {
      return res.status(400).json({ success: false, message: "Category name is required" });
    }
    if (name.trim() !== category.name) {
      const dup = await BookCategory.findOne({ name: name.trim(), _id: { $ne: category._id } });
      if (dup) {
        return res.status(409).json({ success: false, message: "This category already exists" });
      }
    }
    category.name = name.trim();
    category.description = description ?? category.description;
    await category.save();
    return res.json({ success: true, message: "Category updated", category });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const category = await BookCategory.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }
    const inUse = await Book.countDocuments({ category: category._id });
    if (inUse > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete — ${inUse} book(s) still use this category`,
      });
    }
    await BookCategory.findByIdAndDelete(req.params.id);
    return res.json({ success: true, message: "Category deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ══════════════════════════════ AUTHOR ══════════════════════════════

export const getAuthors = async (req, res) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    return res.json({ success: true, authors });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

export const createAuthor = async (req, res) => {
  try {
    const { name, biography, country, email } = req.body;
    if (!name?.trim()) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ success: false, message: "Author name is required" });
    }
    const author = await Author.create({
      name: name.trim(),
      biography,
      country,
      email,
      photo: req.file ? `/uploads/library-authors/${req.file.filename}` : "",
    });
    return res.status(201).json({ success: true, author });
  } catch (err) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

export const updateAuthor = async (req, res) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(404).json({ success: false, message: "Author not found" });
    }
    const { name, biography, country, email } = req.body;
    if (!name?.trim()) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ success: false, message: "Author name is required" });
    }

    author.name = name.trim();
    if (biography !== undefined) author.biography = biography;
    if (country !== undefined) author.country = country;
    if (email !== undefined) author.email = email;

    if (req.file) {
      if (author.photo) {
        fs.unlink(path.join(__dirname, "..", author.photo), () => {});
      }
      author.photo = `/uploads/library-authors/${req.file.filename}`;
    }

    await author.save();
    return res.json({ success: true, message: "Author updated", author });
  } catch (err) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

export const deleteAuthor = async (req, res) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ success: false, message: "Author not found" });
    }
    const inUse = await Book.countDocuments({ author: author._id });
    if (inUse > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete — ${inUse} book(s) still use this author`,
      });
    }
    if (author.photo) {
      fs.unlink(path.join(__dirname, "..", author.photo), () => {});
    }
    await Author.findByIdAndDelete(req.params.id);
    return res.json({ success: true, message: "Author deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ══════════════════════════════ PUBLISHER ══════════════════════════════

export const getPublishers = async (req, res) => {
  try {
    const publishers = await Publisher.find().sort({ name: 1 });
    return res.json({ success: true, publishers });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

export const createPublisher = async (req, res) => {
  try {
    const { name, address, contact, email, website } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ success: false, message: "Publisher name is required" });
    }
    const publisher = await Publisher.create({ name: name.trim(), address, contact, email, website });
    return res.status(201).json({ success: true, publisher });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

export const updatePublisher = async (req, res) => {
  try {
    const publisher = await Publisher.findById(req.params.id);
    if (!publisher) {
      return res.status(404).json({ success: false, message: "Publisher not found" });
    }
    const { name, address, contact, email, website } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ success: false, message: "Publisher name is required" });
    }
    publisher.name = name.trim();
    if (address !== undefined) publisher.address = address;
    if (contact !== undefined) publisher.contact = contact;
    if (email !== undefined) publisher.email = email;
    if (website !== undefined) publisher.website = website;
    await publisher.save();
    return res.json({ success: true, message: "Publisher updated", publisher });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

export const deletePublisher = async (req, res) => {
  try {
    const publisher = await Publisher.findById(req.params.id);
    if (!publisher) {
      return res.status(404).json({ success: false, message: "Publisher not found" });
    }
    const inUse = await Book.countDocuments({ publisher: publisher._id });
    if (inUse > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete — ${inUse} book(s) still use this publisher`,
      });
    }
    await Publisher.findByIdAndDelete(req.params.id);
    return res.json({ success: true, message: "Publisher deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};
