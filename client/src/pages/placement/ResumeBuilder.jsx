import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAtssStatus, AtssLocked } from "./useAtssStatus";

const API = "http://localhost:5000/api/placement";
const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const emptyResume = {
  fullName: "", email: "", phone: "", objective: "",
  education: [], skills: [], projects: [], internships: [],
  experience: [], achievements: [], certifications: [], languages: [],
};

// Small helper to edit array-of-string fields (skills, achievements, etc.)
function TagListEditor({ label, values, onChange }) {
  const [input, setInput] = useState("");
  const add = () => {
    if (input.trim()) {
      onChange([...values, input.trim()]);
      setInput("");
    }
  };
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ fontSize: 13, fontWeight: 600, display: "block", marginBottom: 4 }}>{label}</label>
      <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
          placeholder={`Add ${label.toLowerCase()}...`}
        />
        <button type="button" className="placement-btn secondary" onClick={add}>
          Add
        </button>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {values.map((v, i) => (
          <span key={i} className="placement-badge upcoming" style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {v}
            <button
              type="button"
              onClick={() => onChange(values.filter((_, idx) => idx !== i))}
              style={{ border: "none", background: "none", cursor: "pointer", color: "#1d4ed8" }}
            >
              ×
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

function ResumeBuilder() {
  const { isAtss, checked, isStaff } = useAtssStatus();
  const [resume, setResume] = useState(emptyResume);
  const [ats, setAts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);

  const fetchResume = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/resume`, authHeader());
      setResume(res.data.data);
      setAts(res.data.ats);
    } catch (err) {
      console.error("Fetch resume failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (checked && (isAtss || isStaff)) fetchResume();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked, isAtss, isStaff]);

  const handleSave = async () => {
    setSaving(true);
    const fd = new FormData();
    [
      "fullName", "email", "phone", "objective",
    ].forEach((f) => fd.append(f, resume[f] || ""));
    ["education", "skills", "projects", "internships", "experience", "achievements", "certifications", "languages"].forEach(
      (f) => fd.append(f, JSON.stringify(resume[f] || []))
    );
    if (photoFile) fd.append("photo", photoFile);

    try {
      const res = await axios.put(`${API}/resume`, fd, authHeader());
      setResume(res.data.data);
      setAts(res.data.ats);
      alert("Resume saved!");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save resume");
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = () => {
    axios
      .get(`${API}/resume/download`, { ...authHeader(), responseType: "blob" })
      .then((res) => {
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", `${resume.fullName || "resume"}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.remove();
      })
      .catch(() => alert("Failed to download — save your resume first."));
  };

  const addListItem = (key, template) => setResume({ ...resume, [key]: [...(resume[key] || []), template] });
  const updateListItem = (key, index, field, value) => {
    const updated = [...resume[key]];
    updated[index] = { ...updated[index], [field]: value };
    setResume({ ...resume, [key]: updated });
  };
  const removeListItem = (key, index) => setResume({ ...resume, [key]: resume[key].filter((_, i) => i !== index) });

  if (!checked) return <p>Checking access…</p>;
  if (!isAtss && !isStaff) return <AtssLocked />;
  if (loading) return <p>Loading resume…</p>;

  return (
    <div>
      <div className="placement-page-header">
        <h2>Resume Builder</h2>
        <div>
          <button className="placement-btn secondary" onClick={handleDownload} style={{ marginRight: 8 }}>
            Download PDF
          </button>
          <button className="placement-btn" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Resume"}
          </button>
        </div>
      </div>

      {ats && (
        <div className="placement-table-wrap" style={{ padding: 20, marginBottom: 20 }}>
          <h3 style={{ marginTop: 0 }}>
            ATS Score: {ats.score}/{ats.maxScore}
          </h3>
          {ats.suggestions.length > 0 ? (
            <ul style={{ fontSize: 13, color: "#667085" }}>
              {ats.suggestions.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          ) : (
            <p style={{ color: "#15803d" }}>Great job — your resume covers all the key ATS checkpoints!</p>
          )}
        </div>
      )}

      <div className="placement-table-wrap" style={{ padding: 20, marginBottom: 20 }}>
        <h3 style={{ marginTop: 0 }}>Basic Info</h3>
        <div className="placement-form-grid">
          <label>
            Full Name
            <input value={resume.fullName} onChange={(e) => setResume({ ...resume, fullName: e.target.value })} />
          </label>
          <label>
            Email
            <input value={resume.email} onChange={(e) => setResume({ ...resume, email: e.target.value })} />
          </label>
          <label>
            Phone
            <input value={resume.phone} onChange={(e) => setResume({ ...resume, phone: e.target.value })} />
          </label>
          <label>
            Photo
            <input type="file" accept="image/*" onChange={(e) => setPhotoFile(e.target.files[0])} />
          </label>
          <label className="full-width">
            Objective
            <textarea rows={3} value={resume.objective} onChange={(e) => setResume({ ...resume, objective: e.target.value })} />
          </label>
        </div>
      </div>

      <div className="placement-table-wrap" style={{ padding: 20, marginBottom: 20 }}>
        <h3 style={{ marginTop: 0 }}>Education</h3>
        {(resume.education || []).map((e, i) => (
          <div key={i} className="placement-form-grid" style={{ marginBottom: 10, paddingBottom: 10, borderBottom: "1px solid #eef1f6" }}>
            <input placeholder="Degree" value={e.degree || ""} onChange={(ev) => updateListItem("education", i, "degree", ev.target.value)} />
            <input placeholder="Institution" value={e.institution || ""} onChange={(ev) => updateListItem("education", i, "institution", ev.target.value)} />
            <input placeholder="Year" value={e.year || ""} onChange={(ev) => updateListItem("education", i, "year", ev.target.value)} />
            <input placeholder="Percentage/CGPA" value={e.percentage || ""} onChange={(ev) => updateListItem("education", i, "percentage", ev.target.value)} />
            <button type="button" className="placement-btn danger full-width" onClick={() => removeListItem("education", i)}>
              Remove
            </button>
          </div>
        ))}
        <button type="button" className="placement-btn secondary" onClick={() => addListItem("education", { degree: "", institution: "", year: "", percentage: "" })}>
          + Add Education
        </button>
      </div>

      <div className="placement-table-wrap" style={{ padding: 20, marginBottom: 20 }}>
        <TagListEditor label="Skills" values={resume.skills || []} onChange={(v) => setResume({ ...resume, skills: v })} />
        <TagListEditor label="Achievements" values={resume.achievements || []} onChange={(v) => setResume({ ...resume, achievements: v })} />
        <TagListEditor label="Certifications" values={resume.certifications || []} onChange={(v) => setResume({ ...resume, certifications: v })} />
        <TagListEditor label="Languages" values={resume.languages || []} onChange={(v) => setResume({ ...resume, languages: v })} />
      </div>

      <div className="placement-table-wrap" style={{ padding: 20, marginBottom: 20 }}>
        <h3 style={{ marginTop: 0 }}>Projects</h3>
        {(resume.projects || []).map((p, i) => (
          <div key={i} className="placement-form-grid" style={{ marginBottom: 10, paddingBottom: 10, borderBottom: "1px solid #eef1f6" }}>
            <input placeholder="Title" value={p.title || ""} onChange={(ev) => updateListItem("projects", i, "title", ev.target.value)} />
            <input placeholder="Tech Stack" value={p.techStack || ""} onChange={(ev) => updateListItem("projects", i, "techStack", ev.target.value)} />
            <input placeholder="Link (optional)" value={p.link || ""} onChange={(ev) => updateListItem("projects", i, "link", ev.target.value)} />
            <textarea className="full-width" rows={2} placeholder="Description" value={p.description || ""} onChange={(ev) => updateListItem("projects", i, "description", ev.target.value)} />
            <button type="button" className="placement-btn danger full-width" onClick={() => removeListItem("projects", i)}>
              Remove
            </button>
          </div>
        ))}
        <button type="button" className="placement-btn secondary" onClick={() => addListItem("projects", { title: "", techStack: "", link: "", description: "" })}>
          + Add Project
        </button>
      </div>

      <div className="placement-table-wrap" style={{ padding: 20, marginBottom: 20 }}>
        <h3 style={{ marginTop: 0 }}>Internships</h3>
        {(resume.internships || []).map((it, i) => (
          <div key={i} className="placement-form-grid" style={{ marginBottom: 10, paddingBottom: 10, borderBottom: "1px solid #eef1f6" }}>
            <input placeholder="Role" value={it.role || ""} onChange={(ev) => updateListItem("internships", i, "role", ev.target.value)} />
            <input placeholder="Company" value={it.company || ""} onChange={(ev) => updateListItem("internships", i, "company", ev.target.value)} />
            <input placeholder="Duration" value={it.duration || ""} onChange={(ev) => updateListItem("internships", i, "duration", ev.target.value)} />
            <textarea className="full-width" rows={2} placeholder="Description" value={it.description || ""} onChange={(ev) => updateListItem("internships", i, "description", ev.target.value)} />
            <button type="button" className="placement-btn danger full-width" onClick={() => removeListItem("internships", i)}>
              Remove
            </button>
          </div>
        ))}
        <button type="button" className="placement-btn secondary" onClick={() => addListItem("internships", { role: "", company: "", duration: "", description: "" })}>
          + Add Internship
        </button>
      </div>

      <div className="placement-table-wrap" style={{ padding: 20, marginBottom: 20 }}>
        <h3 style={{ marginTop: 0 }}>Experience</h3>
        {(resume.experience || []).map((ex, i) => (
          <div key={i} className="placement-form-grid" style={{ marginBottom: 10, paddingBottom: 10, borderBottom: "1px solid #eef1f6" }}>
            <input placeholder="Role" value={ex.role || ""} onChange={(ev) => updateListItem("experience", i, "role", ev.target.value)} />
            <input placeholder="Company" value={ex.company || ""} onChange={(ev) => updateListItem("experience", i, "company", ev.target.value)} />
            <input placeholder="Duration" value={ex.duration || ""} onChange={(ev) => updateListItem("experience", i, "duration", ev.target.value)} />
            <textarea className="full-width" rows={2} placeholder="Description" value={ex.description || ""} onChange={(ev) => updateListItem("experience", i, "description", ev.target.value)} />
            <button type="button" className="placement-btn danger full-width" onClick={() => removeListItem("experience", i)}>
              Remove
            </button>
          </div>
        ))}
        <button type="button" className="placement-btn secondary" onClick={() => addListItem("experience", { role: "", company: "", duration: "", description: "" })}>
          + Add Experience
        </button>
      </div>
    </div>
  );
}

export default ResumeBuilder;
