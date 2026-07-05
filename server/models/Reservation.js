import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// RESERVATION
// A student/faculty can reserve a book only while it has zero
// available copies. When a copy becomes available again (via
// returnBook), everyone with an Active reservation for that book
// gets emailed — first to reach the librarian gets it, no queue
// priority. issueBook marks the matching reservation Fulfilled
// once the librarian actually hands the book over.
// ─────────────────────────────────────────────────────────────
const reservationSchema = new mongoose.Schema(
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
    status: {
      type: String,
      enum: ["Active", "Notified", "Fulfilled", "Cancelled"],
      default: "Active",
    },
    notifiedAt: {
      type: Date,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

// A user can only have one live (Active/Notified) reservation on
// the same book at a time — prevents accidental double-reserving.
reservationSchema.index(
  { book: 1, user: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ["Active", "Notified"] } },
  }
);

export default mongoose.model("Reservation", reservationSchema);