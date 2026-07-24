import React, { useEffect, useState } from "react";
import axios from "axios";
import Pagination from "./Pagination";

const API = "http://localhost:5000/api/placement";
const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

function AtssPortal() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [atssOnly, setAtssOnly] = useState(false);
  const [selected, setSelected] = useState([]);
  const [page, setPage] = useState(1);
  const [pageInfo, setPageInfo] = useState({ pages: 1, total: 0 });

  const fetchRoster = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/atss/students`, {
        ...authHeader(),
        params: { search, atssOnly, page, limit: 20 },
      });
      setStudents(res.data.data);
      setPageInfo({ pages: res.data.pages, total: res.data.total });
    } catch (err) {
      console.error("Fetch ATSS roster failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoster();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, atssOnly, page]);

  useEffect(() => {
    setPage(1);
  }, [search, atssOnly]);

  const handleToggle = async (id) => {
    try {
      await axios.patch(`${API}/atss/students/${id}/toggle`, {}, authHeader());
      fetchRoster();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update");
    }
  };

  const toggleSelect = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulk = async (isAtss) => {
    if (selected.length === 0) return;
    try {
      await axios.post(`${API}/atss/students/bulk`, { studentIds: selected, isAtss }, authHeader());
      setSelected([]);
      fetchRoster();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update");
    }
  };

  return (
    <div>
      <div className="placement-page-header">
        <h2>ATSS Student Portal</h2>
      </div>

      <p style={{ color: "#667085", fontSize: 13, marginTop: -8 }}>
        Only students marked ATSS can access Resume Builder, Career Roadmaps, Interview Prep, Sessions, and Quizzes.
      </p>

      <div className="placement-toolbar">
        <input placeholder="Search name, email, PRN..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <input type="checkbox" checked={atssOnly} onChange={(e) => setAtssOnly(e.target.checked)} />
          ATSS only
        </label>
        {selected.length > 0 && (
          <>
            <button className="placement-btn" onClick={() => handleBulk(true)}>
              Grant ATSS ({selected.length})
            </button>
            <button className="placement-btn secondary" onClick={() => handleBulk(false)}>
              Revoke ATSS ({selected.length})
            </button>
          </>
        )}
      </div>

      <div className="placement-table-wrap">
        <table className="placement-table">
          <thead>
            <tr>
              <th></th>
              <th>Name</th>
              <th>Email</th>
              <th>Department</th>
              <th>ATSS Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6}>Loading...</td>
              </tr>
            ) : students.length === 0 ? (
              <tr>
                <td colSpan={6}>No students found.</td>
              </tr>
            ) : (
              students.map((s) => (
                <tr key={s._id}>
                  <td>
                    <input type="checkbox" checked={selected.includes(s._id)} onChange={() => toggleSelect(s._id)} />
                  </td>
                  <td>{s.userId?.name || "—"}</td>
                  <td>{s.userId?.email || "—"}</td>
                  <td>{s.departmentRef?.name || "—"}</td>
                  <td>
                    <span className={`placement-badge ${s.isAtss ? "completed" : "cancelled"}`}>
                      {s.isAtss ? "ATSS" : "Standard"}
                    </span>
                  </td>
                  <td>
                    <button className="placement-btn secondary" onClick={() => handleToggle(s._id)}>
                      {s.isAtss ? "Revoke" : "Grant"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} pages={pageInfo.pages} total={pageInfo.total} onPageChange={setPage} />
    </div>
  );
}

export default AtssPortal;
