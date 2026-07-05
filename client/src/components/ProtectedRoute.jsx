import { Navigate } from "react-router-dom";

function ProtectedRoute({ children, role }) {
  const user = JSON.parse(localStorage.getItem("user"));

  // ❌ Not logged in
  if (!user) {
    return <Navigate to="/login" />;
  }

  // ❌ Wrong role trying to access
  // `role` can be a single string (existing behavior, unchanged) or
  // an array of allowed roles (e.g. ["admin", "librarian", "faculty", "student"]).
  if (role) {
    const allowedRoles = Array.isArray(role) ? role : [role];
    if (!allowedRoles.includes(user.role)) {
      return <Navigate to="/login" />;
    }
  }

  // ✅ Allowed
  return children;
}

export default ProtectedRoute;