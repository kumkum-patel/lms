import Faculty from "../models/Faculty.js";

// ─────────────────────────────────────────────────────────────
// requireHOD
// Chain AFTER protect + authorizeRoles("faculty").
// Loads the Faculty profile for the logged-in user, confirms
// isHOD === true, and attaches:
//   req.hodFaculty        → the Faculty document (populated hodDepartments)
//   req.hodDepartmentIds  → array of department ObjectId strings
//   req.hodDepartmentNames→ array of department name strings
//     (Faculty/other legacy collections store department as a
//      plain name string rather than an ObjectId — see
//      Faculty.department, SubjectAssignment.course — so both
//      forms are made available to controllers.)
//
// Every HOD-facing controller in later stages MUST scope its
// queries using req.hodDepartmentIds / req.hodDepartmentNames —
// never trust a department id passed in params/body without
// checking it's in this list (see verifyDepartmentInScope below).
// ─────────────────────────────────────────────────────────────
export const requireHOD = async (req, res, next) => {
  try {
    const faculty = await Faculty.findOne({ userId: req.user.id })
      .populate("hodDepartments", "name departmentCode status")
      .populate("userId", "name email");

    if (!faculty || !faculty.isHOD || !faculty.hodDepartments || faculty.hodDepartments.length === 0) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You are not assigned as an HOD for any department.",
      });
    }

    req.hodFaculty = faculty;
    req.hodDepartmentIds = faculty.hodDepartments.map((d) => d._id.toString());
    req.hodDepartmentNames = faculty.hodDepartments.map((d) => d.name);
    next();
  } catch (err) {
    console.error("REQUIRE HOD MIDDLEWARE ERROR:", err);
    res.status(500).json({ success: false, message: "Server error verifying HOD access" });
  }
};

// ─────────────────────────────────────────────────────────────
// verifyDepartmentInScope(paramName)
// Chain AFTER requireHOD on any route that takes a :departmentId
// (or similarly named) param — blocks an HOD from reading another
// department's data just by changing the URL/param, per the
// module's security requirement.
//
// Usage: router.get("/students/:departmentId", protect, authorizeRoles("faculty"), requireHOD, verifyDepartmentInScope("departmentId"), getDeptStudents)
// ─────────────────────────────────────────────────────────────
export const verifyDepartmentInScope = (paramName = "departmentId") => {
  return (req, res, next) => {
    const targetId = req.params[paramName] || req.query[paramName] || req.body?.[paramName];

    if (!targetId) {
      return res.status(400).json({ success: false, message: `${paramName} is required` });
    }

    if (!req.hodDepartmentIds.includes(targetId.toString())) {
      return res.status(403).json({
        success: false,
        message: "Access denied. This department is not assigned to you.",
      });
    }

    next();
  };
};
