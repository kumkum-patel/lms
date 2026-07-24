import ExternalJobDrive from "../models/ExternalJobDrive.js";
import { pushPlacementNotification } from "./placementNotificationController.js";

// ── GET /api/placement/external-drives ───────────────────────────
export const getExternalDrives = async (req, res) => {
  try {
    const { search, activeOnly } = req.query;
    const filter = {};
    if (activeOnly === "true") filter.isActive = true;
    if (search) filter.companyName = { $regex: search, $options: "i" };

    const drives = await ExternalJobDrive.find(filter).sort({ lastDate: 1 });
    res.json({ success: true, count: drives.length, data: drives });
  } catch (err) {
    console.error("GET EXTERNAL DRIVES ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching external drives" });
  }
};

// ── POST /api/placement/external-drives ──────────────────────────
export const createExternalDrive = async (req, res) => {
  try {
    const { companyName, jobRole, eligibility, package: pkg, lastDate, registrationLink, location } = req.body;
    if (!companyName || !lastDate || !registrationLink) {
      return res.status(400).json({
        success: false,
        message: "companyName, lastDate and registrationLink are required",
      });
    }

    const drive = await ExternalJobDrive.create({
      companyName,
      jobRole,
      eligibility,
      package: pkg,
      lastDate,
      registrationLink,
      location,
      postedBy: req.user.id,
    });

    await pushPlacementNotification({
      type: "external_drive",
      title: `External drive: ${drive.companyName}`,
      message: `Apply before ${new Date(drive.lastDate).toLocaleDateString()}`,
      linkTo: "/placement/external-drives",
      audience: "all",
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, message: "External drive added", data: drive });
  } catch (err) {
    console.error("CREATE EXTERNAL DRIVE ERROR:", err);
    res.status(500).json({ success: false, message: "Server error creating external drive" });
  }
};

// ── PUT /api/placement/external-drives/:id ───────────────────────
export const updateExternalDrive = async (req, res) => {
  try {
    const drive = await ExternalJobDrive.findById(req.params.id);
    if (!drive) {
      return res.status(404).json({ success: false, message: "External drive not found" });
    }

    const fields = ["companyName", "jobRole", "eligibility", "lastDate", "registrationLink", "location"];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) drive[f] = req.body[f];
    });
    if (req.body.package !== undefined) drive.package = req.body.package;
    if (req.body.isActive !== undefined) drive.isActive = req.body.isActive === "true" || req.body.isActive === true;

    await drive.save();
    res.json({ success: true, message: "External drive updated", data: drive });
  } catch (err) {
    console.error("UPDATE EXTERNAL DRIVE ERROR:", err);
    res.status(500).json({ success: false, message: "Server error updating external drive" });
  }
};

// ── DELETE /api/placement/external-drives/:id ────────────────────
export const deleteExternalDrive = async (req, res) => {
  try {
    const drive = await ExternalJobDrive.findByIdAndDelete(req.params.id);
    if (!drive) {
      return res.status(404).json({ success: false, message: "External drive not found" });
    }
    res.json({ success: true, message: "External drive deleted" });
  } catch (err) {
    console.error("DELETE EXTERNAL DRIVE ERROR:", err);
    res.status(500).json({ success: false, message: "Server error deleting external drive" });
  }
};
