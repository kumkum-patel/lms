import React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useState } from "react";
import {
  FaTachometerAlt,
  FaUserGraduate,
  FaChalkboardTeacher,
  FaBook,
  FaClipboardList,
  FaBullhorn,
  FaChartBar,
  FaCog,
  FaChalkboard, 
  FaBuilding,
   FaChevronDown, FaChevronUp   // ← add this
} from "react-icons/fa";
import "../admin/style/admin.css";

function AdminDashboard() {
  const user = JSON.parse(localStorage.getItem("user"));
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem("user");
    window.location.href = "/login";
  };

  const [showDepartments, setShowDepartments] = useState(false);

  return (
    <div className="admin-container">

      {/* SIDEBAR */}
      <div className="sidebar">
        <h4 className="logo">ATSS College</h4>

        <ul>
          <li className={location.pathname === "/admin/dashboard" ? "active" : ""}>
            <Link to="/admin/dashboard">
              <FaTachometerAlt /> Dashboard
            </Link>
          </li>

            {/* Manage Department */}
         <li>
  <a
    href="#!"
    onClick={() => setShowDepartments(!showDepartments)}
  >
    <FaBuilding />
    Manage Department
    {showDepartments ? <FaChevronUp /> : <FaChevronDown />}
  </a>
</li>

{showDepartments && (
  <>
    <li className="department-submenu">
      <Link to="/admin/departments/hod">HOD Department</Link>
    </li>

    <li className="department-submenu">
      <Link to="/admin/departments/tpo">
        Training & Placement Cell
      </Link>
    </li>

    <li className="department-submenu">
      <Link to="/admin/departments/accounts">
        Accounts Department
      </Link>
    </li>

    <li className="department-submenu">
      <Link to="/admin/departments/examination">
        Examination Department
      </Link>
    </li>

    <li className="department-submenu">
      <Link to="/admin/departments/library">
        Library Department
      </Link>
    </li>

    <li className="department-submenu">
      <Link to="/admin/departments/admission">
        Admission Department
      </Link>
    </li>

    <li className="department-submenu">
      <Link to="/admin/departments/student-section">
        Student Section
      </Link>
    </li>

    <li className="department-submenu">
      <Link to="/admin/departments/admin-office">
        Administration Office
      </Link>
    </li>

    <li className="department-submenu">
      <Link to="/admin/departments/principal">
        Principal Office
      </Link>
    </li>
  </>
)}


          <li className={location.pathname === "/admin/manage-student" ? "active" : ""}>
            <Link to="/admin/manage-student">
              <FaUserGraduate /> Manage Students
            </Link>
          </li>


          <li className={location.pathname === "/admin/manage-faculty" ? "active" : ""}>
            <Link to="/admin/manage-faculty">
              <FaChalkboardTeacher /> Manage Faculty
            </Link>
          </li>

          {/* ← ADD THIS RIGHT HERE */}
          <li className={location.pathname === "/admin/assign-subjects" ? "active" : ""}>
            <Link to="/admin/assign-subjects">
              <FaChalkboard /> Assign Subjects
            </Link>
          </li>

          <li className={location.pathname === "/admin/courses" ? "active" : ""}>
            <Link to="/admin/courses">
              <FaBook /> Manage Courses
            </Link>
          </li>

          <li className={location.pathname === "/admin/assignments" ? "active" : ""}>
            <Link to="/admin/assignments">
              <FaClipboardList /> Assignments
            </Link>
          </li>

          <li className={location.pathname === "/admin/announcements" ? "active" : ""}>
            <Link to="/admin/announcements">
              <FaBullhorn /> Announcements
            </Link>
          </li>

          <li className={location.pathname === "/admin/reports" ? "active" : ""}>
            <Link to="/admin/reports">
              <FaChartBar /> Reports
            </Link>
          </li>

          {/* <li className={location.pathname === "/admin/settings" ? "active" : ""}>
            <Link to="/admin/settings">
              <FaCog /> Settings
            </Link>
          </li> */}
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