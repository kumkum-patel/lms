import React, { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  FaTachometerAlt,
  FaUserGraduate,
  FaChalkboardTeacher,
  FaBook,
  FaBookOpen,
  FaBullhorn,
  FaChalkboard,
  FaCommentDots,
  FaFileAlt,
  FaBuilding,
  FaUserTie,
  FaClipboardList,
  FaChevronDown,
  FaChevronRight,
  FaChevronUp,
} from "react-icons/fa";
import "../admin/style/admin.css";

function AdminDashboard() {
  const user = JSON.parse(localStorage.getItem("user"));
  const location = useLocation();

  const onExamPage =
    location.pathname.includes("/admin/exams") ||
    location.pathname.includes("/admin/exam-documents") ||
    location.pathname.includes("/admin/classroom-allocation");
  const [examMenuOpen, setExamMenuOpen] = useState(onExamPage);

  const onDepartmentPage = location.pathname.includes("/admin/departments/");
  const [showDepartments, setShowDepartments] = useState(onDepartmentPage);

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
        <h4 className="logo">ATSS College</h4>

        <ul>
          <li className={isActive("/admin/dashboard") ? "active" : ""}>
            <Link to="/admin/dashboard">
              <FaTachometerAlt /> Dashboard
            </Link>
          </li>

          {/* Manage Department (quick links to each department's admin page) */}
          <li className={onDepartmentPage ? "active" : ""} style={{ marginBottom: 0 }}>
            <a
              href="#!"
              onClick={() => setShowDepartments((v) => !v)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                cursor: "pointer",
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <FaBuilding /> Manage Department
              </span>
              {showDepartments ? <FaChevronUp size={12} /> : <FaChevronDown size={12} />}
            </a>

            {showDepartments && (
              <ul style={{ paddingLeft: 18, marginTop: 4 }}>
                <li className={isActive("/admin/departments/hod") ? "active" : ""}>
                  <Link to="/admin/departments/hod">HOD Department</Link>
                </li>
                <li className={isActive("/admin/departments/tpo") ? "active" : ""}>
                  <Link to="/admin/departments/tpo">Training & Placement Cell</Link>
                </li>
                <li className={isActive("/admin/departments/accounts") ? "active" : ""}>
                  <Link to="/admin/departments/accounts">Accounts Department</Link>
                </li>
                <li className={isActive("/admin/departments/examination") ? "active" : ""}>
                  <Link to="/admin/departments/examination">Examination Department</Link>
                </li>
                <li className={isActive("/admin/departments/library") ? "active" : ""}>
                  <Link to="/admin/departments/library">Library Department</Link>
                </li>
                <li className={isActive("/admin/departments/admission") ? "active" : ""}>
                  <Link to="/admin/departments/admission">Admission Department</Link>
                </li>
                <li className={isActive("/admin/departments/admin-office") ? "active" : ""}>
                  <Link to="/admin/departments/admin-office">Administration Office</Link>
                </li>
                <li className={isActive("/admin/departments/principal") ? "active" : ""}>
                  <Link to="/admin/departments/principal">Principal Office</Link>
                </li>
              </ul>
            )}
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

          <li className={isActive("/admin/departments") ? "active" : ""}>
            <Link to="/admin/departments">
              <FaBuilding /> Departments
            </Link>
          </li>

          <li className={isActive("/admin/assign-hod") ? "active" : ""}>
            <Link to="/admin/assign-hod">
              <FaUserTie /> Assign HOD
            </Link>
          </li>

          <li className={isActive("/library") ? "active" : ""}>
            <Link to="/library/books">
              <FaBookOpen /> Library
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
                <li className={isActive("/admin/exams") ? "active" : ""}>
                  <Link to="/admin/exams"><FaFileAlt /> Online MCQ Exams</Link>
                </li>
                <li className={isActive("/admin/exam-documents") ? "active" : ""}>
                  <Link to="/admin/exam-documents"><FaClipboardList /> Manage Documents</Link>
                </li>
                <li className={isActive("/admin/classroom-allocation") ? "active" : ""}>
                  <Link to="/admin/classroom-allocation"><FaBuilding /> Classroom Allocation</Link>
                </li>
              </ul>
            )}
          </li>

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