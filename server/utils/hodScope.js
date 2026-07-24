import mongoose from "mongoose";
import Student from "../models/Student.js";
import Class from "../models/Class.js";
import Department from "../models/Department.js";

// ─────────────────────────────────────────────────────────────
// resolveScopedDepartmentIds(req)
// If a departmentId query/body param is passed, verifies it's one
// of the HOD's own departments (throws a 403-flagged error if not
// — this is the "no URL tampering" security requirement). Otherwise
// returns all of the HOD's assigned departments.
// ─────────────────────────────────────────────────────────────
export const resolveScopedDepartmentIds = (req) => {
  const departmentId = req.query.departmentId || req.body?.departmentId;

  if (!departmentId) {
    return req.hodDepartmentIds.map((id) => new mongoose.Types.ObjectId(id));
  }

  if (!req.hodDepartmentIds.includes(departmentId.toString())) {
    const err = new Error("This department is not assigned to you.");
    err.statusCode = 403;
    throw err;
  }

  return [new mongoose.Types.ObjectId(departmentId)];
};

// ─────────────────────────────────────────────────────────────
// getScopedStudents(deptObjectIds)
// Returns the full set of students in scope, each annotated with
// denormalized departmentName/semesterName/className/userName so
// callers (attendance/results aggregation) don't need to repeat
// the Student -> Class -> Department/Semester lookup chain.
// ─────────────────────────────────────────────────────────────
export const getScopedStudents = async (deptObjectIds) => {
  const classes = await Class.find({ department: { $in: deptObjectIds } })
    .populate("semester", "name")
    .populate("department", "name")
    .lean();
  const classIds = classes.map((c) => c._id);
  const classMap = Object.fromEntries(classes.map((c) => [c._id.toString(), c]));

  const departments = await Department.find({ _id: { $in: deptObjectIds } }).select("name").lean();
  const deptNameMap = Object.fromEntries(departments.map((d) => [d._id.toString(), d.name]));

  const students = await Student.find({
    $or: [
      { departmentRef: { $in: deptObjectIds } },
      { classRef: { $in: classIds } },
    ],
  })
    .populate("userId", "name email")
    .lean();

  return students.map((s) => {
    const cls = s.classRef ? classMap[s.classRef.toString()] : null;
    return {
      ...s,
      _departmentName:
        (s.departmentRef && deptNameMap[s.departmentRef.toString()]) ||
        cls?.department?.name ||
        s.course ||
        "Unknown",
      _semesterName: cls?.semester?.name || s.semester || "Unknown",
      _className: cls ? `${cls.name}${cls.section ? ` - ${cls.section}` : ""}` : "Unknown",
      _userName: s.userId?.name || "Unknown",
    };
  });
};
