import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// ISSUE
// One document per lending transaction (a book handed to a
// student/faculty member and, eventually, handed back).
//
// `user` points at the User document directly rather than at
// Student/Faculty specifically — issuing works the same way for
// both roles, and the role check happens in the controller. This
// keeps the model role-agnostic instead of needing a discriminator.
//
// Overdue-ness and "current fine if returned today" are NOT stored
// here — they're derived at read time (see issueController.js).
// Storing them would mean a cron job to keep them fresh; deriving
// them means they're always correct, at the cost of a tiny bit of
// per-request computation.
// ─────────────────────────────────────────────────────────────
const issueSchema = new mongoose.Schema(
  {
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: [true, "Book is required"],
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required"],
      index: true,
    },
    issuedBy: {
      // admin/librarian who processed the issue
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    returnedBy: {
      // admin/librarian who processed the return
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    issueDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    dueDate: {
      type: Date,
      required: [true, "Due date is required"],
    },
    returnDate: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: ["Issued", "Returned", "Lost"],
      default: "Issued",
      index: true,
    },

    // Fine is 0 until the book is actually returned late — it's
    // calculated once, at return time, and frozen (not recomputed
    // on every read) so a paid fine doesn't silently change later.
    fine: {
      type: Number,
      default: 0,
      min: 0,
    },
    finePaid: {
      type: Boolean,
      default: false,
    },

    remarks: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

// A member can't have two simultaneously-active issues of the exact
// same physical title — return the first before borrowing it again.
issueSchema.index(
  { book: 1, user: 1, status: 1 },
  { partialFilterExpression: { status: "Issued" } }
);

export default mongoose.model("Issue", issueSchema);
