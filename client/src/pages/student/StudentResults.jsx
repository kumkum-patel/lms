import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API = "http://localhost:5000/api/exam";

export default function StudentResults() {
  const navigate = useNavigate();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  const token       = localStorage.getItem("token") || "";
  const headers     = { Authorization: `Bearer ${token}` };
  const user        = JSON.parse(localStorage.getItem("user")    || "{}");
  const student     = JSON.parse(localStorage.getItem("student") || "{}");
  const studentName = student?.name || user?.name || "";

  useEffect(() => { fetchResults(); }, []);

  const fetchResults = async () => {
    if (!studentName) { setLoading(false); return; }
    setLoading(true);
    try {
      const res = await axios.get(
        `${API}/student/${encodeURIComponent(studentName)}/results`,
        { headers }
      );
      setResults(res.data.results || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const gradeColor = (grade) => {
    if (grade === "A+" || grade === "A") return "success";
    if (grade === "B") return "primary";
    if (grade === "C") return "warning";
    return "danger";
  };

  return (
    <div className="container-fluid py-4 px-4" style={{ maxWidth: "1000px" }}>
      <h3 className="fw-bold mb-1">📊 My Results</h3>
      <p className="text-muted mb-4">{results.length} exam{results.length !== 1 ? "s" : ""} completed</p>

      {loading ? (
        <div className="text-center py-5"><div className="spinner-border text-primary" /></div>
      ) : results.length === 0 ? (
        <div className="text-center py-5 text-muted">
          <div style={{ fontSize: "48px" }}>📭</div>
          <p className="mt-3">No results yet — take an exam first.</p>
          <button className="btn btn-primary mt-2" onClick={() => navigate("/student/exams")}>
            View Exams
          </button>
        </div>
      ) : (
        <div className="card shadow-sm" style={{ borderRadius: "16px", overflow: "hidden" }}>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead style={{ background: "#1e1b4b", color: "white" }}>
                <tr>
                  <th>Exam</th>
                  <th>Subject</th>
                  <th className="text-center">Score</th>
                  <th className="text-center">%</th>
                  <th className="text-center">Grade</th>
                  <th className="text-center">Result</th>
                  <th>Feedback</th>
                  <th className="text-center">Submitted</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r._id}>
                    <td className="fw-semibold">{r.examId?.title || "—"}</td>
                    <td>{r.examId?.subject || "—"}</td>
                    <td className="text-center"><strong>{r.score}</strong>/{r.totalMarks}</td>
                    <td className="text-center">{r.percentage}%</td>
                    <td className="text-center">
                      <span className={`badge bg-${gradeColor(r.grade)}`}>{r.grade}</span>
                    </td>
                    <td className="text-center">
                      <span className={`badge ${r.passed ? "bg-success" : "bg-danger"}`}>
                        {r.passed ? "Pass" : "Fail"}
                      </span>
                    </td>
                    <td style={{ fontSize: "13px" }}>{r.feedback || "—"}</td>
                    <td className="text-center" style={{ fontSize: "12px" }}>
                      {new Date(r.submittedAt).toLocaleDateString()}
                    </td>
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