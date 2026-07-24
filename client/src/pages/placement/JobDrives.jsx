import React, { useEffect, useState } from "react";
import axios from "axios";
import Pagination from "./Pagination";

const API = "http://localhost:5000/api/placement";
const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const emptyForm = {
  companyName: "",
  jobRole: "",
  description: "",
  packageMin: "",
  packageMax: "",
  driveDate: "",
  registrationDeadline: "",
  venue: "",
  status: "upcoming",
};

function JobDrives() {
  const user = JSON.parse(localStorage.getItem("user"));
  const isStudent = user?.role === "student";
  const isStaff = ["tpo", "admin", "super_admin"].includes(user?.role);

  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [selectedDrive, setSelectedDrive] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [summary, setSummary] = useState(null);
  const [page, setPage] = useState(1);
  const [pageInfo, setPageInfo] = useState({ pages: 1, total: 0 });

  const fetchDrives = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/job-drives`, { ...authHeader(), params: { page, limit: 10 } });
      setDrives(res.data.data);
      setPageInfo({ pages: res.data.pages, total: res.data.total });
    } catch (err) {
      console.error("Fetch job drives failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrives();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/job-drives`, form, authHeader());
      setShowModal(false);
      setForm(emptyForm);
      fetchDrives();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create job drive");
    }
  };

  const handleRegister = async (id) => {
    try {
      await axios.post(`${API}/job-drives/${id}/register`, {}, authHeader());
      alert("Registered successfully!");
      fetchDrives();
    } catch (err) {
      alert(err.response?.data?.message || "Registration failed");
    }
  };

  const viewPipeline = async (drive) => {
    setSelectedDrive(drive);
    try {
      const [regsRes, summaryRes] = await Promise.all([
        axios.get(`${API}/job-drives/${drive._id}/registrations`, authHeader()),
        axios.get(`${API}/job-drives/${drive._id}/summary`, authHeader()),
      ]);
      setRegistrations(regsRes.data.data);
      setSummary(summaryRes.data.data);
    } catch (err) {
      console.error("Fetch pipeline failed:", err);
    }
  };

  const updateRegistration = async (regId, updates) => {
    try {
      await axios.patch(`${API}/job-drives/registrations/${regId}`, updates, authHeader());
      viewPipeline(selectedDrive);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update registration");
    }
  };

  return (
    <div>
      <div className="placement-page-header">
        <h2>Job Drives</h2>
        {isStaff && (
          <button className="placement-btn" onClick={() => setShowModal(true)}>
            + New Job Drive
          </button>
        )}
      </div>

      <div className="placement-table-wrap">
        <table className="placement-table">
          <thead>
            <tr>
              <th>Company</th>
              <th>Role</th>
              <th>Package</th>
              <th>Drive Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6}>Loading...</td>
              </tr>
            ) : drives.length === 0 ? (
              <tr>
                <td colSpan={6}>No job drives yet.</td>
              </tr>
            ) : (
              drives.map((d) => (
                <tr key={d._id}>
                  <td>{d.companyName}</td>
                  <td>{d.jobRole}</td>
                  <td>
                    {d.package?.min || 0}–{d.package?.max || 0} LPA
                  </td>
                  <td>{new Date(d.driveDate).toLocaleDateString()}</td>
                  <td>
                    <span className={`placement-badge ${d.status}`}>{d.status}</span>
                  </td>
                  <td>
                    {isStudent && (
                      <button className="placement-btn" onClick={() => handleRegister(d._id)}>
                        Register Now
                      </button>
                    )}
                    {isStaff && (
                      <button className="placement-btn secondary" onClick={() => viewPipeline(d)}>
                        View Pipeline
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} pages={pageInfo.pages} total={pageInfo.total} onPageChange={setPage} />

      {/* CREATE DRIVE MODAL */}
      {showModal && (
        <div className="placement-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="placement-modal" onClick={(e) => e.stopPropagation()}>
            <h3>New Job Drive</h3>
            <form onSubmit={handleCreate}>
              <div className="placement-form-grid">
                <label>
                  Company Name
                  <input
                    required
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  />
                </label>
                <label>
                  Job Role
                  <input required value={form.jobRole} onChange={(e) => setForm({ ...form, jobRole: e.target.value })} />
                </label>
                <label>
                  Package Min (LPA)
                  <input type="number" value={form.packageMin} onChange={(e) => setForm({ ...form, packageMin: e.target.value })} />
                </label>
                <label>
                  Package Max (LPA)
                  <input type="number" value={form.packageMax} onChange={(e) => setForm({ ...form, packageMax: e.target.value })} />
                </label>
                <label>
                  Drive Date
                  <input required type="date" value={form.driveDate} onChange={(e) => setForm({ ...form, driveDate: e.target.value })} />
                </label>
                <label>
                  Registration Deadline
                  <input
                    type="date"
                    value={form.registrationDeadline}
                    onChange={(e) => setForm({ ...form, registrationDeadline: e.target.value })}
                  />
                </label>
                <label>
                  Venue
                  <input value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} />
                </label>
                <label>
                  Status
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option value="upcoming">Upcoming</option>
                    <option value="ongoing">Ongoing</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </label>
                <label className="full-width">
                  Description
                  <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </label>
              </div>
              <div className="placement-modal-actions">
                <button type="button" className="placement-btn secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="placement-btn">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PIPELINE MODAL */}
      {selectedDrive && (
        <div className="placement-modal-overlay" onClick={() => setSelectedDrive(null)}>
          <div className="placement-modal" style={{ maxWidth: 800 }} onClick={(e) => e.stopPropagation()}>
            <h3>{selectedDrive.companyName} — Registration Pipeline</h3>

            {summary && (
              <div className="placement-cards-grid" style={{ marginBottom: 16 }}>
                <div className="placement-card">
                  <div className="label">Registered</div>
                  <div className="value">{summary.registered}</div>
                </div>
                <div className="placement-card">
                  <div className="label">Eligible</div>
                  <div className="value">{summary.eligible}</div>
                </div>
                <div className="placement-card">
                  <div className="label">Selected</div>
                  <div className="value">{summary.selected}</div>
                </div>
                <div className="placement-card">
                  <div className="label">Rejected</div>
                  <div className="value">{summary.rejected}</div>
                </div>
                <div className="placement-card">
                  <div className="label">Offers Released</div>
                  <div className="value">{summary.offersReleased}</div>
                </div>
              </div>
            )}

            <div className="placement-table-wrap">
              <table className="placement-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Attendance</th>
                    <th>Status</th>
                    <th>Offer</th>
                  </tr>
                </thead>
                <tbody>
                  {registrations.length === 0 ? (
                    <tr>
                      <td colSpan={4}>No registrations yet.</td>
                    </tr>
                  ) : (
                    registrations.map((r) => (
                      <tr key={r._id}>
                        <td>{r.student?.userId?.name || "—"}</td>
                        <td>
                          <select
                            value={r.attendance}
                            onChange={(e) => updateRegistration(r._id, { attendance: e.target.value })}
                          >
                            <option value="not_marked">Not Marked</option>
                            <option value="present">Present</option>
                            <option value="absent">Absent</option>
                          </select>
                        </td>
                        <td>
                          <select value={r.status} onChange={(e) => updateRegistration(r._id, { status: e.target.value })}>
                            <option value="registered">Registered</option>
                            <option value="shortlisted">Shortlisted</option>
                            <option value="selected">Selected</option>
                            <option value="rejected">Rejected</option>
                          </select>
                        </td>
                        <td>
                          <input
                            type="checkbox"
                            checked={r.offerReleased}
                            onChange={(e) => updateRegistration(r._id, { offerReleased: e.target.checked })}
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="placement-modal-actions">
              <button className="placement-btn secondary" onClick={() => setSelectedDrive(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default JobDrives;
