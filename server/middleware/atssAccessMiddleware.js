import Student from "../models/Student.js";

// ─────────────────────────────────────────────────────────────
// ATSS ACCESS GUARD
// Per spec: "Only ATSS students should access premium resources."
// TPO/admin/super_admin always pass (they manage the content).
// Any non-student, non-staff role (faculty, parent, librarian, etc.)
// is denied — premium placement content is student-only, ATSS-only.
// Always chain AFTER protect.
// ─────────────────────────────────────────────────────────────
export const requireAtssAccess = async (req, res, next) => {
  try {
    if (["tpo", "admin", "super_admin"].includes(req.user.role)) {
      return next();
    }

    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "This resource is only available to students",
      });
    }

    const studentProfile = await Student.findOne({ userId: req.user.id }).select("isAtss");
    if (!studentProfile?.isAtss) {
      return res.status(403).json({
        success: false,
        message: "This is a premium ATSS resource. Contact your TPO for access.",
      });
    }

    next();
  } catch (err) {
    console.error("ATSS ACCESS GUARD ERROR:", err);
    res.status(500).json({ success: false, message: "Server error verifying ATSS access" });
  }
};
