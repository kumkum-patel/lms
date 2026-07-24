import TrainingSession from "../models/TrainingSession.js";
import Student from "../models/Student.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { pushPlacementNotification } from "./placementNotificationController.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const deleteFile = (relativePath) => {
  if (!relativePath) return;
  fs.unlink(path.join(__dirname, "..", relativePath), () => {});
};

// ── GET /api/placement/training-sessions ─────────────────────────
// Students only see sessions targeted at them (all, or atss if they
// have access); staff see everything. Online link/venue are hidden
// from students on requiresRegistration sessions until they register.
export const getTrainingSessions = async (req, res) => {
  try {
    const isStaff = ["tpo", "admin", "super_admin"].includes(req.user.role);
    let studentProfile = null;
    if (req.user.role === "student") {
      studentProfile = await Student.findOne({ userId: req.user.id }).select("isAtss");
    }

    const filter = {};
    if (!isStaff) {
      filter.visibleTo = studentProfile?.isAtss ? { $in: ["all", "atss"] } : "all";
    }

    const sessions = await TrainingSession.find(filter).sort({ date: 1 });

    const shaped = sessions.map((s) => {
      const obj = s.toObject();
      const isRegistered = studentProfile
        ? s.registeredStudents.some((id) => id.toString() === studentProfile._id?.toString())
        : false;

      if (!isStaff && s.requiresRegistration && !isRegistered) {
        obj.onlineLink = null;
        obj.venue = null;
      }
      obj.isRegistered = isRegistered;
      obj.registeredCount = s.registeredStudents.length;
      delete obj.registeredStudents;
      return obj;
    });

    res.json({ success: true, count: shaped.length, data: shaped });
  } catch (err) {
    console.error("GET TRAINING SESSIONS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching training sessions" });
  }
};

// ── POST /api/placement/training-sessions ────────────────────────
export const createTrainingSession = async (req, res) => {
  try {
    const { title, trainer, description, date, time, venue, onlineLink, visibleTo, requiresRegistration } = req.body;
    if (!title || !date) {
      return res.status(400).json({ success: false, message: "title and date are required" });
    }

    const session = await TrainingSession.create({
      title,
      trainer,
      description,
      date,
      time,
      venue,
      onlineLink,
      visibleTo: visibleTo || "all",
      requiresRegistration: requiresRegistration === "true" || requiresRegistration === true,
      attachment: req.file ? `/uploads/placement-training-sessions/${req.file.filename}` : "",
      createdBy: req.user.id,
    });

    await pushPlacementNotification({
      type: "training_session",
      title: `New training session: ${session.title}`,
      message: `On ${new Date(session.date).toLocaleDateString()}${session.time ? ` at ${session.time}` : ""}`,
      linkTo: "/placement/training-sessions",
      audience: session.visibleTo === "atss" ? "atss" : "all",
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, message: "Training session created", data: session });
  } catch (err) {
    console.error("CREATE TRAINING SESSION ERROR:", err);
    res.status(500).json({ success: false, message: "Server error creating training session" });
  }
};

// ── PUT /api/placement/training-sessions/:id ─────────────────────
export const updateTrainingSession = async (req, res) => {
  try {
    const session = await TrainingSession.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ success: false, message: "Training session not found" });
    }

    const fields = ["title", "trainer", "description", "date", "time", "venue", "onlineLink", "visibleTo"];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) session[f] = req.body[f];
    });
    if (req.body.requiresRegistration !== undefined) {
      session.requiresRegistration = req.body.requiresRegistration === "true" || req.body.requiresRegistration === true;
    }
    if (req.file) {
      deleteFile(session.attachment);
      session.attachment = `/uploads/placement-training-sessions/${req.file.filename}`;
    }

    await session.save();
    res.json({ success: true, message: "Training session updated", data: session });
  } catch (err) {
    console.error("UPDATE TRAINING SESSION ERROR:", err);
    res.status(500).json({ success: false, message: "Server error updating training session" });
  }
};

// ── DELETE /api/placement/training-sessions/:id ──────────────────
export const deleteTrainingSession = async (req, res) => {
  try {
    const session = await TrainingSession.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ success: false, message: "Training session not found" });
    }
    deleteFile(session.attachment);
    await session.deleteOne();
    res.json({ success: true, message: "Training session deleted" });
  } catch (err) {
    console.error("DELETE TRAINING SESSION ERROR:", err);
    res.status(500).json({ success: false, message: "Server error deleting training session" });
  }
};

// ── POST /api/placement/training-sessions/:id/register ───────────
export const registerForTrainingSession = async (req, res) => {
  try {
    const session = await TrainingSession.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ success: false, message: "Training session not found" });
    }
    const studentProfile = await Student.findOne({ userId: req.user.id });
    if (!studentProfile) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }

    const already = session.registeredStudents.some((id) => id.toString() === studentProfile._id.toString());
    if (already) {
      return res.status(409).json({ success: false, message: "Already registered for this session" });
    }

    session.registeredStudents.push(studentProfile._id);
    await session.save();

    res.status(201).json({ success: true, message: "Registered for training session" });
  } catch (err) {
    console.error("REGISTER TRAINING SESSION ERROR:", err);
    res.status(500).json({ success: false, message: "Server error registering for session" });
  }
};
