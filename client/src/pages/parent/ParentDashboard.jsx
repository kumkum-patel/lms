import React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { FaTachometerAlt, FaUserGraduate } from "react-icons/fa";
import "../admin/style/admin.css";

function ParentDashboard() {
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
        <h4 className="logo">Parent Portal</h4>

        <ul>
          <li className={isActive("/parent/dashboard") ? "active" : ""}>
            <Link to="/parent/dashboard">
              <FaTachometerAlt /> Dashboard
            </Link>
          </li>
        </ul>
      </div>

      {/* MAIN */}
      <div className="main">
        {/* TOPBAR */}
        <div className="topbar">
          <h5>Welcome, {user?.name || "Parent"}</h5>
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

export default ParentDashboard;
