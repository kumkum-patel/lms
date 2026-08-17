import React from "react";
import { Routes, Route, useLocation } from "react-router-dom";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import ProtectedRoute from "./components/ProtectedRoute";
import ScrollToTop from "./components/ScrollToTop";

import Navbar from "./components/landing/Navbar";
import Footer from "./components/landing/Footer";
// import SideBar from "./components/landing/SideBar";

import Home from "./pages/landing/Home";
import About from "./pages/landing/About";
import Contact from "./pages/landing/Contact";
import Login from "./pages/landing/Login";
import Register from "./pages/landing/Register";
import Career from "./pages/landing/Career";
import ForgotPassword from "./pages/landing/ForgotPassword";
import CourseDetailsLanding from "./pages/landing/CourseDetails";
import EnrollNow from "./pages/landing/EnrollNow";
import AdmissionForm from "./pages/landing/AdmissionForm";
import PublicCourses from "./pages/landing/Courses";

import AdminDashboard from "./pages/admin/AdminDashboard";
import PlacementLayout from "./pages/placement/PlacementLayout";
import PlacementDashboard from "./pages/placement/Dashboard";
import HiringPartners from "./pages/placement/HiringPartners";
import PlacedStudents from "./pages/placement/PlacedStudents";
import JobDrives from "./pages/placement/JobDrives";
import PlacementStatistics from "./pages/placement/PlacementStatistics";
import AtssPortal from "./pages/placement/AtssPortal";
import InterviewPreparation from "./pages/placement/InterviewPreparation";
import CareerRoadmaps from "./pages/placement/CareerRoadmaps";
import ExternalJobDrives from "./pages/placement/ExternalJobDrives";
import CompanyNotices from "./pages/placement/CompanyNotices";
import ResumeBuilder from "./pages/placement/ResumeBuilder";
import TrainingSessions from "./pages/placement/TrainingSessions";
import Quizzes from "./pages/placement/Quizzes";
import FacultyDashboard from "./pages/faculty/FacultyDashboard";
import AdmissionOfficerDashboard from "./pages/admission/AdmissionOfficerDashboard";
import AdmissionStatsDashboard from "./pages/admission/AdmissionStatsDashboard";
import EnquiryDashboard from "./pages/admission/EnquiryDashboard";
import AdmissionFormsReview from "./pages/admission/AdmissionFormsReview";
import AdmissionAnalytics from "./pages/admission/AdmissionAnalytics";
import ParentDashboard from "./pages/parent/ParentDashboard";
import ParentHome from "./pages/parent/ParentHome";
import LibraryDashboard from "./pages/library/LibraryDashboard";
import LibraryStatsDashboard from "./pages/library/LibraryStatsDashboard";
import Books from "./pages/library/Books";
import IssueBook from "./pages/library/IssueBook";
import ReturnBook from "./pages/library/ReturnBook";
import MyIssuedBooks from "./pages/library/MyIssuedBooks";
import Categories from "./pages/library/Categories";
import Authors from "./pages/library/Authors";
import Publishers from "./pages/library/Publishers";
import MyReservations from "./pages/library/MyReservations";
import LibrarySettings from "./pages/library/LibrarySettings";
import MyFavorites from "./pages/library/MyFavorites";

import Dashboard from "./pages/admin/Dashboard";
// import ManageDepartment from "./pages/admin/ManageDepartment";
import ManageStudent from "./pages/admin/ManageStudent";
import AddStudent from "./pages/admin/AddStudent";
import ViewStudentDepartment from "./pages/admin/ViewStudentDepartment";
import DepartmentStudentList from "./pages/admin/DepartmentStudentList";
import SelectYear from "./pages/admin/SelectYear";

// Department Pages
import HODDepartment from "./pages/admin/departments/HODDepartment";
import TPODepartment from "./pages/admin/departments/TPODepartment";
import AccountsDepartment from "./pages/admin/departments/AccountsDepartment";
import ExaminationDepartment from "./pages/admin/departments/ExaminationDepartment";
import LibraryDepartment from "./pages/admin/departments/LibraryDepartment";
import AdmissionDepartment from "./pages/admin/departments/AdmissionDepartment";
import AdministrationOffice from "./pages/admin/departments/AdministrationOffice";
import PrincipalOffice from "./pages/admin/departments/PrincipalOffice";


