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
  FaFileAlt,  // ← ADD THIS
  FaCalendarAlt,
  FaUserTie,
  FaUserGraduate as FaHodStudents,
  FaSchool as FaHodClasses,
  FaBook as FaHodSubjects,
  FaChalkboardTeacher as FaHodTeachers,
  FaClipboardCheck as FaHodAttendance,
  FaChartLine as FaHodResults,
  FaFileAlt as FaHodReports,
  FaBell as FaHodNotifications,
  FaUserCircle as FaHodProfile,
  FaChevronDown,
  FaChevronRight,
} from "react-icons/fa";
import "../faculty/style/faculty.css";

function FacultyDashboard() {
  const user = JSON.parse(localStorage.getItem("user"));
  const facultyProfile = JSON.parse(localStorage.getItem("profile") || "null");
  const isHOD = facultyProfile?.isHOD === true;
  const location = useLocation();
  const onHodPage = location.pathname.includes("/faculty/hod-");
  const [hodMenuOpen, setHodMenuOpen] = useState(onHodPage);
  const onExamPage = [
    "/faculty/exams", "/faculty/examination-dashboard", "/faculty/exam-timetable",
    "/faculty/classroom-allocation", "/faculty/roll-number-sheets",
    "/faculty/exam-notices", "/faculty/exam-circulars", "/faculty/download-center",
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

          <li className={location.pathname.includes("/faculty/dashboard") ? "active" : ""}>
            <Link to="/faculty/dashboard">
              <FaTachometerAlt /> Dashboard
            </Link>
          </li>

          {isHOD && (
            <li className={onHodPage ? "active" : ""} style={{ marginBottom: 0 }}>
              <div
                onClick={() => setHodMenuOpen((v) => !v)}
                role="button"
                tabIndex={0}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  cursor: "pointer",
                  padding: "12px 15px",
                  borderRadius: 10,
                  color: onHodPage ? undefined : "#374151",
                  background: onHodPage ? "linear-gradient(135deg,#3b82f6,#9333ea)" : "transparent",
                }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <FaUserTie /> HOD Module
                </span>
                {hodMenuOpen ? <FaChevronDown size={12} /> : <FaChevronRight size={12} />}
              </div>

              {hodMenuOpen && (
                <ul style={{ paddingLeft: 18, marginTop: 4 }}>
                  <li className={location.pathname.includes("/faculty/hod-dashboard") ? "active" : ""}>
                    <Link to="/faculty/hod-dashboard">
                      <FaTachometerAlt /> Dashboard
                    </Link>
                  </li>
                  <li className={location.pathname.includes("/faculty/hod-teachers") ? "active" : ""}>
                    <Link to="/faculty/hod-teachers">
                      <FaHodTeachers /> Teachers
                    </Link>
                  </li>
                  <li className={location.pathname.includes("/faculty/hod-students") ? "active" : ""}>
                    <Link to="/faculty/hod-students">
                      <FaHodStudents /> Students
                    </Link>
                  </li>
                  <li className={location.pathname.includes("/faculty/hod-classes") ? "active" : ""}>
                    <Link to="/faculty/hod-classes">
                      <FaHodClasses /> Classes
                    </Link>
                  </li>
                  <li className={location.pathname.includes("/faculty/hod-subjects") ? "active" : ""}>
                    <Link to="/faculty/hod-subjects">
                      <FaHodSubjects /> Subjects
                    </Link>
                  </li>
                  <li className={location.pathname.includes("/faculty/hod-attendance") ? "active" : ""}>
                    <Link to="/faculty/hod-attendance">
                      <FaHodAttendance /> Attendance
                    </Link>
                  </li>
                  <li className={location.pathname.includes("/faculty/hod-results") ? "active" : ""}>
                    <Link to="/faculty/hod-results">
                      <FaHodResults /> Results
                    </Link>
                  </li>
                  <li className={location.pathname.includes("/faculty/hod-reports") ? "active" : ""}>
                    <Link to="/faculty/hod-reports">
                      <FaHodReports /> Reports
                    </Link>
                  </li>
                  <li className={location.pathname.includes("/faculty/hod-notifications") ? "active" : ""}>
                    <Link to="/faculty/hod-notifications">
                      <FaHodNotifications /> Notifications
                    </Link>
                  </li>
                  <li className={location.pathname.includes("/faculty/hod-profile") ? "active" : ""}>
                    <Link to="/faculty/hod-profile">
                      <FaHodProfile /> Profile
                    </Link>
                  </li>
                </ul>
              )}
            </li>
          )}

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

          <li className={location.pathname.includes("/faculty/ptm") ? "active" : ""}>
            <Link to="/faculty/ptm">
              <FaCalendarAlt /> Parent-Teacher Meetings
            </Link>
          </li>

          <li className={location.pathname.includes("/library") ? "active" : ""}>
            <Link to="/library/books">
              <FaBook /> Library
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
                <li className={location.pathname.includes("/faculty/examination-dashboard") ? "active" : ""}>
                  <Link to="/faculty/examination-dashboard"><FaTachometerAlt /> Dashboard</Link>
                </li>
                <li className={location.pathname.includes("/faculty/exams") ? "active" : ""}>
                  <Link to="/faculty/exams"><FaFileAlt /> Online MCQ Exams</Link>
                </li>
                <li className={location.pathname.includes("/faculty/exam-timetable") ? "active" : ""}>
                  <Link to="/faculty/exam-timetable"><FaFileAlt /> Exam Timetable</Link>
                </li>
                <li className={location.pathname.includes("/faculty/classroom-allocation") ? "active" : ""}>
                  <Link to="/faculty/classroom-allocation"><FaFileAlt /> Classroom Allocation</Link>
                </li>
                <li className={location.pathname.includes("/faculty/roll-number-sheets") ? "active" : ""}>
                  <Link to="/faculty/roll-number-sheets"><FaFileAlt /> Roll Number Sheets</Link>
                </li>
                <li className={location.pathname.includes("/faculty/exam-notices") ? "active" : ""}>
                  <Link to="/faculty/exam-notices"><FaFileAlt /> Exam Notices</Link>
                </li>
                <li className={location.pathname.includes("/faculty/exam-circulars") ? "active" : ""}>
                  <Link to="/faculty/exam-circulars"><FaFileAlt /> Exam Circulars</Link>
                </li>
                <li className={location.pathname.includes("/faculty/download-center") ? "active" : ""}>
                  <Link to="/faculty/download-center"><FaFileAlt /> Download Center</Link>
                </li>
              </ul>
            )}
          </li>

          

        <li className={location.pathname.includes("/faculty/announcements") ? "active" : ""}>
          <Link to="/faculty/announcements">
            <FaCog /> Announcements
          </Link>
        </li>

        <li
          className={
            location.pathname.includes("/faculty/feedback")
              ? "active"
              : ""
          }
        >
          <Link to="/faculty/feedback">
            <FaCommentDots /> Feedback
          </Link>
        </li>

        <li className={location.pathname.includes("/faculty/profile") ? "active" : ""}>
          <Link to="/faculty/profile"> {/* ✅ FIXED */}
            <FaCog /> Profile
          </Link>
        </li>

      </ul>
    </div>

      {/* MAIN */ }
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
    </div >
  );
}

