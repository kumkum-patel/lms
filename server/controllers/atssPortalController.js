import Student from "../models/Student.js";

// ─────────────────────────────────────────────────────────────
// ATSS STUDENT PORTAL (management side)
// TPO/admin toggles which students are in the ATSS program. Students
// never self-enroll — see requireAtssAccess for the enforcement side.
// ─────────────────────────────────────────────────────────────

// ── GET /api/placement/atss/students ─────────────────────────────
export const getAtssRoster = async (req, res) => {
  try {
    const { search, department, atssOnly, page = 1, limit = 30 } = req.query;
    const filter = {};
    if (department) filter.departmentRef = department;
    if (atssOnly === "true") filter.isAtss = true;

    const skip = (Number(page) - 1) * Number(limit);

    let query = Student.find(filter)
      .populate("userId", "name email")
      .populate("departmentRef", "name")
      .skip(skip)
      .limit(Number(limit));

    let students = await query;

    if (search) {
      const term = search.toLowerCase();
      students = students.filter(
        (s) =>
          s.userId?.name?.toLowerCase().includes(term) ||
          s.userId?.email?.toLowerCase().includes(term) ||
          s.prn?.toLowerCase?.().includes(term)
      );
    }

    const total = await Student.countDocuments(filter);

    res.json({
      success: true,
      count: students.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      data: students,
    });
  } catch (err) {
    console.error("GET ATSS ROSTER ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching ATSS roster" });
  }
};

// ── PATCH /api/placement/atss/students/:id/toggle ────────────────
export const toggleAtssStatus = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }
    student.isAtss = !student.isAtss;
    await student.save();
    res.json({
      success: true,
      message: `ATSS access ${student.isAtss ? "granted" : "revoked"}`,
      data: student,
    });
  } catch (err) {
    console.error("TOGGLE ATSS STATUS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error updating ATSS status" });
  }
};

// ── POST /api/placement/atss/students/bulk ───────────────────────
// Body: { studentIds: [...], isAtss: true|false }
export const bulkSetAtssStatus = async (req, res) => {
  try {
    const { studentIds, isAtss } = req.body;
    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({ success: false, message: "studentIds must be a non-empty array" });
    }

    await Student.updateMany({ _id: { $in: studentIds } }, { isAtss: !!isAtss });

    res.json({
      success: true,
      message: `ATSS access ${isAtss ? "granted" : "revoked"} for ${studentIds.length} student(s)`,
    });
  } catch (err) {
    console.error("BULK SET ATSS STATUS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error updating ATSS status" });
  }
};

// ── GET /api/placement/atss/my-status ────────────────────────────
// Student checks their own ATSS status (used to conditionally show
// premium nav items on the frontend).
export const getMyAtssStatus = async (req, res) => {
  try {
    const studentProfile = await Student.findOne({ userId: req.user.id }).select("isAtss");
    res.json({ success: true, isAtss: !!studentProfile?.isAtss });
  } catch (err) {
    console.error("GET MY ATSS STATUS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching ATSS status" });
  }
};
