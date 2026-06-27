import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaCloudUploadAlt, FaCog, FaCheckCircle } from "react-icons/fa";
import "../admin/style/dashboard.css";

const API = "http://localhost:5000/api";

const EXAM_TYPES = [
  { value: "UNIT_TEST_1", label: "Unit Test 1" },
  { value: "UNIT_TEST_2", label: "Unit Test 2" },
  { value: "PRELIM", label: "Preliminary Examination" },
  { value: "SEMESTER", label: "Semester Examination" },
];

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

function MarksUpload() {
  const [myClasses, setMyClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedExamType, setSelectedExamType] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [configs, setConfigs] = useState({}); // subjectId -> totalMarks
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);

  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);

  // ── Load classes this faculty member is the class teacher for ──
  useEffect(() => {
    const fetchMyClasses = async () => {
      try {
        const res = await axios.get(`${API}/classes/my-classes`, authHeader());
        if (res.data.success) setMyClasses(res.data.classes);
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to load your classes");
      } finally {
        setLoadingClasses(false);
      }
    };
    fetchMyClasses();
  }, []);

  // ── When a class is selected, load its subjects (via the semester chain) ──
  useEffect(() => {
    const fetchSubjects = async () => {
      if (!selectedClass) {
        setSubjects([]);
        return;
      }
      const cls = myClasses.find((c) => c._id === selectedClass);
      if (!cls?.semester?._id) return;

      try {
        const res = await axios.get(`${API}/subject-assign/subjects/${cls.semester._id}`, authHeader());
        const list = res.data.subjects || res.data || [];
        setSubjects(list);
      } catch (err) {
        toast.error("Failed to load subjects for this class");
      }
    };
    fetchSubjects();
  }, [selectedClass, myClasses]);

  // ── Load existing configs when class + exam type are both picked ──
  useEffect(() => {
    const fetchConfigs = async () => {
      if (!selectedClass || !selectedExamType) {
        setConfigs({});
        return;
      }
      try {
        const res = await axios.get(`${API}/marks/config`, {
          ...authHeader(),
          params: { classId: selectedClass, examType: selectedExamType },
        });
        const map = {};
        (res.data.configs || []).forEach((c) => {
          map[c.subject._id] = c.totalMarks;
        });
        setConfigs(map);
      } catch (err) {
        // non-fatal — configs may simply not exist yet
      }
    };
    fetchConfigs();
  }, [selectedClass, selectedExamType]);

  const handleConfigChange = (subjectId, value) => {
    setConfigs((prev) => ({ ...prev, [subjectId]: value }));
  };

  const handleSaveConfig = async (subjectId) => {
    const totalMarks = Number(configs[subjectId]);
    if (!totalMarks || totalMarks <= 0) {
      toast.error("Enter a valid total marks value first");
      return;
    }
    setSavingConfig(true);
    try {
      await axios.post(
        `${API}/marks/config`,
        { subjectId, classId: selectedClass, examType: selectedExamType, totalMarks },
        authHeader()
      );
      toast.success("Total marks saved");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save config");
    } finally {
      setSavingConfig(false);
    }
  };

  const allConfigsSet = subjects.length > 0 && subjects.every((s) => configs[s._id]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error("Please choose a file first");
      return;
    }
    setUploading(true);
    setUploadResult(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("classId", selectedClass);
      formData.append("examType", selectedExamType);

      const res = await axios.post(`${API}/marks/upload`, formData, {
        headers: {
          ...authHeader().headers,
          "Content-Type": "multipart/form-data",
        },
      });

      setUploadResult(res.data);
      toast.success(res.data.message);
    } catch (err) {
      const data = err.response?.data;
      setUploadResult(data || { success: false, message: "Upload failed" });
      toast.error(data?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="dashboard-container">
      <div className="mb-4">
        <h2 className="fw-bold">Marks Upload</h2>
        <p className="text-muted">Set total marks per subject, then upload an Excel file of scores</p>
      </div>

      {/* STEP 1: SELECT CLASS + EXAM TYPE */}
      <div className="card custom-card p-4 mb-4">
        <h5 className="fw-bold mb-3">1. Select Class &amp; Exam</h5>
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label fw-medium small">Class</label>
            <select
              className="form-select"
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              disabled={loadingClasses}
            >
              <option value="">{loadingClasses ? "Loading..." : "Select a class"}</option>
              {myClasses.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
            {!loadingClasses && myClasses.length === 0 && (
              <div className="form-text text-warning">
                You are not assigned as Class Teacher for any class yet. Contact admin.
              </div>
            )}
          </div>
          <div className="col-md-6">
            <label className="form-label fw-medium small">Exam Type</label>
            <select
              className="form-select"
              value={selectedExamType}
              onChange={(e) => setSelectedExamType(e.target.value)}
              disabled={!selectedClass}
            >
              <option value="">Select exam type</option>
              {EXAM_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* STEP 2: SET TOTAL MARKS PER SUBJECT */}
      {selectedClass && selectedExamType && (
        <div className="card custom-card p-4 mb-4">
          <h5 className="fw-bold mb-3">
            <FaCog className="me-2 text-muted" />
            2. Set Total Marks per Subject
          </h5>
          {subjects.length === 0 ? (
            <p className="text-muted small">No subjects found for this class.</p>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th style={{ width: "180px" }}>Total Marks</th>
                    <th style={{ width: "100px" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {subjects.map((s) => (
                    <tr key={s._id}>
                      <td>{s.name}</td>
                      <td>
                        <input
                          type="number"
                          min="1"
                          className="form-control form-control-sm"
                          value={configs[s._id] || ""}
                          onChange={(e) => handleConfigChange(s._id, e.target.value)}
                        />
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-outline-primary"
                          disabled={savingConfig}
                          onClick={() => handleSaveConfig(s._id)}
                        >
                          Save
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* STEP 3: UPLOAD EXCEL */}
      {selectedClass && selectedExamType && (
        <div className="card custom-card p-4 mb-4">
          <h5 className="fw-bold mb-3">3. Upload Marks (Excel)</h5>

          {!allConfigsSet && subjects.length > 0 && (
            <div className="alert alert-warning small">
              Set total marks for every subject above before uploading.
            </div>
          )}

          <div className="alert alert-light border small">
            <strong>Required format:</strong> First column header must be exactly <code>Student ID</code>,
            followed by one column per subject (column header = exact subject name).
            Example: <code>Student ID | Mathematics | Python Programming</code>
          </div>

          <form onSubmit={handleUpload}>
            <div className="mb-3">
              <input
                type="file"
                className="form-control"
                accept=".xlsx,.xls,.csv"
                onChange={(e) => setFile(e.target.files[0])}
                disabled={!allConfigsSet}
              />
            </div>
            <button
              type="submit"
              className="btn text-white"
              style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "10px" }}
              disabled={!allConfigsSet || uploading}
            >
              <FaCloudUploadAlt className="me-2" />
              {uploading ? "Uploading..." : "Upload Marks"}
            </button>
          </form>
        </div>
      )}

      {/* UPLOAD RESULT */}
      {uploadResult && (
        <div className={`card custom-card p-4 ${uploadResult.success ? "" : "border-danger"}`}>
          <h5 className="fw-bold mb-3">
            {uploadResult.success ? (
              <><FaCheckCircle className="text-success me-2" />Upload Result</>
            ) : (
              "Upload Failed"
            )}
          </h5>
          <p className="small">{uploadResult.message}</p>
          {uploadResult.errors && uploadResult.errors.length > 0 && (
            <div className="mt-2">
              <p className="small fw-medium text-warning mb-1">
                {uploadResult.errors.length} row(s) had issues:
              </p>
              <ul className="small text-muted" style={{ maxHeight: "200px", overflowY: "auto" }}>
                {uploadResult.errors.map((e, idx) => (
                  <li key={idx}>{e}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default MarksUpload;