export default FacultyDashboard;

// import { useEffect, useState } from "react";
// import axios from "axios";

// function FacultyDashboard() {
//   const [stats, setStats] = useState({});

//   useEffect(() => {
//     const facultyId = localStorage.getItem("facultyId");

//     axios
//       .get(`http://localhost:5000/faculty/dashboard/${facultyId}`)
//       .then((res) => setStats(res.data))
//       .catch((err) => console.log(err));
//   }, []);

//   return (
//     <div className="container mt-4">
//       <div className="row g-4">
//         <div className="col-md-3">
//           <div className="card shadow">
//             <div className="card-body text-center">
//               <h6>Courses Assigned</h6>
//               <h2>{stats.totalCourses}</h2>
//             </div>
//           </div>
//         </div>

//         <div className="col-md-3">
//           <div className="card shadow">
//             <div className="card-body text-center">
//               <h6>Students Enrolled</h6>
//               <h2>{stats.totalStudents}</h2>
//             </div>
//           </div>
//         </div>

//         <div className="col-md-3">
//           <div className="card shadow">
//             <div className="card-body text-center">
//               <h6>Assignments Created</h6>
//               <h2>{stats.totalAssignments}</h2>
//             </div>
//           </div>
//         </div>

//         <div className="col-md-3">
//           <div className="card shadow">
//             <div className="card-body text-center">
//               <h6>Pending Submissions</h6>
//               <h2>{stats.pendingSubmissions}</h2>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// export default FacultyDashboard;