import InterviewResource from "../models/InterviewResource.js";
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

// ── GET /api/placement/interview-resources ──────────────────────
export const getInterviewResources = async (req, res) => {
  try {
    const { category, search } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (search) filter.title = { $regex: search, $options: "i" };

    const resources = await InterviewResource.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, count: resources.length, data: resources });
  } catch (err) {
    console.error("GET INTERVIEW RESOURCES ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching interview resources" });
  }
};

// ── POST /api/placement/interview-resources ─────────────────────
export const createInterviewResource = async (req, res) => {
  try {
    const { title, description, category, resourceType, youtubeLink } = req.body;
    if (!title || !category || !resourceType) {
      return res.status(400).json({ success: false, message: "title, category and resourceType are required" });
    }
    if (resourceType === "youtube_link" && !youtubeLink) {
      return res.status(400).json({ success: false, message: "youtubeLink is required for this resource type" });
    }
    if (resourceType !== "youtube_link" && !req.file) {
      return res.status(400).json({ success: false, message: "A file is required for this resource type" });
    }

    const resource = await InterviewResource.create({
      title,
      description,
      category,
      resourceType,
      youtubeLink: resourceType === "youtube_link" ? youtubeLink : undefined,
      fileUrl: req.file ? `/uploads/placement-interview-resources/${req.file.filename}` : "",
      uploadedBy: req.user.id,
    });

    await pushPlacementNotification({
      type: "interview_resource",
      title: `New interview prep material: ${resource.title}`,
      linkTo: "/placement/interview-preparation",
      audience: "atss",
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, message: "Resource added", data: resource });
  } catch (err) {
    console.error("CREATE INTERVIEW RESOURCE ERROR:", err);
    res.status(500).json({ success: false, message: "Server error creating resource" });
  }
};

// ── DELETE /api/placement/interview-resources/:id ────────────────
export const deleteInterviewResource = async (req, res) => {
  try {
    const resource = await InterviewResource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({ success: false, message: "Resource not found" });
    }
    deleteFile(resource.fileUrl);
    await resource.deleteOne();
    res.json({ success: true, message: "Resource deleted" });
  } catch (err) {
    console.error("DELETE INTERVIEW RESOURCE ERROR:", err);
    res.status(500).json({ success: false, message: "Server error deleting resource" });
  }
};
