import React, { useEffect, useState } from "react";
import axios from "axios";
import Pagination from "./Pagination";

const API = "http://localhost:5000/api/placement";
const SERVER_ORIGIN = "http://localhost:5000";
const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const emptyForm = {
  studentName: "",
  prn: "",
  course: "",
  year: "",
  companyPlaced: "",
  package: "",
  jobRole: "",
  placementDate: "",
  location: "",
  linkedIn: "",
  photoFile: null,
  offerLetterFile: null,
};

function PlacedStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [page, setPage] = useState(1);
  const [pageInfo, setPageInfo] = useState({ pages: 1, total: 0 });

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/placed-students`, {
        ...authHeader(),
        params: { search, page, limit: 10 },
      });
      setStudents(res.data.data);
      setPageInfo({ pages: res.data.pages, total: res.data.total });
    } catch (err) {
      console.error("Fetch placed students failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, page]);

  // Reset to page 1 whenever the search term changes.
  useEffect(() => {
    setPage(1);
  }, [search]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (s) => {
    setEditingId(s._id);
    setForm({
      studentName: s.studentName,
      prn: s.prn || "",
      course: s.course || "",
      year: s.year || "",
      companyPlaced: s.companyPlaced,
      package: s.package,
      jobRole: s.jobRole || "",
      placementDate: s.placementDate ? s.placementDate.slice(0, 10) : "",
      location: s.location || "",
      linkedIn: s.linkedIn || "",
      photoFile: null,
      offerLetterFile: null,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      if (key === "photoFile") {
        if (value) fd.append("photo", value);
      } else if (key === "offerLetterFile") {
        if (value) fd.append("offerLetter", value);
      } else {
        fd.append(key, value);
      }
    });

    try {
      if (editingId) {
        await axios.put(`${API}/placed-students/${editingId}`, fd, authHeader());
      } else {
        await axios.post(`${API}/placed-students`, fd, authHeader());
      }
      setShowModal(false);
      fetchStudents();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save placed student");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this placement record?")) return;
    try {
      await axios.delete(`${API}/placed-students/${id}`, authHeader());
      fetchStudents();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete");
    }
  };

  return (
    <div>
      <div className="placement-page-header">
        <h2>Placed Students</h2>
        <button className="placement-btn" onClick={openAddModal}>
          + Add Placement
        </button>
      </div>

      <div className="placement-toolbar">
        <input
          placeholder="Search name, PRN, or company..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="placement-table-wrap">
        <table className="placement-table">
          <thead>
            <tr>
              <th>Photo</th>
              <th>Name</th>
              <th>PRN</th>
              <th>Company</th>
              <th>Package</th>
              <th>Role</th>
              <th>Placed On</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8}>Loading...</td>
              </tr>
            ) : students.length === 0 ? (
              <tr>
                <td colSpan={8}>No placement records yet.</td>
              </tr>
            ) : (
              students.map((s) => (
                <tr key={s._id}>
                  <td>
                    {s.photo ? (
                      <img className="placement-avatar" src={`${SERVER_ORIGIN}${s.photo}`} alt={s.studentName} />
                    ) : (
                      <div className="placement-avatar" />
                    )}
                  </td>
                  <td>{s.studentName}</td>
                  <td>{s.prn || "—"}</td>
                  <td>{s.companyPlaced}</td>
                  <td>{s.package} LPA</td>
                  <td>{s.jobRole || "—"}</td>
                  <td>{s.placementDate ? new Date(s.placementDate).toLocaleDateString() : "—"}</td>
                  <td>
                    <button className="placement-btn secondary" onClick={() => openEditModal(s)}>
                      Edit
                    </button>{" "}
                    <button className="placement-btn danger" onClick={() => handleDelete(s._id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} pages={pageInfo.pages} total={pageInfo.total} onPageChange={setPage} />

      {showModal && (
        <div className="placement-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="placement-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{editingId ? "Edit Placement" : "Add Placement"}</h3>
            <form onSubmit={handleSubmit}>
              <div className="placement-form-grid">
                <label>
                  Student Name
                  <input
                    required
                    value={form.studentName}
                    onChange={(e) => setForm({ ...form, studentName: e.target.value })}
                  />
                </label>

                <label>
                  PRN
                  <input value={form.prn} onChange={(e) => setForm({ ...form, prn: e.target.value })} />
                </label>

                <label>
                  Course
                  <input value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} />
                </label>

                <label>
                  Year
                  <input value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
                </label>

                <label>
                  Company Placed
                  <input
                    required
                    value={form.companyPlaced}
                    onChange={(e) => setForm({ ...form, companyPlaced: e.target.value })}
                  />
                </label>

                <label>
                  Package (LPA)
                  <input
                    required
                    type="number"
                    step="0.1"
                    value={form.package}
                    onChange={(e) => setForm({ ...form, package: e.target.value })}
                  />
                </label>

                <label>
                  Job Role
                  <input value={form.jobRole} onChange={(e) => setForm({ ...form, jobRole: e.target.value })} />
                </label>

                <label>
                  Placement Date
                  <input
                    required
                    type="date"
                    value={form.placementDate}
                    onChange={(e) => setForm({ ...form, placementDate: e.target.value })}
                  />
                </label>

                <label>
                  Location
                  <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                </label>

                <label>
                  LinkedIn
                  <input value={form.linkedIn} onChange={(e) => setForm({ ...form, linkedIn: e.target.value })} />
                </label>

                <label>
                  Photo
                  <input type="file" accept="image/*" onChange={(e) => setForm({ ...form, photoFile: e.target.files[0] })} />
                </label>

                <label>
                  Offer Letter (PDF/DOC)
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => setForm({ ...form, offerLetterFile: e.target.files[0] })}
                  />
                </label>
              </div>

              <div className="placement-modal-actions">
                <button type="button" className="placement-btn secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="placement-btn">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default PlacedStudents;
