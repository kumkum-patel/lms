import React, { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost:5000/api/feedback";

export default function FacultyFeedback() {
  const [forms,       setForms]       = useState([]);
  const [myResponses, setMyResponses] = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [activeForm,  setActiveForm]  = useState(null);
  const [answers,     setAnswers]     = useState({});
  const [submitting,  setSubmitting]  = useState(false);
  const [successMsg,  setSuccessMsg]  = useState("");
  const [tab,         setTab]         = useState("active");

  const facultyName =
    JSON.parse(localStorage.getItem("faculty") || "{}")?.name ||
    JSON.parse(localStorage.getItem("user")    || "{}")?.name ||
    "";

  useEffect(() => {
    fetchForms();
    fetchMyResponses();
  }, []);

  const fetchForms = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/active?role=faculty`);
      setForms(res.data.forms || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyResponses = async () => {
    try {
      const res = await axios.get(
        `${API}/myresponses?submittedBy=${encodeURIComponent(facultyName)}`
      );
      setMyResponses(res.data.responses || []);
    } catch (err) {
      console.error(err);
    }
  };

  const hasSubmitted = (formId) =>
    myResponses.some((r) => r.formId?._id === formId || r.formId === formId);

  const openForm = (form) => {
    setActiveForm(form);
    const init = {};
    form.questions.forEach((q) => { init[q._id] = ""; });
    setAnswers(init);
    setSuccessMsg("");
  };

  // ── answer stored as primitive (Number for rating, String for others) ──
  const handleAnswer = (qId, value) => {
    setAnswers((prev) => ({ ...prev, [qId]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // ✅ Each answer is a flat object — answer field is a primitive
      const formattedAnswers = activeForm.questions.map((q) => ({
        questionId: String(q._id),
        question:   String(q.question),
        type:       String(q.type),
        answer:     answers[q._id] !== undefined && answers[q._id] !== ""
                      ? answers[q._id]
                      : q.type === "rating" ? 0 : "",
      }));

      await axios.post(
        `${API}/submit`,
        {
          formId:      activeForm._id,
          submittedBy: facultyName,
          role:        "faculty",
          answers:     formattedAnswers,
        },
        { headers: { "Content-Type": "application/json" } }
      );

      setSuccessMsg("✅ Feedback submitted successfully! Thank you.");
      setActiveForm(null);
      fetchMyResponses();
    } catch (err) {
      alert(err.response?.data?.message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  const daysLeft = (endDate) => {
    const diff = new Date(endDate) - new Date();
    const days = Math.ceil(diff / 86400000);
    return days > 0 ? `${days} day${days > 1 ? "s" : ""} left` : "Expires today";
  };

  // ── Active form fill UI ───────────────────────────────────
  if (activeForm) {
    return (
      <div style={{ background: "#f5f7fb", minHeight: "100vh", paddingTop: "30px" }}>
        <div className="container" style={{ maxWidth: "750px" }}>

          <button
            className="btn mb-4"
            style={{
              background:   "linear-gradient(135deg,#6366f1,#8b5cf6)",
              color:        "white",
              borderRadius: "12px",
              padding:      "10px 18px",
            }}
            onClick={() => setActiveForm(null)}
          >
            ← Back
          </button>

          <div className="card shadow border-0 p-4" style={{ borderRadius: "18px" }}>
            <h4 className="fw-bold mb-1">{activeForm.title}</h4>
            {activeForm.description && (
              <p className="text-muted mb-3">{activeForm.description}</p>
            )}

            <div className="d-flex gap-2 mb-4 flex-wrap">
              {activeForm.academicYear && (
                <span className="badge bg-primary">{activeForm.academicYear}</span>
              )}
              {activeForm.semester && (
                <span className="badge bg-info text-white">{activeForm.semester}</span>
              )}
              <span className="badge bg-warning text-dark">
                ⏰ {daysLeft(activeForm.endDate)}
              </span>
            </div>

            <form onSubmit={handleSubmit}>
              {activeForm.questions.map((q, i) => (
                <div
                  key={q._id}
                  className="mb-4 p-3 rounded"
                  style={{ background: "#f9fafb" }}
                >
                  <p className="fw-semibold mb-2">
                    {i + 1}. {q.question}
                    {q.required && <span className="text-danger ms-1">*</span>}
                  </p>

                  {/* ── Rating ── */}
                  {q.type === "rating" && (
                    <div className="d-flex gap-2 align-items-center">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => handleAnswer(q._id, Number(n))}  // ✅ Number
                          style={{
                            fontSize:   "28px",
                            background: "none",
                            border:     "none",
                            cursor:     "pointer",
                            color:      Number(answers[q._id]) >= n ? "#f59e0b" : "#d1d5db",
                            transition: "color 0.1s",
                          }}
                        >
                          ★
                        </button>
                      ))}
                      {answers[q._id] !== "" && answers[q._id] !== undefined && (
                        <span className="fw-bold ms-2">{answers[q._id]}/5</span>
                      )}
                    </div>
                  )}

                  {/* ── MCQ ── */}
                  {q.type === "mcq" && (
                    <div className="d-flex flex-column gap-2">
                      {(q.options || []).map((opt) => (
                        <label
                          key={opt}
                          className="d-flex align-items-center gap-2"
                          style={{ cursor: "pointer" }}
                        >
                          <input
                            type="radio"
                            name={q._id}
                            value={opt}
                            checked={answers[q._id] === opt}
                            onChange={() => handleAnswer(q._id, String(opt))} // ✅ String
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {/* ── Text ── */}
                  {q.type === "text" && (
                    <textarea
                      className="form-control"
                      rows={3}
                      placeholder="Your answer..."
                      value={answers[q._id] || ""}
                      onChange={(e) => handleAnswer(q._id, String(e.target.value))} // ✅ String
                    />
                  )}
                </div>
              ))}

              <button
                type="submit"
                className="btn w-100 fw-bold text-white mt-2"
                style={{
                  background:   "linear-gradient(135deg,#4f46e5,#9333ea)",
                  padding:      "14px",
                  borderRadius: "12px",
                }}
                disabled={submitting}
              >
                {submitting ? (
                  <><span className="spinner-border spinner-border-sm me-2" />Submitting...</>
                ) : (
                  "Submit Feedback"
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // ── Main list view ────────────────────────────────────────
  return (
    <div className="container-fluid py-4 px-4" style={{ maxWidth: "900px" }}>

      <h3 className="fw-bold mb-1">💬 Feedback</h3>
      <p className="text-muted mb-4">
        Share your feedback about students, syllabus, and classroom requirements
      </p>

      {successMsg && (
        <div className="alert alert-success fw-semibold">{successMsg}</div>
      )}

      {/* Tabs */}
      <ul className="nav nav-tabs mb-4">
        {[
          { key: "active",  label: "📋 Active Forms" },
          { key: "history", label: `✅ My Submissions (${myResponses.length})` },
        ].map((t) => (
          <li className="nav-item" key={t.key}>
            <button
              className={`nav-link ${tab === t.key ? "active fw-semibold" : ""}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          </li>
        ))}
      </ul>

      {/* ── ACTIVE FORMS ── */}
      {tab === "active" && (
        <>
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" />
            </div>
          ) : forms.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <div style={{ fontSize: "48px" }}>💬</div>
              <p className="mt-3">No active feedback forms at the moment</p>
            </div>
          ) : (
            forms.map((f) => {
              const submitted = hasSubmitted(f._id);
              return (
                <div
                  className="card shadow-sm p-4 mb-3"
                  key={f._id}
                  style={{
                    borderRadius: "16px",
                    borderLeft:   submitted ? "4px solid #22c55e" : "4px solid #06b6d4",
                  }}
                >
                  <div className="d-flex justify-content-between align-items-start">
                    <div style={{ flex: 1 }}>
                      <h5 className="fw-bold mb-1">{f.title}</h5>
                      {f.description && (
                        <p className="text-muted mb-2" style={{ fontSize: "13px" }}>
                          {f.description}
                        </p>
                      )}
                      <div className="d-flex gap-3 flex-wrap" style={{ fontSize: "13px" }}>
                        <span>❓ {f.questions?.length || 0} questions</span>
                        <span>⏰ Ends: {new Date(f.endDate).toLocaleDateString()}</span>
                        <span style={{ color: "#06b6d4", fontWeight: 600 }}>
                          {daysLeft(f.endDate)}
                        </span>
                        {f.academicYear && <span>🎓 {f.academicYear}</span>}
                        {f.semester     && <span>📚 {f.semester}</span>}
                      </div>
                    </div>
                    <div className="ms-3">
                      {submitted ? (
                        <span className="badge bg-success p-2">✅ Submitted</span>
                      ) : (
                        <button
                          className="btn btn-sm"
                          style={{
                            background:   "linear-gradient(90deg,#06b6d4,#6366f1)",
                            color:        "white",
                            borderRadius: "20px",
                          }}
                          onClick={() => openForm(f)}
                        >
                          Fill Feedback →
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </>
      )}

      {/* ── MY SUBMISSIONS ── */}
      {tab === "history" && (
        <>
          {myResponses.length === 0 ? (
            <p className="text-center text-muted py-5">No submissions yet</p>
          ) : (
            myResponses.map((r) => (
              <div
                className="card shadow-sm p-4 mb-3"
                key={r._id}
                style={{ borderRadius: "16px" }}
              >
                <div className="d-flex justify-content-between">
                  <div>
                    <h6 className="fw-bold mb-1">
                      {r.formId?.title || "Feedback Form"}
                    </h6>
                    <p className="text-muted mb-0" style={{ fontSize: "13px" }}>
                      Submitted on {new Date(r.submittedAt).toLocaleString()}
                    </p>
                    <div className="mt-1 d-flex gap-2">
                      {r.formId?.academicYear && (
                        <span className="badge bg-light text-dark border">
                          {r.formId.academicYear}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="badge bg-success align-self-start">✅ Submitted</span>
                </div>
              </div>
            ))
          )}
        </>
      )}
    </div>
  );
}