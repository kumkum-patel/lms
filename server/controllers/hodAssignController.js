import mongoose from "mongoose";
import Faculty from "../models/Faculty.js";
import Department from "../models/Department.js";

// ─────────────────────────────────────────────────────────────
// GET /api/hod/teachers
// List all faculty for the "Assign HOD" dropdown (id, name, email,
// current isHOD/hodDepartments so the UI can show existing status).
// ─────────────────────────────────────────────────────────────
export const listTeachersForAssignment = async (req, res) => {
  try {
    const faculty = await Faculty.find()
      .populate("userId", "name email isActive")
      .populate("hodDepartments", "name departmentCode")
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, faculty });
  } catch (err) {
    console.error("LIST TEACHERS FOR ASSIGNMENT ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/hod/assignments
// List every faculty member who currently holds HOD status,
// with their departments populated.
// ─────────────────────────────────────────────────────────────
export const listHODAssignments = async (req, res) => {
  try {
    const hods = await Faculty.find({ isHOD: true })
      .populate("userId", "name email")
      .populate("hodDepartments", "name departmentCode status")
      .sort({ updatedAt: -1 })
      .lean();

    res.json({ success: true, hods });
  } catch (err) {
    console.error("LIST HOD ASSIGNMENTS ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/hod/assign
// Body: { facultyId, departmentIds: [id, id, ...] }
//
// Assigns the given faculty member as HOD for every department in
// departmentIds. Rule: one department can only have ONE active HOD —
// so for each department in the list, any OTHER faculty currently
// holding it as HOD is automatically revoked from that specific
// department (their other departments, if any, are untouched).
// ─────────────────────────────────────────────────────────────
export const assignHOD = async (req, res) => {
  try {
    const { facultyId, departmentIds } = req.body;

    if (!facultyId || !Array.isArray(departmentIds) || departmentIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "facultyId and at least one departmentId are required",
      });
    }

    const invalidIds = departmentIds.filter((id) => !mongoose.Types.ObjectId.isValid(id));
    if (invalidIds.length > 0) {
      return res.status(400).json({ success: false, message: "One or more department IDs are invalid" });
    }

    const targetFaculty = await Faculty.findById(facultyId);
    if (!targetFaculty) {
      return res.status(404).json({ success: false, message: "Faculty not found" });
    }

    const departments = await Department.find({ _id: { $in: departmentIds } });
    if (departments.length !== departmentIds.length) {
      return res.status(404).json({ success: false, message: "One or more departments not found" });
    }

    // ── Step 1: revoke any OTHER faculty currently HOD of these departments ──
    const previousHODs = await Faculty.find({
      _id: { $ne: facultyId },
      hodDepartments: { $in: departmentIds },
    });

    for (const prev of previousHODs) {
      prev.hodDepartments = prev.hodDepartments.filter(
        (deptId) => !departmentIds.includes(deptId.toString())
      );
      prev.isHOD = prev.hodDepartments.length > 0;
      await prev.save();
    }

    // ── Step 2: assign to target faculty (merge + dedupe) ──────
    const existing = targetFaculty.hodDepartments.map((id) => id.toString());
    const merged = Array.from(new Set([...existing, ...departmentIds]));

    targetFaculty.hodDepartments = merged;
    targetFaculty.isHOD = true;
    await targetFaculty.save();

    const populated = await Faculty.findById(facultyId)
      .populate("userId", "name email")
      .populate("hodDepartments", "name departmentCode");

    res.json({
      success: true,
      message: "HOD assignment updated",
      faculty: populated,
      revokedFrom: previousHODs.map((f) => f._id),
    });
  } catch (err) {
    console.error("ASSIGN HOD ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/hod/revoke
// Body: { facultyId, departmentId }
// Removes ONE department from ONE HOD's assignment. If that was
// their last department, isHOD flips back to false automatically.
// ─────────────────────────────────────────────────────────────
export const revokeDepartmentFromHOD = async (req, res) => {
  try {
    const { facultyId, departmentId } = req.body;

    if (!facultyId || !departmentId) {
      return res.status(400).json({ success: false, message: "facultyId and departmentId are required" });
    }

    const faculty = await Faculty.findById(facultyId);
    if (!faculty) {
      return res.status(404).json({ success: false, message: "Faculty not found" });
    }

    faculty.hodDepartments = faculty.hodDepartments.filter(
      (deptId) => deptId.toString() !== departmentId
    );
    faculty.isHOD = faculty.hodDepartments.length > 0;
    await faculty.save();

    res.json({ success: true, message: "Department removed from HOD", faculty });
  } catch (err) {
    console.error("REVOKE HOD DEPARTMENT ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// DELETE /api/hod/assign/:facultyId
// Fully revoke HOD status — clears all departments, isHOD = false.
// ─────────────────────────────────────────────────────────────
export const revokeAllHOD = async (req, res) => {
  try {
    const faculty = await Faculty.findByIdAndUpdate(
      req.params.facultyId,
      { $set: { isHOD: false, hodDepartments: [] } },
      { new: true }
    ).populate("userId", "name email");

    if (!faculty) {
      return res.status(404).json({ success: false, message: "Faculty not found" });
    }

    res.json({ success: true, message: "HOD status fully revoked", faculty });
  } catch (err) {
    console.error("REVOKE ALL HOD ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};
