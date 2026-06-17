import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API = "http://localhost:5000/api/assignments";

function CreateAssignment() {
  const navigate = useNavigate();
  const [saving,  setSaving]  = useState(false);
  const [form,    setForm]    = useState({
    course:         "",
    subject:        "",
    title:          "",
    description:    "",
    assignmentType: "Regular",
    startDate:      "",
    deadline:       "",
    totalMarks:     100,
  });
  const [file, setFile] = useState(null);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) { alert("Please upload a question PDF"); return; }
    setSaving(true);

    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append("questionPdf", file);

      await axios.post(API, fd);
      alert("Assignment created successfully ✅");
      navigate("/faculty/assignments");
    } catch (err) {
      alert(err.response?.data?.message || "Error creating assignment");
    } finally {
      setSaving(false);
    }
  };

  const courses = ["BCA","BBA","BBA (CA)","BCom (CA)","BSc (CS)","BSc (AI & ML)","MSc (CS)"];
  const types   = ["Regular","Mid-Term","End-Term","Quiz","Project"];

  return (
    <div style={{ background: "#f5f7fb", minHeight: "100vh", paddingTop: "30px" }}>
      <div className="container" style={{ maxWidth: "750px" }}>

        <button
          className="btn mb-4"
          style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)", color: "white", borderRadius: "12px", padding: "10px 18px" }}
          onClick={() => navigate("/faculty/assignments")}
        >
          ← Back to Assignments
        </button>

        <div className="card shadow border-0 p-4" style={{ borderRadius: "18px" }}>
          <h4 className="fw-bold mb-1">Create Assignment</h4>
          <p className="text-muted mb-4">Fill details and upload question paper</p>

          <form onSubmit={handleSubmit}>
            <div className="row g-3">

              <div className="col-md-6">
                <label className="form-label fw-semibold">Course</label>
                <select name="course" className="form-select" value={form.course} onChange={handleChange} required>
                  <option value="">Select Course</option>
                  {courses.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold">Subject</label>
                <input name="subject" type="text" className="form-control" placeholder="e.g. Mathematics" value={form.subject} onChange={handleChange} required />
              </div>

              <div className="col-12">
                <label className="form-label fw-semibold">Assignment Title</label>
                <input name="title" type="text" className="form-control" placeholder="e.g. Unit 1 Assignment" value={form.title} onChange={handleChange} required />
              </div>

              <div className="col-12">
                <label className="form-label fw-semibold">Description <span className="text-muted fw-normal">(optional)</span></label>
                <textarea name="description" className="form-control" rows={2} placeholder="Instructions or notes for students..." value={form.description} onChange={handleChange} />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Type</label>
                <select name="assignmentType" className="form-select" value={form.assignmentType} onChange={handleChange}>
                  {types.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Total Marks</label>
                <input name="totalMarks" type="number" className="form-control" min={1} value={form.totalMarks} onChange={handleChange} required />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Start Date</label>
                <input name="startDate" type="date" className="form-control" value={form.startDate} onChange={handleChange} required />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold">
                  Deadline
                  <span className="badge bg-danger ms-2" style={{ fontSize: "11px" }}>Required</span>
                </label>
                <input name="deadline" type="datetime-local" className="form-control" value={form.deadline} onChange={handleChange} required />
                <div className="form-text text-danger">Submissions after this will be marked as late</div>
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold">Question Paper (PDF)</label>
                <input
                  type="file"
                  accept="application/pdf"
                  className="form-control"
                  onChange={(e) => setFile(e.target.files[0])}
                  required
                />
                {file && <div className="form-text text-success">📄 {file.name}</div>}
              </div>

            </div>

            <button
              type="submit"
              className="btn w-100 mt-4 fw-bold text-white"
              style={{ background: "linear-gradient(135deg,#4f46e5,#9333ea)", padding: "14px", borderRadius: "12px", fontSize: "16px" }}
              disabled={saving}
            >
              {saving ? <><span className="spinner-border spinner-border-sm me-2" />Creating...</> : "📝 Create Assignment"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default CreateAssignment;