import Courses from "./pages/admin/Courses";
import ManageExamDocuments from "./pages/admin/ManageExamDocuments";
import ManageClassroomAllocation from "./pages/admin/ManageClassroomAllocation";

import AssignSubjects from "./pages/admin/AssignSubjects";
import ManageClasses from "./pages/admin/ManageClasses";
import Announcements from "./pages/admin/Announcements";
import AdminFeedbackDashboard from "./pages/admin/AdminFeedbackDashboard";
import CreateFeedbackForm from "./pages/admin/CreateFeedbackForm";
import ViewFeedbackResponses from "./pages/admin/ViewFeedbackResponses";
import Settings from "./pages/admin/Settings";
//15
import ManageFaculty from "./pages/admin/ManageFaculty";
import AddFaculty from "./pages/admin/AddFaculty";
import AdminExams from "./pages/admin/AdminExams";
import ViewFacultyDepartments from "./pages/admin/ViewFacultyDepartments";
import HodDepartments from "./pages/admin/HodDepartments";
import HodAssign from "./pages/admin/HodAssign";
import HodDashboard from "./pages/faculty/HodDashboard";
import HodTeachers from "./pages/faculty/HodTeachers";
import HodStudents from "./pages/faculty/HodStudents";
import HodClasses from "./pages/faculty/HodClasses";
import HodSubjects from "./pages/faculty/HodSubjects";
import HodAttendance from "./pages/faculty/HodAttendance";
import HodResults from "./pages/faculty/HodResults";
import HodReports from "./pages/faculty/HodReports";
import HodNotifications from "./pages/faculty/HodNotifications";
import HodProfile from "./pages/faculty/HodProfile";
import DepartmentFacultyList from "./pages/admin/DepartmentFacultyList";

// Faculty
import Dashboard2 from "./pages/faculty/Dashboard";
import MyCourses from "./pages/faculty/MyCourses";
import Assignment from "./pages/faculty/Assignment";
import FacultyFeedback from "./pages/faculty/FacultyFeedback";
import Attendance from "./pages/faculty/Attendance";
import MarksUpload from "./pages/faculty/MarksUpload";
import ReportCardGenerator from "./pages/faculty/ReportCardGenerator";
import SchedulePTM from "./pages/faculty/SchedulePTM";
import FacultyExams from "./pages/faculty/FacultyExams";
import CreateExam from "./pages/faculty/CreateExam";
import FacultyExaminationDashboard from "./pages/faculty/ExaminationDashboard";
import FacultyExamTimetable from "./pages/faculty/ExamTimetable";
import FacultyClassroomAllocation from "./pages/faculty/ClassroomAllocation";
import FacultyRollNumberSheets from "./pages/faculty/RollNumberSheets";
import FacultyExamNotices from "./pages/faculty/ExamNotices";
import FacultyExamCirculars from "./pages/faculty/ExamCirculars";
import Announcement from "./pages/faculty/Announcement";
import UploadMaterials from "./pages/faculty/UploadMaterials";
import Profile from "./pages/faculty/Profile";
import Student from "./pages/faculty/Students";
// 8
import FacultySubmissions from "./pages/faculty/FacultySubmissions";
import CreateAssignment from "./pages/faculty/CreateAssignment";
import SubmitAssignment from "./pages/student/SubmitAssignment";

// Student

import StudentDashboard from "./pages/student/StudentDashboard";
import Dashboard1 from "./pages/student/Dashboard";
import StudentMyCourses from "./pages/student/MyCourses";
import CourseDetailsStudent from "./pages/student/CourseDetails";
import StudentAssignment from "./pages/student/Assignments";
import StudentAttendance from "./pages/student/Attendance";
import StudentExams from "./pages/student/StudentExams";
import AttemptExam from "./pages/student/AttemptExam";
import StudentExaminationDashboard from "./pages/student/ExaminationDashboard";
import StudentExamTimetable from "./pages/student/ExamTimetable";
import StudentClassroomAllocation from "./pages/student/ClassroomAllocation";
import StudentRollNumberSheets from "./pages/student/RollNumberSheets";
import StudentExamNotices from "./pages/student/ExamNotices";
import StudentExamCirculars from "./pages/student/ExamCirculars";
import DownloadCenterView from "./pages/examDocuments/DownloadCenterView";
import StudentResults from "./pages/student/StudentResults";
import Materials from "./pages/student/Materials";
import StudentFeedback from "./pages/student/StudentFeedback";
import StudentProfile from "./pages/student/Profile";
import StudentAnnouncement from "./pages/student/Announcement";

