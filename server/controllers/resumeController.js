import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import PDFDocument from "pdfkit";
import Resume from "../models/Resume.js";
import Student from "../models/Student.js";
import { computeAtsScore } from "../utils/atsScoring.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PHOTO_DIR = path.join(__dirname, "../uploads/resume-photos");
if (!fs.existsSync(PHOTO_DIR)) fs.mkdirSync(PHOTO_DIR, { recursive: true });

// ── GET /api/placement/resume ─────────────────────────────────────
// Returns the student's own resume (creates an empty draft on first visit).
export const getMyResume = async (req, res) => {
  try {
    const studentProfile = await Student.findOne({ userId: req.user.id }).populate("userId", "name email");
    if (!studentProfile) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }

    let resume = await Resume.findOne({ student: studentProfile._id });
    if (!resume) {
      resume = await Resume.create({
        student: studentProfile._id,
        fullName: studentProfile.userId?.name || "",
        email: studentProfile.userId?.email || "",
      });
    }

    const ats = computeAtsScore(resume);
    res.json({ success: true, data: resume, ats });
  } catch (err) {
    console.error("GET MY RESUME ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching resume" });
  }
};

// ── PUT /api/placement/resume ──────────────────────────────────────
// Full-document upsert — the Resume Builder saves the whole form at once.
export const updateMyResume = async (req, res) => {
  try {
    const studentProfile = await Student.findOne({ userId: req.user.id });
    if (!studentProfile) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }

    const editableFields = [
      "fullName", "email", "phone", "objective",
      "education", "skills", "projects", "internships",
      "experience", "achievements", "certifications", "languages", "template",
    ];

    const update = {};
    editableFields.forEach((f) => {
      if (req.body[f] !== undefined) update[f] = req.body[f];
    });

    if (req.file) {
      update.photo = `/uploads/resume-photos/${req.file.filename}`;
    }

    const resume = await Resume.findOneAndUpdate(
      { student: studentProfile._id },
      update,
      { new: true, upsert: true }
    );

    const ats = computeAtsScore(resume);
    res.json({ success: true, message: "Resume saved", data: resume, ats });
  } catch (err) {
    console.error("UPDATE MY RESUME ERROR:", err);
    res.status(500).json({ success: false, message: "Server error saving resume" });
  }
};

// ── GET /api/placement/resume/download ───────────────────────────
// Renders the saved resume to a clean, single-column ATS-friendly PDF
// (no tables/columns/graphics — those are exactly what trips up real
// ATS parsers, so the generated layout deliberately avoids them).
export const downloadMyResume = async (req, res) => {
  try {
    const studentProfile = await Student.findOne({ userId: req.user.id });
    if (!studentProfile) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }
    const resume = await Resume.findOne({ student: studentProfile._id });
    if (!resume) {
      return res.status(404).json({ success: false, message: "No resume found — save one first" });
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=${(resume.fullName || "resume").replace(/\s+/g, "_")}.pdf`);

    const doc = new PDFDocument({ margin: 50 });
    doc.pipe(res);

    const heading = (text) => {
      doc.moveDown(0.6).fontSize(13).fillColor("#101828").font("Helvetica-Bold").text(text.toUpperCase());
      doc.moveTo(doc.x, doc.y + 2).lineTo(545, doc.y + 2).strokeColor("#cbd5e1").stroke();
      doc.moveDown(0.3);
    };
    const body = (text) => doc.fontSize(10.5).fillColor("#334155").font("Helvetica").text(text);

    doc.fontSize(20).fillColor("#101828").font("Helvetica-Bold").text(resume.fullName || "Your Name");
    doc.fontSize(10).fillColor("#667085").font("Helvetica").text(
      [resume.email, resume.phone].filter(Boolean).join("  |  ")
    );

    if (resume.objective) {
      heading("Objective");
      body(resume.objective);
    }

    if (resume.education?.length) {
      heading("Education");
      resume.education.forEach((e) => {
        doc.fontSize(10.5).font("Helvetica-Bold").fillColor("#101828").text(`${e.degree || ""} — ${e.institution || ""}`);
        doc.fontSize(9.5).font("Helvetica").fillColor("#667085").text([e.year, e.percentage].filter(Boolean).join("  |  "));
        doc.moveDown(0.2);
      });
    }

    if (resume.skills?.length) {
      heading("Skills");
      body(resume.skills.join(", "));
    }

    if (resume.projects?.length) {
      heading("Projects");
      resume.projects.forEach((p) => {
        doc.fontSize(10.5).font("Helvetica-Bold").fillColor("#101828").text(p.title || "");
        if (p.techStack) doc.fontSize(9.5).font("Helvetica-Oblique").fillColor("#667085").text(p.techStack);
        if (p.description) body(p.description);
        if (p.link) doc.fontSize(9).fillColor("#2563eb").text(p.link);
        doc.moveDown(0.2);
      });
    }

    if (resume.internships?.length) {
      heading("Internships");
      resume.internships.forEach((i) => {
        doc.fontSize(10.5).font("Helvetica-Bold").fillColor("#101828").text(`${i.role || ""} — ${i.company || ""}`);
        doc.fontSize(9.5).font("Helvetica").fillColor("#667085").text(i.duration || "");
        if (i.description) body(i.description);
        doc.moveDown(0.2);
      });
    }

    if (resume.experience?.length) {
      heading("Experience");
      resume.experience.forEach((e) => {
        doc.fontSize(10.5).font("Helvetica-Bold").fillColor("#101828").text(`${e.role || ""} — ${e.company || ""}`);
        doc.fontSize(9.5).font("Helvetica").fillColor("#667085").text(e.duration || "");
        if (e.description) body(e.description);
        doc.moveDown(0.2);
      });
    }

    if (resume.certifications?.length) {
      heading("Certifications");
      body(resume.certifications.join("\n"));
    }

    if (resume.achievements?.length) {
      heading("Achievements");
      body(resume.achievements.join("\n"));
    }

    if (resume.languages?.length) {
      heading("Languages");
      body(resume.languages.join(", "));
    }

    doc.end();
  } catch (err) {
    console.error("DOWNLOAD MY RESUME ERROR:", err);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: "Server error generating resume PDF" });
    }
  }
};
