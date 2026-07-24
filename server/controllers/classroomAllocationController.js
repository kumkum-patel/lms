import ClassroomAllocation from "../models/ClassroomAllocation.js";
import { getRequesterProfile } from "../utils/examDocumentScope.js";

// ─────────────────────────────────────────────────────────────
// GET /api/classroom-allocations?departmentId=&semesterId=&examType=&page=&limit=
// Admin — full list, unfiltered by visibility.
// ─────────────────────────────────────────────────────────────
export const listClassroomAllocations = async (req, res) => {
  try {
    const { departmentId, semesterId, examType, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (departmentId) filter.departmentId = departmentId;
    if (semesterId) filter.semesterId = semesterId;
    if (examType) filter.examType = examType;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));

    const [allocations, total] = await Promise.all([
      ClassroomAllocation.find(filter)
        .populate("departmentId", "name departmentCode")
        .populate("semesterId", "name")
        .populate({ path: "invigilator", select: "userId", populate: { path: "userId", select: "name" } })
        .sort({ examDate: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      ClassroomAllocation.countDocuments(filter),
    ]);

    res.json({
      success: true,
      allocations,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    console.error("LIST CLASSROOM ALLOCATIONS ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/classroom-allocations
// ─────────────────────────────────────────────────────────────
export const createClassroomAllocation = async (req, res) => {
  try {
    const {
      examType, departmentId, semesterId, section,
      classroomNumber, building, floor, seatNumbers,
      invigilator, remarks, examDate, examTime,
    } = req.body;

    if (!examType || !departmentId || !semesterId || !classroomNumber || !examDate) {
      return res.status(400).json({
        success: false,
        message: "examType, departmentId, semesterId, classroomNumber, and examDate are required",
      });
    }

    const allocation = await ClassroomAllocation.create({
      examType: examType.trim(),
      departmentId,
      semesterId,
      section: section?.trim() || undefined,
      classroomNumber: classroomNumber.trim(),
      building: building?.trim() || "",
      floor: floor?.trim() || "",
      seatNumbers: seatNumbers?.trim() || "",
      invigilator: invigilator || undefined,
      remarks: remarks?.trim() || "",
      examDate,
      examTime: examTime?.trim() || "",
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, message: "Classroom allocation created", allocation });
  } catch (err) {
    console.error("CREATE CLASSROOM ALLOCATION ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/classroom-allocations/:id
// ─────────────────────────────────────────────────────────────
export const updateClassroomAllocation = async (req, res) => {
  try {
    const allocation = await ClassroomAllocation.findById(req.params.id);
    if (!allocation) return res.status(404).json({ success: false, message: "Allocation not found" });

    const editableFields = [
      "examType", "departmentId", "semesterId", "section",
      "classroomNumber", "building", "floor", "seatNumbers",
      "invigilator", "remarks", "examDate", "examTime",
    ];
    for (const field of editableFields) {
      if (req.body[field] !== undefined && req.body[field] !== "") {
        allocation[field] = req.body[field];
      }
    }

    await allocation.save();
    res.json({ success: true, message: "Allocation updated", allocation });
  } catch (err) {
    console.error("UPDATE CLASSROOM ALLOCATION ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// DELETE /api/classroom-allocations/:id
// ─────────────────────────────────────────────────────────────
export const deleteClassroomAllocation = async (req, res) => {
  try {
    const allocation = await ClassroomAllocation.findByIdAndDelete(req.params.id);
    if (!allocation) return res.status(404).json({ success: false, message: "Allocation not found" });
    res.json({ success: true, message: "Allocation deleted" });
  } catch (err) {
    console.error("DELETE CLASSROOM ALLOCATION ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/classroom-allocations/mine
// Student → allocations matching their department + semester
//           (+ section, if the allocation specifies one).
// Faculty  → allocations where they are the assigned invigilator.
// ─────────────────────────────────────────────────────────────
export const getMyClassroomAllocations = async (req, res) => {
  try {
    const profile = await getRequesterProfile(req);
    if (!profile) {
      return res.status(403).json({ success: false, message: "No student/faculty profile found." });
    }

    let filter;
    if (profile.kind === "student") {
      if (!profile.departmentId || !profile.semesterId) {
        return res.json({ success: true, allocations: [] });
      }
      filter = {
        departmentId: profile.departmentId,
        semesterId: profile.semesterId,
        $or: [{ section: { $in: [null, ""] } }, { section: profile.section }],
      };
    } else {
      // faculty — their own invigilation duties
      filter = { invigilator: profile.facultyId };
    }

    const allocations = await ClassroomAllocation.find(filter)
      .populate("departmentId", "name")
      .populate("semesterId", "name")
      .populate({ path: "invigilator", select: "userId", populate: { path: "userId", select: "name" } })
      .sort({ examDate: 1 })
      .lean();

    res.json({ success: true, allocations });
  } catch (err) {
    console.error("GET MY CLASSROOM ALLOCATIONS ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};
