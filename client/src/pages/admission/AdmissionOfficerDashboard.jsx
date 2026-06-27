import React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  FaTachometerAlt,
  FaInbox,
  FaUserGraduate,
  FaFileAlt,
  FaChartLine,
} from "react-icons/fa";
import "../admin/style/admin.css";

function AdmissionOfficerDashboard() {
  const user = JSON.parse(localStorage.getItem("user"));
  const location = useLocation();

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
        <h4 className="logo">ATSS Admissions</h4>

        <ul>
          <li className={isActive("/admission/dashboard") ? "active" : ""}>
            <Link to="/admission/dashboard">
              <FaTachometerAlt /> Dashboard
            </Link>
          </li>

          <li className={isActive("/admission/enquiries") ? "active" : ""}>
            <Link to="/admission/enquiries">
              <FaInbox /> Enquiries
            </Link>
          </li>

          <li className={isActive("/admission/forms") ? "active" : ""}>
            <Link to="/admission/forms">
              <FaFileAlt /> Admission Forms
            </Link>
          </li>

          <li className={isActive("/admission/analytics") ? "active" : ""}>
            <Link to="/admission/analytics">
              <FaChartLine /> Analytics
            </Link>
          </li>
        </ul>
      </div>

      {/* MAIN */}
      <div className="main">
        {/* TOPBAR */}
        <div className="topbar">
          <h5>Welcome Back! {user?.name || "Admission Officer"}</h5>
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

export default AdmissionOfficerDashboard;


