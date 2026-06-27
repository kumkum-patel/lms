import React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  FaTachometerAlt,
  FaUserGraduate,
  FaChalkboardTeacher,
  FaBook,
  FaBullhorn,
  FaChalkboard,
  FaCommentDots,
  FaFileAlt
} from "react-icons/fa";
import "../admin/style/admin.css";

function AdminDashboard() {
  const user = JSON.parse(localStorage.getItem("user"));
  const location = useLocation();

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + "/");

  return (
    <div className="admin-container">

      {/* SIDEBAR */}
      <div className="sidebar">
        <h4 className="logo">ATSS College</h4>

        <ul>
          <li className={isActive("/admin/dashboard") ? "active" : ""}>
            <Link to="/admin/dashboard">
              <FaTachometerAlt /> Dashboard
            </Link>
          </li>

          <li className={isActive("/admin/manage-student") ? "active" : ""}>
            <Link to="/admin/manage-student">
              <FaUserGraduate /> Manage Students
            </Link>
          </li>

          <li className={isActive("/admin/manage-faculty") ? "active" : ""}>
            <Link to="/admin/manage-faculty">
              <FaChalkboardTeacher /> Manage Faculty
            </Link>
          </li>

          <li className={isActive("/admin/assign-subjects") ? "active" : ""}>
            <Link to="/admin/assign-subjects">
              <FaChalkboard /> Assign Subjects
            </Link>
          </li>

          <li className={isActive("/admin/manage-classes") ? "active" : ""}>
            <Link to="/admin/manage-classes">
              <FaChalkboard /> Manage Classes
            </Link>
          </li>

          <li className={isActive("/admin/assign-students-to-class") ? "active" : ""}>
            <Link to="/admin/assign-students-to-class">
              <FaChalkboardTeacher /> Assign to Class
            </Link>
          </li>

          <li className={isActive("/admin/courses") ? "active" : ""}>
            <Link to="/admin/courses">
              <FaBook /> Manage Courses
            </Link>
          </li>

          <li className={isActive("/admin/announcements") ? "active" : ""}>
            <Link to="/admin/announcements">
              <FaBullhorn /> Announcements
            </Link>
          </li>

          <li className={isActive("/admin/exams") ? "active" : ""}>
            <Link to="/admin/exams"><FaFileAlt /> Exams</Link>
          </li>

          {/* ✅ NEW — Feedback (replaces Assignments + Reports) */}
          <li className={isActive("/admin/feedback") ? "active" : ""}>
            <Link to="/admin/feedback">
              <FaCommentDots /> Feedback
            </Link>
          </li>
        </ul>
      </div>

      {/* MAIN */}
      <div className="main">

        {/* TOPBAR */}
        <div className="topbar">
          <h5>Welcome Back! {user?.name || "Admin"}</h5>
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

export default AdminDashboard;