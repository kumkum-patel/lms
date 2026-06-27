import jwt from "jsonwebtoken";

// ─────────────────────────────────────────────────────────────
// VERIFY TOKEN
// Accepts:  Authorization: Bearer <token>
// Sets:     req.user = { id, role }
// ─────────────────────────────────────────────────────────────
export const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

// ─────────────────────────────────────────────────────────────
// ROLE GUARD
// Usage: authorizeRoles("admin")
//        authorizeRoles("admin", "faculty")
// Always chain AFTER protect
// ─────────────────────────────────────────────────────────────
export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(" or ")}`,
      });
    }
    next();
  };
};

// ─────────────────────────────────────────────────────────────
// VERIFY STUDENT ACCESS
// For routes shaped like /:studentId or /student/:id — ensures the
// requester is actually allowed to see THIS specific student's data,
// not just any student's by guessing an ID. Always chain AFTER protect.
//
//   admin / faculty → always allowed (staff can see any student)
//   student         → only their OWN data (req.user.id's Student doc)
//   parent          → only if the requested student is one of their
//                     linked children
//
// Usage: router.get("/student/:id", protect, verifyStudentAccess("id"), getStudentAttendance)
// The paramName argument tells it which req.params key holds the
// target student's _id (different routes name it differently: "id"
// vs "studentId").
// ─────────────────────────────────────────────────────────────
export const verifyStudentAccess = (paramName = "id") => {
  return async (req, res, next) => {
    try {
      const targetStudentId = req.params[paramName];

      if (req.user.role === "admin" || req.user.role === "faculty") {
        return next();
      }

      if (req.user.role === "student") {
        // Lazy import to avoid circular import issues at module load time
        const { default: Student } = await import("../models/Student.js");
        const ownStudent = await Student.findOne({ userId: req.user.id }).select("_id");
        if (ownStudent && ownStudent._id.toString() === targetStudentId) {
          return next();
        }
        return res.status(403).json({ success: false, message: "Access denied: not your own record" });
      }

      if (req.user.role === "parent") {
        const { default: Parent } = await import("../models/Parent.js");
        const parentProfile = await Parent.findOne({ userId: req.user.id }).select("children");
        const isOwnChild = parentProfile?.children?.some(
          (childId) => childId.toString() === targetStudentId
        );
        if (isOwnChild) {
          return next();
        }
        return res.status(403).json({ success: false, message: "Access denied: not your child's record" });
      }

      return res.status(403).json({ success: false, message: "Access denied" });
    } catch (err) {
      console.error("VERIFY STUDENT ACCESS ERROR:", err);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  };
};
