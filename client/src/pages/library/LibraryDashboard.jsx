import React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { FaTachometerAlt, FaBook, FaExchangeAlt, FaUndo, FaFolder, FaUserEdit, FaBuilding, FaBookmark, FaCog, FaHeart, FaArrowLeft } from "react-icons/fa";
import "../admin/style/admin.css";

// ─────────────────────────────────────────────────────────────
// Library module shell. Per the spec, this section eventually has
// 20+ sub-pages (Categories, Authors, Reservations, QR Scanner,
// Digital Library, Analytics, Bulk Import, Fines, etc.)
// Books + the core Issue/Return lending flow are built and wired
// so far — the rest are added to this sidebar as their own pages
// are built, rather than linking to pages that don't exist yet.
// ─────────────────────────────────────────────────────────────
function LibraryDashboard() {
  const user = JSON.parse(localStorage.getItem("user"));
  const location = useLocation();
  const isStaff = user?.role === "librarian";
  const canViewSettings = user?.role === "admin" || user?.role === "librarian";

  // Librarians live in this module — it IS their home, so no "back"
  // link for them. Everyone else (admin/faculty/student) landed here
  // from their own dashboard and needs a way out other than Logout.
  const homePath = user?.role && user.role !== "librarian" ? `/${user.role}` : null;

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  const isActive = (path) =>
    location.pathname === path || location.pathname.startsWith(path + "/");

  return (
    <div className="admin-container">
      {/* SIDEBAR */}
      <div className="sidebar">
        <h4 className="logo">📚 Library</h4>

        <ul>
          {homePath && (
            <li>
              <Link to={homePath}>
                <FaArrowLeft /> Back to Dashboard
              </Link>
            </li>
          )}

          <li className={isActive("/library/dashboard") ? "active" : ""}>
            <Link to="/library/dashboard">
              <FaTachometerAlt /> Library Dashboard
            </Link>
          </li>

          <li className={isActive("/library/books") ? "active" : ""}>
            <Link to="/library/books">
              <FaBook /> Books
            </Link>
          </li>

          <li className={isActive("/library/favorites") ? "active" : ""}>
            <Link to="/library/favorites">
              <FaHeart /> My Favorites
            </Link>
          </li>

          {canViewSettings && (
            <li className={isActive("/library/settings") ? "active" : ""}>
              <Link to="/library/settings">
                <FaCog /> Settings
              </Link>
            </li>
          )}

          {isStaff && (
            <>
              <li className={isActive("/library/categories") ? "active" : ""}>
                <Link to="/library/categories">
                  <FaFolder /> Categories
                </Link>
              </li>
              <li className={isActive("/library/authors") ? "active" : ""}>
                <Link to="/library/authors">
                  <FaUserEdit /> Authors
                </Link>
              </li>
              <li className={isActive("/library/publishers") ? "active" : ""}>
                <Link to="/library/publishers">
                  <FaBuilding /> Publishers
                </Link>
              </li>
              <li className={isActive("/library/issue") ? "active" : ""}>
                <Link to="/library/issue">
                  <FaExchangeAlt /> Issue Book
                </Link>
              </li>
              <li className={isActive("/library/return") ? "active" : ""}>
                <Link to="/library/return">
                  <FaUndo /> Return Book
                </Link>
              </li>
            </>
          )}

          {!isStaff && (
            <>
              <li className={isActive("/library/my-books") ? "active" : ""}>
                <Link to="/library/my-books">
                  <FaBook /> My Issued Books
                </Link>
              </li>
              <li className={isActive("/library/reservations") ? "active" : ""}>
                <Link to="/library/reservations">
                  <FaBookmark /> My Reservations
                </Link>
              </li>
            </>
          )}
        </ul>
      </div>

      {/* MAIN */}
      <div className="main">
        {/* TOPBAR */}
        <div className="topbar">
          <h5>Welcome, {user?.name || "Librarian"}</h5>
          <button onClick={handleLogout} className="logout-btn">
            Logout ⏻
          </button>
        </div>

        {/* PAGE CONTENT */}
        <div className="content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export default LibraryDashboard;