function App() {
  const location = useLocation();

  const hideLayout =
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/faculty") ||
    location.pathname.startsWith("/student") ||
    location.pathname.startsWith("/admission/dashboard") ||
    location.pathname.startsWith("/admission/enquiries") ||
    location.pathname.startsWith("/admission/forms") ||
    location.pathname.startsWith("/admission/analytics") ||
    location.pathname.startsWith("/parent") ||
    location.pathname.startsWith("/library");

  return (
    <>
      <ScrollToTop />
      <ToastContainer />

      {/* Navbar */}
      {!hideLayout && <Navbar />}

      <div style={{ marginTop: hideLayout ? "0px" : "80px" }}>
        <Routes>
          {/* Landing Pages */}
          <Route path="/" element={<Home />} />
          <Route path="/home" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/course/:id" element={<CourseDetailsLanding />} />
          <Route path="/courses" element={<PublicCourses />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/career" element={<Career />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/enroll" element={<EnrollNow />} />
          <Route path="/admission-form/:token" element={<AdmissionForm />} />

          {/* Placement / TPO Routes */}
          <Route path="/placement" element={<PlacementLayout />}>
            <Route index element={<PlacementDashboard />} />
            <Route path="dashboard" element={<PlacementDashboard />} />
            <Route path="job-drives" element={<JobDrives />} />
            <Route path="hiring-partners" element={<HiringPartners />} />
            <Route path="placed-students" element={<PlacedStudents />} />
            <Route path="statistics" element={<PlacementStatistics />} />
            <Route path="atss-portal" element={<AtssPortal />} />
            <Route path="interview-preparation" element={<InterviewPreparation />} />
            <Route path="career-roadmaps" element={<CareerRoadmaps />} />
            <Route path="external-drives" element={<ExternalJobDrives />} />
            <Route path="company-notices" element={<CompanyNotices />} />
            <Route path="resume-builder" element={<ResumeBuilder />} />
            <Route path="training-sessions" element={<TrainingSessions />} />
            <Route path="quizzes" element={<Quizzes />} />
          </Route>

          {/* Admin Routes */}
          <Route path="/admin" element={<AdminDashboard />}>
            <Route index element={<Dashboard />} />

            <Route path="dashboard" element={<Dashboard />} />

            <Route path="courses" element={<Courses />} />

            <Route path="announcements" element={<Announcements />} />

            <Route path="feedback" element={<AdminFeedbackDashboard />} />
            <Route path="feedback/create" element={<CreateFeedbackForm />} />
            <Route path="feedback/responses/:formId" element={<ViewFeedbackResponses />} />

            <Route path="settings" element={<Settings />} />

            <Route path="manage-faculty" element={<ManageFaculty />} />

            <Route path="faculty/add" element={<AddFaculty />} />

            <Route path="assign-subjects" element={<AssignSubjects />} />
            <Route path="manage-classes" element={<ManageClasses />} />

            <Route path="departments" element={<HodDepartments />} />
            <Route path="assign-hod" element={<HodAssign />} />

            <Route
              path="view-faculty"
              element={<ViewFacultyDepartments />}
            />

            <Route
              path="view-faculty/:dept"
              element={<DepartmentFacultyList />}
            />

            {/* <Route path="/admin/manage-department" element={<ManageDepartment />} />   */}

            {/* Department Detail Pages (used by the "Manage Department" sidebar dropdown) */}

            <Route
              path="departments/hod"
              element={<HODDepartment />}
            />

            <Route
              path="departments/tpo"
              element={<TPODepartment />}
            />

            <Route
              path="departments/accounts"
              element={<AccountsDepartment />}
            />

            <Route
              path="departments/examination"
              element={<ExaminationDepartment />}
            />

            <Route
              path="departments/library"
              element={<LibraryDepartment />}
            />

            <Route
              path="departments/admission"
              element={<AdmissionDepartment />}
            />

            <Route
              path="departments/admin-office"
              element={<AdministrationOffice />}
            />

            <Route
              path="departments/principal"
              element={<PrincipalOffice />}
            />

            <Route
              path="manage-student"
              element={<ManageStudent />}
            />

            <Route
              path="student/add"
              element={<AddStudent />}
            />

            <Route
              path="view-student"
              element={<ViewStudentDepartment />}
            />


            <Route path="exams" element={<AdminExams />} />
            <Route path="exam-documents" element={<ManageExamDocuments />} />
            <Route path="classroom-allocation" element={<ManageClassroomAllocation />} />
            <Route
              path="view-student/:dept"
              element={<DepartmentStudentList />}
            />

            <Route
              path="students/:dept/:year"
              element={<SelectYear />}
            />

            <Route
              path="*"
              element={
                <ProtectedRoute role="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Faculty Routes */}

          <Route path="/faculty" element={<FacultyDashboard />}>

            <Route index element={<MyCourses />} />

            <Route path="dashboard" element={<Dashboard2 />} />

            <Route path="hod-dashboard" element={<HodDashboard />} />
            <Route path="hod-teachers" element={<HodTeachers />} />
            <Route path="hod-students" element={<HodStudents />} />
            <Route path="hod-classes" element={<HodClasses />} />
            <Route path="hod-subjects" element={<HodSubjects />} />
            <Route path="hod-attendance" element={<HodAttendance />} />
            <Route path="hod-results" element={<HodResults />} />
            <Route path="hod-reports" element={<HodReports />} />
            <Route path="hod-notifications" element={<HodNotifications />} />
            <Route path="hod-profile" element={<HodProfile />} />

            <Route path="courses" element={<MyCourses />} />

            <Route path="assignments" element={<Assignment />} />

            <Route path="feedback" element={<FacultyFeedback />} />

            <Route
              path="submissions"
              element={<FacultySubmissions />}
            />

            <Route
              path="create-assignment"
              element={<CreateAssignment />}
            />

            <Route
              path="attendance"
              element={<Attendance />}
            />

            <Route
              path="marks"
              element={<MarksUpload />}
            />

            <Route
              path="report-cards"
              element={<ReportCardGenerator />}
            />

            <Route
              path="ptm"
              element={<SchedulePTM />}
            />

            <Route
              path="announcements"
              element={<Announcement />}
            />

            <Route
              path="upload"
              element={<UploadMaterials />}
            />

            <Route
              path="students"
              element={<Student />}
            />


            <Route path="exams"
              element={<FacultyExams />}
            />

            <Route path="create-exam"
              element={<CreateExam />}
            />

            <Route path="examination-dashboard" element={<FacultyExaminationDashboard />} />
            <Route path="exam-timetable" element={<FacultyExamTimetable />} />
            <Route path="classroom-allocation" element={<FacultyClassroomAllocation />} />
            <Route path="roll-number-sheets" element={<FacultyRollNumberSheets />} />
            <Route path="exam-notices" element={<FacultyExamNotices />} />
            <Route path="exam-circulars" element={<FacultyExamCirculars />} />
            <Route path="download-center" element={<DownloadCenterView />} />

            <Route
              path="profile"
              element={<Profile />}
            />

            <Route
              path="*"
              element={
                <ProtectedRoute role="faculty">
                  <FacultyDashboard />
                </ProtectedRoute>
              }
            />

          </Route>

          {/* Student Routes */}

          <Route path="/student" element={<StudentDashboard />}>

            <Route index element={<StudentMyCourses />} />

            <Route
              path="dashboard"
              element={<Dashboard1 />}
            />

            <Route
              path="courses"
              element={<StudentMyCourses />}
            />

            <Route
              path="course/:id"
              element={<CourseDetailsStudent />}
            />

            <Route
              path="assignments"
              element={<StudentAssignment />}
            />

            <Route
              path="attendance"
              element={<StudentAttendance />}
            />

            <Route
              path="announcements"
              element={<StudentAnnouncement />}
            />

            <Route
              path="material"
              element={<Materials />}
            />

            <Route path="exams"
              element={<StudentExams />}
            />

            <Route path="exam/:id"
              element={<AttemptExam />}
            />

            <Route path="examination-dashboard" element={<StudentExaminationDashboard />} />
            <Route path="exam-timetable" element={<StudentExamTimetable />} />
            <Route path="classroom-allocation" element={<StudentClassroomAllocation />} />
            <Route path="roll-number-sheets" element={<StudentRollNumberSheets />} />
            <Route path="exam-notices" element={<StudentExamNotices />} />
            <Route path="exam-circulars" element={<StudentExamCirculars />} />
            <Route path="download-center" element={<DownloadCenterView />} />

            <Route path="results"
              element={<StudentResults />}
            />

            <Route
              path="feedback"
              element={<StudentFeedback />}
            />

            <Route
              path="profile"
              element={<StudentProfile />}
            />

            <Route
              path="submit/:id"
              element={<SubmitAssignment />}
            />

            <Route
              path="*"
              element={
                <ProtectedRoute role="student">
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />

          </Route>

          {/* Admission Officer Routes */}

          <Route
            path="/admission"
            element={
              <ProtectedRoute role="admission_officer">
                <AdmissionOfficerDashboard />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdmissionStatsDashboard />} />
            <Route path="dashboard" element={<AdmissionStatsDashboard />} />
            <Route path="enquiries" element={<EnquiryDashboard />} />
            <Route path="forms" element={<AdmissionFormsReview />} />
            <Route path="analytics" element={<AdmissionAnalytics />} />
          </Route>

          {/* Parent Portal Routes */}

          <Route
            path="/parent"
            element={
              <ProtectedRoute role="parent">
                <ParentDashboard />
              </ProtectedRoute>
            }
          >
            <Route index element={<ParentHome />} />
            <Route path="dashboard" element={<ParentHome />} />
          </Route>

          {/* Library Routes — accessible to Admin, Librarian, Faculty, Student */}

          <Route
            path="/library"
            element={
              <ProtectedRoute role={["admin", "librarian", "faculty", "student"]}>
                <LibraryDashboard />
              </ProtectedRoute>
            }
          >
            <Route index element={<LibraryStatsDashboard />} />
            <Route path="dashboard" element={<LibraryStatsDashboard />} />
            <Route path="books" element={<Books />} />
            <Route
              path="categories"
              element={
                <ProtectedRoute role={["librarian"]}>
                  <Categories />
                </ProtectedRoute>
              }
            />
            <Route
              path="authors"
              element={
                <ProtectedRoute role={["librarian"]}>
                  <Authors />
                </ProtectedRoute>
              }
            />
            <Route
              path="publishers"
              element={
                <ProtectedRoute role={["librarian"]}>
                  <Publishers />
                </ProtectedRoute>
              }
            />
            <Route
              path="settings"
              element={
                <ProtectedRoute role={["admin", "librarian"]}>
                  <LibrarySettings />
                </ProtectedRoute>
              }
            />

            <Route
              path="issue"
              element={
                <ProtectedRoute role={["librarian"]}>
                  <IssueBook />
                </ProtectedRoute>
              }
            />
            <Route
              path="return"
              element={
                <ProtectedRoute role={["librarian"]}>
                  <ReturnBook />
                </ProtectedRoute>
              }
            />
            <Route
              path="my-books"
              element={
                <ProtectedRoute role={["student", "faculty"]}>
                  <MyIssuedBooks />
                </ProtectedRoute>
              }
            />
            <Route
              path="reservations"
              element={
                <ProtectedRoute role={["student", "faculty"]}>
                  <MyReservations />
                </ProtectedRoute>
              }
            />

            <Route
              path="favorites"
              element={
                <ProtectedRoute role={["admin", "librarian", "faculty", "student"]}>
                  <MyFavorites />
                </ProtectedRoute>
              }
            />
          </Route>

        </Routes>
      </div >

      {/* Footer */}
      {!hideLayout && <Footer />}
    </>
  );
}

export default App;