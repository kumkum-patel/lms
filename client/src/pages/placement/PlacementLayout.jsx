import React, { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  FaTachometerAlt,
  FaBriefcase,
  FaUserGraduate,
  FaHandshake,
  FaChartLine,
  FaIdBadge,
  FaChalkboardTeacher,
  FaRoute,
  FaGlobe,
  FaBullhorn,
  FaFileAlt,
  FaCalendarAlt,
  FaQuestionCircle,
  FaMoon,
  FaSun,
} from "react-icons/fa";
import "./style/placement.css";

// ─────────────────────────────────────────────────────────────
// PLACEMENT LAYOUT
// Sidebar + <Outlet /> shell for the Placement / TPO module, built
// to match the existing AdminDashboard.jsx pattern so it feels like
// part of the same LMS rather than a bolted-on app.
// ─────────────────────────────────────────────────────────────
function PlacementLayout() {
  const user = JSON.parse(localStorage.getItem("user"));
  const isStaff = ["tpo", "admin", "super_admin"].includes(user?.role);
  const location = useLocation();
  const [darkMode, setDarkMode] = useState(localStorage.getItem("placementTheme") === "dark");

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem("placementTheme", next ? "dark" : "light");
  };

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + "/");

  return (
    <div className={`placement-container ${darkMode ? "dark" : ""}`}>
      {/* SIDEBAR */}
      <div className="placement-sidebar">
        <h4 className="placement-logo">ATSS Placement</h4>

        <ul>
          <li className={isActive("/placement/dashboard") ? "active" : ""}>
            <Link to="/placement/dashboard">
              <FaTachometerAlt /> Dashboard
            </Link>
          </li>

          <li className={isActive("/placement/job-drives") ? "active" : ""}>
            <Link to="/placement/job-drives">
              <FaBriefcase /> Job Drives
            </Link>
          </li>

          <li className={isActive("/placement/hiring-partners") ? "active" : ""}>
            <Link to="/placement/hiring-partners">
              <FaHandshake /> Hiring Partners
            </Link>
          </li>

          <li className={isActive("/placement/placed-students") ? "active" : ""}>
            <Link to="/placement/placed-students">
              <FaUserGraduate /> Placed Students
            </Link>
          </li>

          <li className={isActive("/placement/statistics") ? "active" : ""}>
            <Link to="/placement/statistics">
              <FaChartLine /> Statistics &amp; Growth
            </Link>
          </li>

          {isStaff && (
            <li className={isActive("/placement/atss-portal") ? "active" : ""}>
              <Link to="/placement/atss-portal">
                <FaIdBadge /> ATSS Portal
              </Link>
            </li>
          )}

          <li className={isActive("/placement/external-drives") ? "active" : ""}>
            <Link to="/placement/external-drives">
              <FaGlobe /> External Job Drives
            </Link>
          </li>

          <li className={isActive("/placement/company-notices") ? "active" : ""}>
            <Link to="/placement/company-notices">
              <FaBullhorn /> Company Notices
            </Link>
          </li>

          <li className={isActive("/placement/interview-preparation") ? "active" : ""}>
            <Link to="/placement/interview-preparation">
              <FaChalkboardTeacher /> Interview Preparation
            </Link>
          </li>

          <li className={isActive("/placement/career-roadmaps") ? "active" : ""}>
            <Link to="/placement/career-roadmaps">
              <FaRoute /> Career Roadmaps
            </Link>
          </li>

          <li className={isActive("/placement/resume-builder") ? "active" : ""}>
            <Link to="/placement/resume-builder">
              <FaFileAlt /> Resume Builder
            </Link>
          </li>

          <li className={isActive("/placement/training-sessions") ? "active" : ""}>
            <Link to="/placement/training-sessions">
              <FaCalendarAlt /> Training Sessions
            </Link>
          </li>

          <li className={isActive("/placement/quizzes") ? "active" : ""}>
            <Link to="/placement/quizzes">
              <FaQuestionCircle /> Quizzes
            </Link>
          </li>
        </ul>

        <div className="placement-sidebar-footer">
          <span>{user?.name}</span>
          <button className="placement-theme-toggle" onClick={toggleTheme} title="Toggle dark mode">
            {darkMode ? <FaSun /> : <FaMoon />}
          </button>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="placement-main">
        <Outlet />
      </div>
    </div>
  );
}

export default PlacementLayout;
