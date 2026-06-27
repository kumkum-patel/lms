import React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  FaTachometerAlt,
  FaUserGraduate,
  FaChalkboardTeacher,
  FaBook,
  FaClipboardList,
  FaBullhorn,
  FaChartBar,
  FaCog,
  FaCommentDots,
  FaFileAlt,
  FaCalendarAlt,
} from "react-icons/fa";
import "../faculty/style/faculty.css";

function FacultyDashboard() {
  const user = JSON.parse(localStorage.getItem("user"));
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem("user");
    window.location.href = "/login";
  };

  return (
    <div className="admin-container">

      {/* SIDEBAR */}
      <div className="sidebar">
        <h4 className="logo">ATSS College</h4>

        <ul>

          <li className={location.pathname.includes("/faculty/dashboard") ? "active" : ""}>
            <Link to="/faculty/dashboard">
              <FaTachometerAlt /> Dashboard
            </Link>
          </li>

          <li className={location.pathname.includes("/faculty/courses") ? "active" : ""}>
            <Link to="/faculty/courses">
              <FaUserGraduate /> My Courses
            </Link>
          </li>

          <li className={location.pathname.includes("/faculty/upload") ? "active" : ""}>
            <Link to="/faculty/upload">
              <FaChalkboardTeacher /> Upload Material
            </Link>
          </li>

          <li className={location.pathname.includes("/faculty/assignments") ? "active" : ""}>
            <Link to="/faculty/assignments">
              <FaBook /> Assignment
            </Link>
          </li>

          <li className={location.pathname.includes("/faculty/attendance") ? "active" : ""}>
            <Link to="/faculty/attendance">
              <FaBullhorn /> Attendance
            </Link>
          </li>

          <li className={location.pathname.includes("/faculty/marks") ? "active" : ""}>
            <Link to="/faculty/marks">
              <FaClipboardList /> Marks Upload
            </Link>
          </li>

          <li className={location.pathname.includes("/faculty/report-cards") ? "active" : ""}>
            <Link to="/faculty/report-cards">
              <FaFileAlt /> Report Cards
            </Link>
          </li>

          {/* ✅ PTM LINK ADDED */}
          <li className={location.pathname.includes("/faculty/ptm") ? "active" : ""}>
            <Link to="/faculty/ptm">
              <FaCalendarAlt /> Parent-Teacher Meetings
            </Link>
          </li>

          <li className={location.pathname.includes("/faculty/exams") ? "active" : ""}>
            <Link to="/faculty/exams">
              <FaFileAlt /> Exams
            </Link>
          </li>

          <li className={location.pathname.includes("/faculty/announcements") ? "active" : ""}>
            <Link to="/faculty/announcements">
              <FaCog /> Announcements
            </Link>
          </li>

          <li className={location.pathname.includes("/faculty/feedback") ? "active" : ""}>
            <Link to="/faculty/feedback">
              <FaCommentDots /> Feedback
            </Link>
          </li>

          <li className={location.pathname.includes("/faculty/profile") ? "active" : ""}>
            <Link to="/faculty/profile">
              <FaCog /> Profile
            </Link>
          </li>

        </ul>
      </div>

      {/* MAIN */}
      <div className="main">

        {/* TOPBAR */}
        <div className="topbar">
          <h5>Welcome Back! {user?.name || "Faculty"}</h5>
          <button onClick={handleLogout} className="logout-btn">
            Logout ⏻
          </button>
        </div>

        {/* CONTENT */}
        <div className="content">
          <Outlet />
        </div>

      </div>
    </div>
  );
}

export default FacultyDashboard;