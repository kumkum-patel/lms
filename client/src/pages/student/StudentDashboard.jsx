import React, { useState } from "react";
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
  FaFileAlt,   // ← ADD THIS
  FaChevronDown,
  FaChevronRight,
} from "react-icons/fa";
import "../student/style/student.css";

function StudentDashboard() {
  const user = JSON.parse(localStorage.getItem("user"));
  const location = useLocation();
  const onExamPage = [
    "/student/exams", "/student/examination-dashboard", "/student/exam-timetable",
    "/student/classroom-allocation", "/student/roll-number-sheets",
    "/student/exam-notices", "/student/exam-circulars", "/student/download-center",
  ].some((p) => location.pathname.includes(p));
  const [examMenuOpen, setExamMenuOpen] = useState(onExamPage);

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
          <li
            className={
              location.pathname.includes("/student/dashboard") ? "active" : ""
            }
          >
            <Link to="/student/dashboard">
              <FaTachometerAlt /> Dashboard
            </Link>
          </li>

          <li
            className={
              location.pathname.includes("/student/courses") ? "active" : ""
            }
          >
            <Link to="/student/courses">
              <FaUserGraduate /> My Courses
            </Link>
          </li>

          <li
            className={
              location.pathname.includes("/student/material") ? "active" : ""
            }
          >
            <Link to="/student/material">
              <FaChalkboardTeacher /> Study Material
            </Link>
          </li>

          <li
            className={
              location.pathname.includes("/student/assignments") ? "active" : ""
            }
          >
            <Link to="/student/assignments">
              <FaBook /> Assignment
            </Link>
          </li>

          <li
            className={
              location.pathname.includes("/student/attendance") ? "active" : ""
            }
          >
            <Link to="/student/attendance">
              <FaBullhorn /> Attendance
            </Link>
          </li>

          <li
            className={
              location.pathname.includes("/student/announcements")
                ? "active"
                : ""
            }
          >
            <Link to="/student/announcements">
              <FaBullhorn /> Announcements
            </Link>
          </li>

          <li className={onExamPage ? "active" : ""} style={{ marginBottom: 0 }}>
            <div
              onClick={() => setExamMenuOpen((v) => !v)}
              role="button"
              tabIndex={0}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                cursor: "pointer",
                padding: "12px 15px",
                borderRadius: 10,
                color: onExamPage ? undefined : "#374151",
                background: onExamPage ? "linear-gradient(135deg,#3b82f6,#9333ea)" : "transparent",
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <FaFileAlt /> Examination
              </span>
              {examMenuOpen ? <FaChevronDown size={12} /> : <FaChevronRight size={12} />}
            </div>

            {examMenuOpen && (
              <ul style={{ paddingLeft: 18, marginTop: 4 }}>
                <li className={location.pathname.includes("/student/examination-dashboard") ? "active" : ""}>
                  <Link to="/student/examination-dashboard"><FaTachometerAlt /> Dashboard</Link>
                </li>
                <li className={location.pathname.includes("/student/exams") ? "active" : ""}>
                  <Link to="/student/exams"><FaFileAlt /> Online MCQ Exams</Link>
                </li>
                <li className={location.pathname.includes("/student/exam-timetable") ? "active" : ""}>
                  <Link to="/student/exam-timetable"><FaFileAlt /> Exam Timetable</Link>
                </li>
                <li className={location.pathname.includes("/student/classroom-allocation") ? "active" : ""}>
                  <Link to="/student/classroom-allocation"><FaFileAlt /> Classroom Allocation</Link>
                </li>
                <li className={location.pathname.includes("/student/roll-number-sheets") ? "active" : ""}>
                  <Link to="/student/roll-number-sheets"><FaFileAlt /> Roll Number Sheets</Link>
                </li>
                <li className={location.pathname.includes("/student/exam-notices") ? "active" : ""}>
                  <Link to="/student/exam-notices"><FaFileAlt /> Exam Notices</Link>
                </li>
                <li className={location.pathname.includes("/student/exam-circulars") ? "active" : ""}>
                  <Link to="/student/exam-circulars"><FaFileAlt /> Exam Circulars</Link>
                </li>
                <li className={location.pathname.includes("/student/download-center") ? "active" : ""}>
                  <Link to="/student/download-center"><FaFileAlt /> Download Center</Link>
                </li>
              </ul>
            )}
          </li>

          <li
            className={
              location.pathname.includes("/student/feedback")
                ? "active"
                : ""
            }
          >
            <Link to="/student/feedback">
              <FaCommentDots /> Feedback
            </Link>
          </li>

          <li
            className={
              location.pathname.includes("/student/profile") ? "active" : ""
            }
          >
            <Link to="/student/profile">
              {" "}
              {/* ✅ FIXED */}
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

export default StudentDashboard;
