import Department from "../models/Department.js";
import Faculty from "../models/Faculty.js";

// ─────────────────────────────────────────────────────────────
// GET /api/hod/departments
// List all departments, each with its current HOD(s) attached.
// ─────────────────────────────────────────────────────────────
export const listDepartments = async (req, res) => {
  try {
    const departments = await Department.find().sort({ name: 1 }).lean();

    // Attach current HOD(s) for each department in one query
    const hods = await Faculty.find({ isHOD: true, hodDepartments: { $ne: [] } })
      .populate("userId", "name email")
      .lean();

    const withHOD = departments.map((dept) => {
      const assignedHods = hods
        .filter((f) => f.hodDepartments?.some((d) => d.toString() === dept._id.toString()))
        .map((f) => ({
          facultyId: f._id,
          name: f.userId?.name || "Unknown",
          email: f.userId?.email || "",
        }));
      return { ...dept, hods: assignedHods };
    });

    res.json({ success: true, departments: withHOD });
  } catch (err) {
    console.error("LIST DEPARTMENTS ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/hod/departments
// Create a new department (name required; code/description optional)
// ─────────────────────────────────────────────────────────────
export const createDepartment = async (req, res) => {
  try {
    const { name, departmentCode, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: "Department name is required" });
    }

    const existing = await Department.findOne({ name: name.trim() });
    if (existing) {
      return res.status(409).json({ success: false, message: "A department with this name already exists" });
    }

    if (departmentCode && departmentCode.trim()) {
      const codeTaken = await Department.findOne({ departmentCode: departmentCode.trim().toUpperCase() });
      if (codeTaken) {
        return res.status(409).json({ success: false, message: "This department code is already in use" });
      }
    }

    const department = await Department.create({
      name: name.trim(),
      departmentCode: departmentCode?.trim() || undefined,
      description: description?.trim() || "",
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, message: "Department created", department });
  } catch (err) {
    console.error("CREATE DEPARTMENT ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/hod/departments/:id
// Edit name / code / description
// ─────────────────────────────────────────────────────────────
export const updateDepartment = async (req, res) => {
  try {
    const { name, departmentCode, description } = req.body;
    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({ success: false, message: "Department not found" });
    }

    if (name && name.trim()) department.name = name.trim();
    if (departmentCode !== undefined) department.departmentCode = departmentCode?.trim() || undefined;
    if (description !== undefined) department.description = description.trim();

    await department.save();
    res.json({ success: true, message: "Department updated", department });
  } catch (err) {
    console.error("UPDATE DEPARTMENT ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/hod/departments/:id/status
// Toggle active / inactive. We deliberately do NOT hard-delete
// departments here — Class/Year/Semester/Subject data already
// cascades off Department via the existing course-management
// flow (DELETE /api/course/departments/:id). Marking a department
// inactive hides it from HOD assignment without touching that
// existing cascade-delete logic.
// ─────────────────────────────────────────────────────────────
export const setDepartmentStatus = async (req, res) => {
  try {
    const { status } = req.body; // "active" | "inactive"
    if (!["active", "inactive"].includes(status)) {
      return res.status(400).json({ success: false, message: "Status must be 'active' or 'inactive'" });
    }

    const department = await Department.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true }
    );

    if (!department) {
      return res.status(404).json({ success: false, message: "Department not found" });
    }

    res.json({ success: true, message: `Department marked ${status}`, department });
  } catch (err) {
    console.error("SET DEPARTMENT STATUS ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};
