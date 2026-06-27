import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaCalendarAlt, FaPaperPlane, FaWhatsapp, FaExclamationTriangle } from "react-icons/fa";
import "../admin/style/dashboard.css";

const API = "http://localhost:5000/api";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

function SchedulePTM() {
  const [myClasses, setMyClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [students, setStudents] = useState([]);

  const [title, setTitle] = useState("Parent-Teacher Meeting");
  const [agenda, setAgenda] = useState("");
  const [meetingDate, setMeetingDate] = useState("");
  const [meetingTime, setMeetingTime] = useState("");
  const [location, setLocation] = useState("College Campus");

  const [scheduling, setScheduling] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [pastPTMs, setPastPTMs] = useState([]);
  const [sendingAlerts, setSendingAlerts] = useState(false);

  // ── Message Parent ────────────────────────────────────────────
  const [messageStudent, setMessageStudent] = useState("");
  const [messageSubject, setMessageSubject] = useState("");
  const [messageBody, setMessageBody] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);

  useEffect(() => {
    const fetchMyClasses = async () => {
      try {
        const res = await axios.get(`${API}/classes/my-classes`, authHeader());
        if (res.data.success) setMyClasses(res.data.classes);
      } catch (err) {
        toast.error("Failed to load your classes");
      }
    };
    fetchMyClasses();
  }, []);

  useEffect(() => {
    const fetchStudentsAndPTMs = async () => {
      setStudents([]);
      setPastPTMs([]);
      if (!selectedClass) return;
      try {
        const [studentsRes, ptmsRes] = await Promise.all([
          axios.get(`${API}/students/filter`, { ...authHeader(), params: { classRef: selectedClass } }),
          axios.get(`${API}/ptm/class/${selectedClass}`, authHeader()),
        ]);
        setStudents(studentsRes.data.students || []);
        setPastPTMs(ptmsRes.data.ptms || []);
      } catch (err) {
        toast.error("Failed to load class data");
      }
    };
    fetchStudentsAndPTMs();
  }, [selectedClass]);

  const studentsWithoutParentEmail = students.filter((s) => !s.parent?.email).length;

  const handleSchedule = async (e) => {
    e.preventDefault();
    if (!selectedClass || !agenda.trim() || !meetingDate || !meetingTime) {
      toast.error("Fill in all required fields");
      return;
    }

    setScheduling(true);
    setLastResult(null);
    try {
      const res = await axios.post(
        `${API}/ptm`,
        { classId: selectedClass, title, agenda, meetingDate, meetingTime, location },
        authHeader()
      );
      setLastResult(res.data.ptm);
      toast.success(res.data.message);
      setAgenda("");
      // Refresh the past PTMs list
      const ptmsRes = await axios.get(`${API}/ptm/class/${selectedClass}`, authHeader());
      setPastPTMs(ptmsRes.data.ptms || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to schedule PTM");
    } finally {
      setScheduling(false);
    }
  };

  const handleWhatsAppReminder = (notif) => {
    const student = students.find((s) => s._id === notif.student);
    if (!student?.parent?.contact) {
      toast.error("No parent phone number on file for this student");
      return;
    }
    const message = encodeURIComponent(
      `Reminder: Parent-Teacher Meeting for ${student.userId?.name || "your child"} is scheduled. Please check your email for details.`
    );
    window.open(`https://wa.me/91${student.parent.contact}?text=${message}`, "_blank");
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageStudent || !messageBody.trim()) {
      toast.error("Select a student and write a message first");
      return;
    }
    setSendingMessage(true);
    try {
      await axios.post(
        `${API}/teacher-messages`,
        { studentId: messageStudent, subject: messageSubject, message: messageBody },
        authHeader()
      );
      toast.success("Message sent to parent");
      setMessageBody("");
      setMessageSubject("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send message");
    } finally {
      setSendingMessage(false);
    }
  };

  const handleSendAttendanceAlerts = async () => {
    if (!selectedClass) return;
    setSendingAlerts(true);
    try {
      const res = await axios.post(`${API}/notifications/attendance-shortage`, { classId: selectedClass }, authHeader());
      toast.success(res.data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send attendance alerts");
    } finally {
      setSendingAlerts(false);
    }
  };

  return (
    <div className="dashboard-container">
      <div className="mb-4">
        <h2 className="fw-bold">Parent-Teacher Meetings</h2>
        <p className="text-muted">Schedule a PTM and automatically notify every parent in the class</p>
      </div>

      <div className="card custom-card p-4 mb-4">
        <form onSubmit={handleSchedule}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label fw-medium small">Class</label>
              <select className="form-select" value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
                <option value="">Select a class</option>
                {myClasses.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
              {selectedClass && studentsWithoutParentEmail > 0 && (
                <div className="form-text text-warning">
                  <FaExclamationTriangle className="me-1" />
                  {studentsWithoutParentEmail} student(s) have no parent email on file — they won't be notified.
                </div>
              )}
            </div>

            <div className="col-md-6">
              <label className="form-label fw-medium small">Title</label>
              <input type="text" className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>

            <div className="col-md-4">
              <label className="form-label fw-medium small">Date</label>
              <input type="date" className="form-control" value={meetingDate} onChange={(e) => setMeetingDate(e.target.value)} />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-medium small">Time</label>
              <input type="time" className="form-control" value={meetingTime} onChange={(e) => setMeetingTime(e.target.value)} />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-medium small">Location</label>
              <input type="text" className="form-control" value={location} onChange={(e) => setLocation(e.target.value)} />
            </div>

            <div className="col-12">
              <label className="form-label fw-medium small">Agenda</label>
              <textarea
                className="form-control"
                rows="3"
                value={agenda}
                onChange={(e) => setAgenda(e.target.value)}
                placeholder="e.g. Discuss mid-semester progress and upcoming exams"
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn text-white mt-4"
            style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "10px" }}
            disabled={scheduling || !selectedClass}
          >
            <FaCalendarAlt className="me-2" />
            {scheduling ? "Scheduling & Notifying..." : "Schedule PTM & Notify Parents"}
          </button>
        </form>
      </div>

      {/* LAST RESULT — per-student notification status */}
      {lastResult && (
        <div className="card custom-card p-4 mb-4">
          <h5 className="fw-bold mb-3">Notification Status</h5>
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0">
              <thead>
                <tr><th>Student</th><th>Parent Email</th><th>Status</th><th>WhatsApp Reminder</th></tr>
              </thead>
              <tbody>
                {lastResult.notifications.map((n, idx) => {
                  const student = students.find((s) => s._id === n.student);
                  return (
                    <tr key={idx}>
                      <td className="small">{student?.userId?.name || "-"}</td>
                      <td className="small">{n.parentEmail || <span className="text-muted">Not on file</span>}</td>
                      <td>
                        {n.parentEmail ? (
                          n.emailSent ? (
                            <span className="status-badge status-approved">Sent</span>
                          ) : (
                            <span className="status-badge status-rejected">Failed</span>
                          )
                        ) : (
                          <span className="status-badge status-new">N/A</span>
                        )}
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-outline-success"
                          onClick={() => handleWhatsAppReminder(n)}
                        >
                          <FaWhatsapp className="me-1" /> Remind
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EMAIL AUTOMATION — attendance shortage alerts */}
      {selectedClass && (
        <div className="card custom-card p-4 mb-4">
          <h5 className="fw-bold mb-2">Email Automation</h5>
          <p className="text-muted small mb-3">
            Send attendance shortage alerts to parents of students below 75% attendance in this class.
          </p>
          <button
            className="btn btn-sm text-white"
            style={{ background: "#d97706", borderRadius: "8px" }}
            disabled={sendingAlerts}
            onClick={handleSendAttendanceAlerts}
          >
            <FaPaperPlane className="me-2" />
            {sendingAlerts ? "Sending..." : "Send Attendance Shortage Alerts"}
          </button>
        </div>
      )}

      {/* MESSAGE PARENT — appears on the parent dashboard's "Teacher Messages" */}
      {selectedClass && students.length > 0 && (
        <div className="card custom-card p-4 mb-4">
          <h5 className="fw-bold mb-2">Message Parent</h5>
          <p className="text-muted small mb-3">
            Sends a direct note that appears on the parent's dashboard under Teacher Messages.
          </p>
          <form onSubmit={handleSendMessage}>
            <div className="row g-3">
              <div className="col-md-4">
                <select
                  className="form-select"
                  value={messageStudent}
                  onChange={(e) => setMessageStudent(e.target.value)}
                >
                  <option value="">Select student</option>
                  {students.map((s) => (
                    <option key={s._id} value={s._id}>{s.userId?.name || s.studentId}</option>
                  ))}
                </select>
              </div>
              <div className="col-md-8">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Subject (optional)"
                  value={messageSubject}
                  onChange={(e) => setMessageSubject(e.target.value)}
                />
              </div>
              <div className="col-12">
                <textarea
                  className="form-control"
                  rows="2"
                  placeholder="Write your message..."
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                />
              </div>
            </div>
            <button
              type="submit"
              className="btn btn-sm text-white mt-3"
              style={{ background: "#3b82f6", borderRadius: "8px" }}
              disabled={sendingMessage}
            >
              {sendingMessage ? "Sending..." : "Send Message"}
            </button>
          </form>
        </div>
      )}

      {/* PAST PTMs */}
      {pastPTMs.length > 0 && (
        <div className="card custom-card p-4">
          <h5 className="fw-bold mb-3">PTM History</h5>
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0">
              <thead>
                <tr><th>Date</th><th>Title</th><th>Agenda</th><th>Status</th></tr>
              </thead>
              <tbody>
                {pastPTMs.map((p) => (
                  <tr key={p._id}>
                    <td className="small">{new Date(p.meetingDate).toLocaleDateString()} {p.meetingTime}</td>
                    <td className="small">{p.title}</td>
                    <td className="small">{p.agenda}</td>
                    <td><span className="status-badge status-new">{p.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default SchedulePTM;
