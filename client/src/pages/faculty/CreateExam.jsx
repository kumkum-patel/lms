import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { FaPlus, FaTrash, FaFilePdf, FaUpload } from "react-icons/fa";

const API = "http://localhost:5000/api/exam";
const SUBJECT_ASSIGN = "http://localhost:5000/api/subject-assign";

export default function CreateExam() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [assignedSubjects, setAssignedSubjects] = useState([]);

  const facultyId = localStorage.getItem("facultyId") || "";
  const token = localStorage.getItem("token") || "";
  const headers = { Authorization: `Bearer ${token}` };
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const facultyName = JSON.parse(localStorage.getItem("faculty") || "{}")?.name || user?.name || "";

  const [form, setForm] = useState({
    title: "",
    description: "",
    subject: "",
    course: "",
    year: "",
    semester: "",
    examType: "MCQ",
    startTime: "",
    endTime: "",
    duration: 60,
    totalMarks: 0,     // recomputed live from questions — see totalMarksFromQuestions
    passingMarks: 0,     // faculty must set this after adding questions
    instructions: "",
  });

  const [questions, setQuestions] = useState([
    { question: "", options: ["", "", "", ""], correctAnswer: "", marks: 1 },
  ]);

  // ── PDF import state ──────────────────────────────────────
  const fileInputRef = useRef(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [parseErrors, setParseErrors] = useState([]);
  const [parseMsg, setParseMsg] = useState("");
  const [importMode, setImportMode] = useState(null); // null | "pdf" | "manual"

  useEffect(() => { fetchAssignedSubjects(); }, []);

  const fetchAssignedSubjects = async () => {
    if (!facultyId) return;
    try {
      const res = await axios.get(`${SUBJECT_ASSIGN}/faculty/${facultyId}`, { headers });
      setAssignedSubjects(res.data.assignments || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));

    if (name === "subject") {
      const match = assignedSubjects.find(
        (a) => (a.subjectId?.name || a.subjectName) === value
      );
      if (match) {
        setForm((prev) => ({
          ...prev,
          subject: value,
          course: match.course || "",
          year: match.year || "",
          semester: match.semester || "",
        }));
      }
    }
  };

  // ── PDF upload + auto-fill ────────────────────────────────
  const handlePdfSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      alert("Please select a PDF file");
      return;
    }
    setPdfFile(file);
    setParseErrors([]);
    setParseMsg("");
  };

  const handlePdfUpload = async () => {
    if (!pdfFile) { alert("Choose a PDF first"); return; }
    setParsing(true);
    setParseErrors([]);
    setParseMsg("");

    try {
      const fd = new FormData();
      fd.append("pdf", pdfFile);

      const res = await axios.post(`${API}/parse-pdf`, fd, {
        headers: { ...headers, "Content-Type": "multipart/form-data" },
      });

      const { questions: parsed, errors, totalDetected, totalMarks } = res.data;

      // Map into the same shape the manual builder uses,
      // padding options to at least 4 slots for consistent UI
      const mapped = parsed.map((q) => ({
        question: q.question,
        options: [...q.options, "", "", "", ""].slice(0, Math.max(4, q.options.length)),
        correctAnswer: q.correctAnswer,
        marks: q.marks || 1,
      }));

      setQuestions(mapped);
      setForm((prev) => ({ ...prev, totalMarks }));
      setParseErrors(errors || []);
      setParseMsg(`✅ ${totalDetected} question${totalDetected > 1 ? "s" : ""} imported — review below before saving.`);
      setImportMode("pdf");

    } catch (err) {
      const msg = err.response?.data?.message || "Failed to parse PDF";
      setParseErrors([msg]);
      if (err.response?.data?.rawTextPreview) {
        setParseErrors((prev) => [...prev, `Detected text preview: "${err.response.data.rawTextPreview.slice(0, 200)}..."`]);
      }
    } finally {
      setParsing(false);
    }
  };

  const startManualEntry = () => {
    setImportMode("manual");
    setQuestions([{ question: "", options: ["", "", "", ""], correctAnswer: "", marks: 1 }]);
    setParseErrors([]);
    setParseMsg("");
  };

  // ── Question helpers (shared by both manual + PDF-reviewed questions) ──
  const addQuestion = () => {
    setQuestions([...questions, { question: "", options: ["", "", "", ""], correctAnswer: "", marks: 1 }]);
  };

  const removeQuestion = (i) => {
    if (questions.length === 1) return;
    setQuestions(questions.filter((_, idx) => idx !== i));
  };

  const updateQuestion = (i, field, value) => {
    setQuestions(questions.map((q, idx) =>
      idx !== i ? q : { ...q, [field]: value }
    ));
  };

  const updateOption = (qi, oi, value) => {
    setQuestions(questions.map((q, idx) =>
      idx !== qi ? q : {
        ...q,
        options: q.options.map((o, oidx) => oidx === oi ? value : o),
      }
    ));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question.trim()) { alert(`Question ${i + 1} is empty`); return; }
      if (form.examType === "MCQ") {
        const filled = q.options.filter((o) => o.trim());
        if (filled.length < 2) { alert(`Question ${i + 1} needs at least 2 options`); return; }
        if (!q.correctAnswer) { alert(`Select correct answer for Question ${i + 1}`); return; }
      }
    }

    // Guard against an impossible passing threshold before hitting the server
    if (Number(form.passingMarks) > totalMarksFromQuestions) {
      alert(
        `Passing marks (${form.passingMarks}) can't exceed the total marks from your questions (${totalMarksFromQuestions}). Please adjust one of them.`
      );
      return;
    }

    setSaving(true);
    try {
      await axios.post(API + "/create", {
        ...form,
        totalMarks: totalMarksFromQuestions,   // send the REAL total, not the stale form default
        facultyName,
        questions: questions.map((q) => ({
          question: q.question.trim(),
          options: q.options.map((o) => o.trim()).filter((o) => o),
          correctAnswer: (q.correctAnswer || "").trim(),
          marks: Number(q.marks) || 1,
        })),
      }, { headers });

      alert("Exam created successfully ✅");
      navigate("/faculty/exams");
    } catch (err) {
      alert(err.response?.data?.message || "Error creating exam");
    } finally {
      setSaving(false);
    }
  };

  const assignedSubjectNames = assignedSubjects.map(
    (a) => a.subjectId?.name || a.subjectName
  ).filter(Boolean);

  const totalMarksFromQuestions = questions.reduce((s, q) => s + (Number(q.marks) || 1), 0);

  return (
    <div style={{ background: "#f5f7fb", minHeight: "100vh", paddingTop: "30px" }}>
      <div className="container" style={{ maxWidth: "900px" }}>

        <button
          className="btn mb-4"
          style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)", color: "white", borderRadius: "12px", padding: "10px 18px" }}
          onClick={() => navigate("/faculty/exams")}
        >
          ← Back to Exams
        </button>

        <div className="card shadow border-0 p-4" style={{ borderRadius: "18px" }}>
          <h4 className="fw-bold mb-1">Create Exam</h4>
          <p className="text-muted mb-4">Build an exam for your assigned subjects</p>

          <form onSubmit={handleSubmit}>

            {/* ── Basic Info ── */}
            <div className="row g-3 mb-4">
              <div className="col-12">
                <label className="form-label fw-semibold">Exam Title</label>
                <input name="title" type="text" className="form-control" placeholder="e.g. Unit 1 MCQ Test" value={form.title} onChange={handleFormChange} required />
              </div>

              <div className="col-12">
                <label className="form-label fw-semibold">Instructions <span className="text-muted fw-normal">(optional)</span></label>
                <textarea name="instructions" className="form-control" rows={2} placeholder="e.g. Each question carries 1 mark. No negative marking." value={form.instructions} onChange={handleFormChange} />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">
                  Subject
                  <span className="badge bg-primary ms-2" style={{ fontSize: "10px" }}>Your subjects</span>
                </label>
                <select name="subject" className="form-select" value={form.subject} onChange={handleFormChange} required>
                  <option value="">Select Subject</option>
                  {assignedSubjectNames.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Course</label>
                <input name="course" type="text" className="form-control" value={form.course} onChange={handleFormChange} placeholder="Auto-filled" readOnly={!!form.course} required />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Exam Type</label>
                <select name="examType" className="form-select" value={form.examType} onChange={handleFormChange}>
                  <option value="MCQ">MCQ</option>
                  <option value="Theory">Theory</option>
                  <option value="Mixed">Mixed</option>
                </select>
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold">Year</label>
                <input name="year" type="text" className="form-control" value={form.year} onChange={handleFormChange} placeholder="e.g. First Year" />
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold">Semester</label>
                <input name="semester" type="text" className="form-control" value={form.semester} onChange={handleFormChange} placeholder="e.g. Semester 1" />
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold">Duration (minutes)</label>
                <input name="duration" type="number" className="form-control" value={form.duration} onChange={handleFormChange} min={5} required />
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold">Passing Marks</label>
                <input name="passingMarks" type="number" className="form-control" value={form.passingMarks} onChange={handleFormChange} min={0} required />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold">Start Time</label>
                <input name="startTime" type="datetime-local" className="form-control" value={form.startTime} onChange={handleFormChange} required />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold">End Time (Deadline)</label>
                <input name="endTime" type="datetime-local" className="form-control" value={form.endTime} onChange={handleFormChange} required />
              </div>
            </div>

            {/* ── PDF Auto-fill section ── */}
            {importMode === null && (
              <div className="mb-4 p-4 rounded text-center" style={{ background: "#ede9fe", border: "2px dashed #a5b4fc" }}>
                <FaFilePdf size={32} color="#6366f1" className="mb-2" />
                <h6 className="fw-bold mb-1">Add Questions</h6>
                <p className="text-muted mb-3" style={{ fontSize: "13px" }}>
                  Upload a PDF and questions will be auto-extracted, or build them manually below
                </p>
                <div className="d-flex gap-2 justify-content-center flex-wrap">
                  <button type="button" className="btn btn-primary" onClick={() => fileInputRef.current?.click()}>
                    <FaUpload className="me-2" /> Upload Question PDF
                  </button>
                  <button type="button" className="btn btn-outline-secondary" onClick={startManualEntry}>
                    ✍️ Enter Questions Manually
                  </button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf"
                  style={{ display: "none" }}
                  onChange={(e) => { handlePdfSelect(e); }}
                />
                <p className="text-muted mt-3 mb-0" style={{ fontSize: "11px" }}>
                  Required PDF format: <code>Q1. question text / A) opt / B) opt / Answer: A / Marks: 1</code>
                </p>
              </div>
            )}

            {/* PDF selected, waiting to parse */}
            {pdfFile && importMode === null && (
              <div className="mb-4 p-3 rounded d-flex justify-content-between align-items-center" style={{ background: "#f0f9ff", border: "1px solid #bae6fd" }}>
                <span style={{ fontSize: "13px" }}>📄 {pdfFile.name} ({(pdfFile.size / 1024).toFixed(1)} KB)</span>
                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-sm btn-success" onClick={handlePdfUpload} disabled={parsing}>
                    {parsing ? <><span className="spinner-border spinner-border-sm me-1" />Extracting...</> : "Extract Questions"}
                  </button>
                  <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setPdfFile(null)}>
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Parse result message + warnings */}
            {parseMsg && (
              <div className="alert alert-success" style={{ fontSize: "13px" }}>{parseMsg}</div>
            )}
            {parseErrors.length > 0 && (
              <div className="alert alert-warning" style={{ fontSize: "13px" }}>
                <strong>⚠️ Review needed:</strong>
                <ul className="mb-0 mt-1">
                  {parseErrors.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              </div>
            )}

            {/* Switch back to upload a different PDF */}
            {importMode === "pdf" && (
              <div className="d-flex justify-content-between align-items-center mb-3">
                <span className="badge bg-info text-dark">📄 Imported from PDF — edit anything below before saving</span>
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { setImportMode(null); setPdfFile(null); setParseMsg(""); setParseErrors([]); }}>
                  Upload Different PDF
                </button>
              </div>
            )}

            {/* ── Questions builder (shown once a mode is chosen) ── */}
            {importMode !== null && (
              <>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0">
                    Questions ({questions.length})
                    <span className="badge bg-secondary ms-2">{totalMarksFromQuestions} total marks</span>
                  </h6>
                  <button type="button" className="btn btn-sm btn-outline-primary" onClick={addQuestion}>
                    <FaPlus className="me-1" /> Add Question
                  </button>
                </div>

                {questions.map((q, i) => (
                  <div key={i} className="card border p-3 mb-3" style={{ borderRadius: "12px" }}>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-semibold" style={{ fontSize: "13px", color: "#6366f1" }}>
                        Q{i + 1}
                      </span>
                      <div className="d-flex align-items-center gap-2">
                        <label className="mb-0" style={{ fontSize: "12px" }}>Marks:</label>
                        <input
                          type="number"
                          className="form-control form-control-sm"
                          style={{ width: "60px" }}
                          value={q.marks}
                          onChange={(e) => updateQuestion(i, "marks", e.target.value)}
                          min={1}
                        />
                        {questions.length > 1 && (
                          <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeQuestion(i)}>
                            <FaTrash size={11} />
                          </button>
                        )}
                      </div>
                    </div>

                    <input
                      type="text"
                      className="form-control mb-3"
                      placeholder={`Enter question ${i + 1}...`}
                      value={q.question}
                      onChange={(e) => updateQuestion(i, "question", e.target.value)}
                      required
                    />

                    {form.examType !== "Theory" && (
                      <>
                        <label className="form-label fw-semibold" style={{ fontSize: "13px" }}>
                          Options <span className="text-muted fw-normal">(mark correct one)</span>
                        </label>
                        <div className="row g-2">
                          {q.options.map((opt, oi) => (
                            <div className="col-md-6" key={oi}>
                              <div className="input-group">
                                <div className="input-group-text">
                                  <input
                                    type="radio"
                                    name={`correct-${i}`}
                                    checked={q.correctAnswer === opt && opt !== ""}
                                    onChange={() => opt && updateQuestion(i, "correctAnswer", opt)}
                                    title="Mark as correct answer"
                                  />
                                </div>
                                <input
                                  type="text"
                                  className={`form-control ${q.correctAnswer === opt && opt ? "border-success" : ""}`}
                                  placeholder={`Option ${oi + 1}`}
                                  value={opt}
                                  onChange={(e) => {
                                    updateOption(i, oi, e.target.value);
                                    if (q.correctAnswer === opt) {
                                      updateQuestion(i, "correctAnswer", e.target.value);
                                    }
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                        {q.correctAnswer && (
                          <div className="mt-2 text-success" style={{ fontSize: "12px" }}>
                            ✅ Correct answer: <strong>{q.correctAnswer}</strong>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ))}

                <button
                  type="submit"
                  className="btn w-100 fw-bold text-white mt-3"
                  style={{ background: "linear-gradient(135deg,#4f46e5,#9333ea)", padding: "14px", borderRadius: "12px", fontSize: "16px" }}
                  disabled={saving}
                >
                  {saving ? <><span className="spinner-border spinner-border-sm me-2" />Creating...</> : "📝 Create Exam"}
                </button>
              </>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
