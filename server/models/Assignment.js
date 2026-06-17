import mongoose from "mongoose";

const assignmentSchema = new mongoose.Schema(
  {
    course:         { type: String, required: true },
    subject:        { type: String, required: true },
    title:          { type: String, required: true },
    description:    { type: String, default: "" },
    assignmentType: { type: String, default: "Regular" },
    startDate:      { type: Date,   required: true },
    deadline:       { type: Date,   required: true },  // renamed from endDate
    totalMarks:     { type: Number, default: 100 },
    questionPdf:    { type: String },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  "User",
    },

    // computed on fetch — no need to store
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Virtual — is deadline passed?
assignmentSchema.virtual("isPastDeadline").get(function () {
  return new Date() > new Date(this.deadline);
});

assignmentSchema.set("toJSON",   { virtuals: true });
assignmentSchema.set("toObject", { virtuals: true });

export default mongoose.model("Assignment", assignmentSchema);