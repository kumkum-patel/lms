import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaFilePdf, FaEnvelope, FaDownload, FaWhatsapp } from "react-icons/fa";
import "../admin/style/dashboard.css";

const API = "http://localhost:5000/api";
const SERVER_ORIGIN = "http://localhost:5000";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

function ReportCardGenerator() {
  const [myClasses, setMyClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState("");

  const [teacherRemarks, setTeacherRemarks] = useState("");
  const [hodRemarks, setHodRemarks] = useState("");
  const [rank, setRank] = useState("");

  const [generating, setGenerating] = useState(false);
  const [generatedCard, setGeneratedCard] = useState(null);
  const [emailing, setEmailing] = useState(false);
  const [whatsapping, setWhatsapping] = useState(false);
  const [waLink, setWaLink] = useState(null);

  useEffect(() => {
    const fetchMyClasses = async () => {
      try {
        const res = await axios.get(`${API}/classes/my-classes`, authHeader());
        if (res.data.success) setMyClasses(res.data.classes);
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to load your classes");
      }
    };
    fetchMyClasses();
  }, []);

  useEffect(() => {
    const fetchStudents = async () => {
      setStudents([]);
      setSelectedStudent("");
      if (!selectedClass) return;
      try {
        const res = await axios.get(`${API}/students/filter`, {
          ...authHeader(),
          params: { classRef: selectedClass },
        });
        setStudents(res.data.students || []);
      } catch (err) {
        toast.error("Failed to load students for this class");
      }
    };
    fetchStudents();
  }, [selectedClass]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!selectedClass || !selectedStudent) {
      toast.error("Select a class and a student first");
      return;
    }

    setGenerating(true);
    setGeneratedCard(null);
    setWaLink(null);
    try {
      const res = await axios.post(
        `${API}/report-cards/generate`,
        {
          studentId: selectedStudent,
          classId: selectedClass,
          teacherRemarks,
          hodRemarks,
          rank: rank || undefined,
        },
        authHeader()
      );
      setGeneratedCard(res.data.reportCard);
      toast.success("Report card generated successfully");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to generate report card");
    } finally {
      setGenerating(false);
    }
  };

  const handleEmail = async () => {
    if (!generatedCard) return;
    setEmailing(true);
    try {
      const res = await axios.post(`${API}/report-cards/${generatedCard._id}/email`, {}, authHeader());
      if (res.data.success) {
        toast.success(res.data.message);
      } else {
        toast.error(res.data.message);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send email");
    } finally {
      setEmailing(false);
    }
  };

  const handleWhatsApp = async () => {
    if (!generatedCard) return;
    setWhatsapping(true);
    setWaLink(null);
    try {
      const res = await axios.post(
        `${API}/report-cards/${generatedCard._id}/whatsapp`,
        {},
        authHeader()
      );
      if (res.data.success) {
        // Store the link — rendered as a real <a href> below so the
        // browser opens it natively (avoids the web.whatsapp.com redirect
        // that window.open() causes in older Chrome builds).
        setWaLink(res.data.waLink);
        toast.success("Click the green button below to open WhatsApp!");
      } else {
        toast.error(res.data.message);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to generate WhatsApp link");
    } finally {
      setWhatsapping(false);
    }
  };

  return (
    <div className="dashboard-container">
      <div className="mb-4">
        <h2 className="fw-bold">Generate Report Card</h2>
        <p className="text-muted">Select a student, add remarks, and generate their semester PDF report card</p>
      </div>

      <div className="card custom-card p-4 mb-4">
        <form onSubmit={handleGenerate}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label fw-medium small">Class</label>
              <select
                className="form-select"
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
              >
                <option value="">Select a class</option>
                {myClasses.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
              {myClasses.length === 0 && (
                <div className="form-text text-warning">
                  You are not assigned as Class Teacher for any class yet.
                </div>
              )}
            </div>

            <div className="col-md-6">
              <label className="form-label fw-medium small">Student</label>
              <select
                className="form-select"
                value={selectedStudent}
                onChange={(e) => setSelectedStudent(e.target.value)}
                disabled={!selectedClass}
              >
                <option value="">Select a student</option>
                {students.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.userId?.name || s.name || s.studentId} {s.studentId ? `(${s.studentId})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-4">
              <label className="form-label fw-medium small">Rank (optional)</label>
              <input
                type="number"
                min="1"
                className="form-control"
                value={rank}
                onChange={(e) => setRank(e.target.value)}
              />
            </div>

            <div className="col-md-4">
              <label className="form-label fw-medium small">Class Teacher Remarks</label>
              <textarea
                className="form-control"
                rows="2"
                value={teacherRemarks}
                onChange={(e) => setTeacherRemarks(e.target.value)}
                placeholder="e.g. Excellent performance this semester."
              />
            </div>

            <div className="col-md-4">
              <label className="form-label fw-medium small">HOD Remarks</label>
              <textarea
                className="form-control"
                rows="2"
                value={hodRemarks}
                onChange={(e) => setHodRemarks(e.target.value)}
                placeholder="e.g. Keep up the good work."
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn text-white mt-4"
            style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "10px" }}
            disabled={generating || !selectedStudent}
          >
            <FaFilePdf className="me-2" />
            {generating ? "Generating..." : "Generate Report Card"}
          </button>
        </form>
      </div>

      {generatedCard && (
        <div className="card custom-card p-4">
          <h5 className="fw-bold mb-3">Report Card Generated</h5>
          <p className="small text-muted mb-3">
            {generatedCard.studentName} — Overall: {generatedCard.overallPercentage}% (SGPA {generatedCard.sgpa})
          </p>
          <div className="d-flex gap-2 flex-wrap">
            <a
              href={`${SERVER_ORIGIN}${generatedCard.pdfPath}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm btn-outline-primary"
            >
              <FaDownload className="me-2" /> View / Download PDF
            </a>
            <button
              className="btn btn-sm text-white"
              style={{ background: "#16a34a", borderRadius: "8px" }}
              disabled={emailing}
              onClick={handleEmail}
            >
              <FaEnvelope className="me-2" />
              {emailing ? "Sending..." : "Email to Student & Parent"}
            </button>
            <button
              className="btn btn-sm text-white"
              style={{ background: "#25D366", borderRadius: "8px" }}
              disabled={whatsapping}
              onClick={handleWhatsApp}
              title="Generates a WhatsApp message with the report card link"
            >
              <FaWhatsapp className="me-2" />
              {whatsapping ? "Preparing..." : "Send via WhatsApp"}
            </button>

            {/* Once the link is ready, render a real <a> so the browser
                opens wa.me natively — avoids the web.whatsapp.com/send
                redirect that window.open() triggers in older Chrome. */}
            {waLink && (
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm text-white"
                style={{ background: "#128C7E", borderRadius: "8px" }}
              >
                <FaWhatsapp className="me-2" />
                Open WhatsApp &amp; Send to Parent ↗
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ReportCardGenerator;