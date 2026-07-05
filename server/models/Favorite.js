import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// FAVORITE
// Simple bookmark — a user can favorite a book once. Toggling
// favorite/unfavorite is add/delete on this collection rather than
// a status field, since there's no in-between state to track.
// ─────────────────────────────────────────────────────────────
const favoriteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: true,
    },
  },
  { timestamps: true }
);

favoriteSchema.index({ user: 1, book: 1 }, { unique: true });

export default mongoose.model("Favorite", favoriteSchema);