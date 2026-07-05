import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// BOOK CATEGORY
// Named "BookCategory" (not "Category") to avoid any future
// collision with a generic Category concept elsewhere in the app.
// Full Category Management CRUD page is a separate deliverable —
// this minimal model exists now because Book.category requires it.
// ─────────────────────────────────────────────────────────────
const bookCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      unique: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

export default mongoose.model("BookCategory", bookCategorySchema);
