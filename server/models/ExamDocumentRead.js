import mongoose from "mongoose";

const examDocumentReadSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: "ExamDocument", required: true },
    readAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// One read-record per (user, document) pair
examDocumentReadSchema.index({ userId: 1, documentId: 1 }, { unique: true });

export default mongoose.model("ExamDocumentRead", examDocumentReadSchema);
