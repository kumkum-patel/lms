console.log("🚀 SERVER FILE RUNNING FROM:", process.cwd());

import dns from "dns";
dns.setDefaultResultOrder("ipv4first");

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import mailRoutes from "./routes/mailRoutes.js";

import adminRoutes from "./routes/adminRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import facultyRoutes from "./routes/facultyRoutes.js";
import settingsRoutes from "./routes/settingsRoutes.js";
import materialsRoutes from "./routes/materialsRoutes.js";
import announcementRoutes from "./routes/announcementRoutes.js";
import courseRoutes from "./routes/courseRoutes.js";
import subjectAssignRoutes from "./routes/subjectAssignRoutes.js";
import attendanceRoutes from "./routes/attendanceRoutes.js";
import assignmentRoutes from "./routes/assignmentRoutes.js";
import submissionRoutes from "./routes/submissionRoutes.js";
import examRoutes from "./routes/examRoutes.js";
import quizRoutes from "./routes/quizRoutes.js";
import reportRoutes from "./routes/reportsRoutes.js";
import feedbackRoutes from "./routes/feedbackRoutes.js";
import enquiryRoutes from "./routes/enquiryRoutes.js";
import admissionRoutes, { emailRouter } from "./routes/admissionRoutes.js";
import marksRoutes from "./routes/marksRoutes.js";
import classRoutes from "./routes/classRoutes.js";
import reportCardRoutes from "./routes/reportCardRoutes.js";
import ptmRoutes from "./routes/ptmRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import teacherMessageRoutes from "./routes/teacherMessageRoutes.js";
import libraryRoutes from "./routes/libraryRoutes.js";
import hodRoutes from "./routes/hodRoutes.js";
import placementRoutes from "./routes/placementRoutes.js";
import examDocumentRoutes from "./routes/examDocumentRoutes.js";
import classroomAllocationRoutes from "./routes/classroomAllocationRoutes.js";


// OTP ROUTE
import otpRoutes from "./routes/otpRoutes.js";

dotenv.config();

const app = express();

// =============================
// FIX __dirname FOR ES MODULES
// =============================
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// =============================
// MIDDLEWARE
// =============================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// =============================
// STATIC FILES
// =============================
app.use(
"/uploads",
express.static(path.join(__dirname, "uploads"))
);

// =============================
// API ROUTES
// =============================
app.use("/api/settings", settingsRoutes);
app.use("/api/materials", materialsRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/faculty", facultyRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/course", courseRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/mail", mailRoutes);

// OTP ROUTES
app.use("/api/otp", otpRoutes);

// LMS ROUTES
app.use("/api/assignments", assignmentRoutes);
app.use("/api/subject-assign", subjectAssignRoutes);

app.use("/api/exam", examRoutes); // examRoutes.js internally mounts examPdfRoutes too (POST /parse-pdf)
app.use("/api/exam-documents", examDocumentRoutes);
app.use("/api/classroom-allocations", classroomAllocationRoutes);
app.use("/api/quiz", quizRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/enquiries", enquiryRoutes);
app.use("/api/admission", admissionRoutes);
app.use("/api/email", emailRouter);
app.use("/api/marks", marksRoutes);
app.use("/api/classes", classRoutes);
app.use("/api/placement", placementRoutes);
app.use("/api/report-cards", reportCardRoutes);
app.use("/api/ptm", ptmRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/teacher-messages", teacherMessageRoutes);
app.use("/api/library", libraryRoutes);
app.use("/api/hod", hodRoutes);


// =============================
// ROOT CHECK
// =============================
app.get("/", (req, res) => {
res.json({
success: true,
message: "Server running 🚀",
});
});

// =============================
// GLOBAL ERROR HANDLER
// =============================
app.use((err, req, res, next) => {
console.error("Global Error:", err);

res.status(500).json({
success: false,
message:
err.message || "Internal Server Error",
});
});

// =============================
// START SERVER
// =============================
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
app.listen(PORT, () => {
console.log(
`🚀 Server running on port ${PORT}`
);
});
});
