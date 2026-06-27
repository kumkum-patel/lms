import express from "express";
import {
  sendAttendanceShortageAlerts,
  sendAcademicWarning,
} from "../controllers/notificationController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/attendance-shortage", protect, authorizeRoles("faculty", "admin"), sendAttendanceShortageAlerts);
router.post("/academic-warning", protect, authorizeRoles("faculty", "admin"), sendAcademicWarning);

export default router;
