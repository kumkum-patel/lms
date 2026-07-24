import mongoose from "mongoose";

// ─────────────────────────────────────────────────────────────
// RESUME
// One resume per student (upserted, not accreted) — "Generate Resume"
// always operates on the student's single current draft. ATS score
// and suggestions are computed on read (see resumeController), not
// stored, so they always reflect the latest edits.
// ─────────────────────────────────────────────────────────────
const resumeSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      unique: true,
      index: true,
    },
    photo: {
      type: String,
      default: "",
    },
    fullName: { type: String, trim: true },
    email: { type: String, trim: true },
    phone: { type: String, trim: true },
    objective: { type: String, trim: true },

    education: [
      {
        degree: { type: String, trim: true },
        institution: { type: String, trim: true },
        year: { type: String, trim: true },
        percentage: { type: String, trim: true },
        _id: false,
      },
    ],
    skills: [{ type: String, trim: true }],
    projects: [
      {
        title: { type: String, trim: true },
        description: { type: String, trim: true },
        techStack: { type: String, trim: true },
        link: { type: String, trim: true },
        _id: false,
      },
    ],
    internships: [
      {
        role: { type: String, trim: true },
        company: { type: String, trim: true },
        duration: { type: String, trim: true },
        description: { type: String, trim: true },
        _id: false,
      },
    ],
    experience: [
      {
        role: { type: String, trim: true },
        company: { type: String, trim: true },
        duration: { type: String, trim: true },
        description: { type: String, trim: true },
        _id: false,
      },
    ],
    achievements: [{ type: String, trim: true }],
    certifications: [{ type: String, trim: true }],
    languages: [{ type: String, trim: true }],

    template: {
      type: String,
      enum: ["classic", "modern", "compact"],
      default: "classic",
    },
  },
  { timestamps: true }
);

const Resume = mongoose.model("Resume", resumeSchema);
export default Resume;
