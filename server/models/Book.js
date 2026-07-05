import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// BOOK
// Core catalog entry for the Library Management module.
// Category/Author/Publisher are separate collections (per spec),
// referenced here rather than duplicated as free text — this keeps
// "rename a publisher" or "merge two categories" a one-place edit
// instead of a find-and-replace across every book.
//
// Department/Subject reuse your EXISTING Department/Subject models
// from the academic structure, rather than creating parallel ones —
// a book that's "for BCA, Semester 3, Database Management" should
// point at the same Subject your timetable/marks/attendance already
// use, not a disconnected duplicate.
// ─────────────────────────────────────────────────────────────
const bookSchema = new mongoose.Schema(
  {
    // ── Core identity ────────────────────────────────────────────
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      index: true,
    },
    isbn: {
      type: String,
      required: [true, "ISBN is required"],
      trim: true,
      unique: true,
      index: true,
    },
    coverImage: {
      // served from /uploads/library-covers/<filename>
      type: String,
      default: "",
    },

    // ── Classification (referenced, not free text) ────────────────
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BookCategory",
      required: [true, "Category is required"],
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
    },
    semester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Semester",
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Author",
      required: [true, "Author is required"],
    },
    publisher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Publisher",
      required: [true, "Publisher is required"],
    },

    // ── Edition / language / physical location ─────────────────────
    edition: {
      type: String,
      trim: true,
    },
    language: {
      type: String,
      trim: true,
      default: "English",
    },
    shelfNumber: {
      type: String,
      trim: true,
    },
    rackNumber: {
      type: String,
      trim: true,
    },

    // ── Inventory ──────────────────────────────────────────────────
    totalCopies: {
      type: Number,
      required: [true, "Total copies is required"],
      min: [0, "Total copies cannot be negative"],
      default: 1,
    },
    availableCopies: {
      type: Number,
      min: [0, "Available copies cannot be negative"],
      default: function () {
        return this.totalCopies;
      },
    },

    // ── Descriptive ────────────────────────────────────────────────
    description: {
      type: String,
      trim: true,
      default: "",
    },

    status: {
      type: String,
      enum: ["Active", "Inactive", "Lost", "Damaged"],
      default: "Active",
    },

    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
    },

    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true } // createdAt covers the spec's "Created Date"
);

// ── Search index: title/ISBN are the most common lookup fields ──
bookSchema.index({ title: "text", isbn: "text" });

// ── Guard rail: availableCopies can never exceed totalCopies.
// Doesn't auto-correct silently — flags it as a validation error so
// whoever's editing notices, rather than letting bad data in quietly.
// NOTE: no `next` parameter here — Mongoose 9 doesn't reliably pass
// a usable next() to schema middleware. Calling it throws "next is
// not a function". this.invalidate() + returning normally is enough;
// Mongoose collects invalidate() calls and fails validation on its own. ──
bookSchema.pre("validate", function () {
  if (this.availableCopies > this.totalCopies) {
    this.invalidate(
      "availableCopies",
      "Available copies cannot exceed total copies"
    );
  }
});

export default mongoose.model("Book", bookSchema);
