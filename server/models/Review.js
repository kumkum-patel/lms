import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// REVIEW
// One review per user per book — submitting again edits the
// existing review rather than creating a duplicate (enforced via
// the unique index below + findOneAndUpdate upsert in the
// controller). Book.averageRating / totalReviews are kept in sync
// by the controller on every create/update/delete, so book list
// reads never need to aggregate reviews on the fly.
// ─────────────────────────────────────────────────────────────
const reviewSchema = new mongoose.Schema(
  {
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    rating: {
      type: Number,
      required: [true, "Rating is required"],
      min: [1, "Rating must be between 1 and 5"],
      max: [5, "Rating must be between 1 and 5"],
    },
    reviewText: {
      type: String,
      trim: true,
      default: "",
      maxlength: [1000, "Review cannot exceed 1000 characters"],
    },
  },
  { timestamps: true }
);

reviewSchema.index({ book: 1, user: 1 }, { unique: true });

export default mongoose.model("Review", reviewSchema);