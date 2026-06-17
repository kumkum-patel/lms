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
