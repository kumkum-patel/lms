import CareerRoadmap from "../models/CareerRoadmap.js";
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

// ── GET /api/placement/roadmaps ──────────────────────────────────
export const getRoadmaps = async (req, res) => {
  try {
    const { search } = req.query;
    const filter = {};
    if (search) filter.$or = [{ title: { $regex: search, $options: "i" } }, { track: { $regex: search, $options: "i" } }];

    const roadmaps = await CareerRoadmap.find(filter).sort({ track: 1 });
    res.json({ success: true, count: roadmaps.length, data: roadmaps });
  } catch (err) {
    console.error("GET ROADMAPS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching roadmaps" });
  }
};

// ── POST /api/placement/roadmaps ─────────────────────────────────
export const createRoadmap = async (req, res) => {
  try {
    const { title, description, track } = req.body;
    if (!title || !track) {
      return res.status(400).json({ success: false, message: "title and track are required" });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: "A PDF file is required" });
    }

    const roadmap = await CareerRoadmap.create({
      title,
      description,
      track,
      pdfUrl: `/uploads/placement-roadmaps/${req.file.filename}`,
      uploadedBy: req.user.id,
    });

    await pushPlacementNotification({
      type: "roadmap_uploaded",
      title: `New career roadmap: ${roadmap.title}`,
      linkTo: "/placement/career-roadmaps",
      audience: "atss",
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, message: "Roadmap added", data: roadmap });
  } catch (err) {
    console.error("CREATE ROADMAP ERROR:", err);
    res.status(500).json({ success: false, message: "Server error creating roadmap" });
  }
};

// ── DELETE /api/placement/roadmaps/:id ────────────────────────────
export const deleteRoadmap = async (req, res) => {
  try {
    const roadmap = await CareerRoadmap.findById(req.params.id);
    if (!roadmap) {
      return res.status(404).json({ success: false, message: "Roadmap not found" });
    }
    deleteFile(roadmap.pdfUrl);
    await roadmap.deleteOne();
    res.json({ success: true, message: "Roadmap deleted" });
  } catch (err) {
    console.error("DELETE ROADMAP ERROR:", err);
    res.status(500).json({ success: false, message: "Server error deleting roadmap" });
  }
};

// ── POST /api/placement/roadmaps/:id/track ───────────────────────
// Optional progress tracker — student marks a roadmap "in progress".
export const trackRoadmap = async (req, res) => {
  try {
    const roadmap = await CareerRoadmap.findById(req.params.id);
    if (!roadmap) {
      return res.status(404).json({ success: false, message: "Roadmap not found" });
    }
    const studentProfile = await Student.findOne({ userId: req.user.id });
    if (!studentProfile) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }

    const alreadyTracked = roadmap.trackedBy.some((id) => id.toString() === studentProfile._id.toString());
    if (alreadyTracked) {
      roadmap.trackedBy = roadmap.trackedBy.filter((id) => id.toString() !== studentProfile._id.toString());
    } else {
      roadmap.trackedBy.push(studentProfile._id);
    }
    await roadmap.save();

    res.json({ success: true, tracking: !alreadyTracked });
  } catch (err) {
    console.error("TRACK ROADMAP ERROR:", err);
    res.status(500).json({ success: false, message: "Server error updating tracking status" });
  }
};
