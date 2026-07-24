import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from "recharts";

const API = "http://localhost:5000/api/placement";
const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

function PlacementStatisticsPage() {
  const [stats, setStats] = useState([]);
  const [growth, setGrowth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsFile, setStatsFile] = useState(null);
  const [growthFile, setGrowthFile] = useState(null);
  const [uploadingStats, setUploadingStats] = useState(false);
  const [uploadingGrowth, setUploadingGrowth] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [statsRes, growthRes] = await Promise.all([
        axios.get(`${API}/statistics`, authHeader()),
        axios.get(`${API}/growth`, authHeader()),
      ]);
      setStats(statsRes.data.data);
      setGrowth(growthRes.data.data);
    } catch (err) {
      console.error("Fetch statistics/growth failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleStatsUpload = async (e) => {
    e.preventDefault();
    if (!statsFile) return;
    setUploadingStats(true);
    setUploadMessage("");
    const fd = new FormData();
    fd.append("file", statsFile);
    try {
      const res = await axios.post(`${API}/statistics/upload`, fd, authHeader());
      setUploadMessage(res.data.message);
      setStatsFile(null);
      fetchAll();
    } catch (err) {
      setUploadMessage(err.response?.data?.message || "Upload failed");
    } finally {
      setUploadingStats(false);
    }
  };

  const handleGrowthUpload = async (e) => {
    e.preventDefault();
    if (!growthFile) return;
    setUploadingGrowth(true);
    setUploadMessage("");
    const fd = new FormData();
    fd.append("file", growthFile);
    try {
      const res = await axios.post(`${API}/growth/upload`, fd, authHeader());
      setUploadMessage(res.data.message);
      setGrowthFile(null);
      fetchAll();
    } catch (err) {
      setUploadMessage(err.response?.data?.message || "Upload failed");
    } finally {
      setUploadingGrowth(false);
    }
  };

  const handleDeleteYear = async (year) => {
    if (!window.confirm(`Delete statistics for ${year}?`)) return;
    try {
      await axios.delete(`${API}/statistics/${year}`, authHeader());
      fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete");
    }
  };

  const handleDeleteGrowth = async () => {
    if (!window.confirm("Delete the placement growth dataset?")) return;
    try {
      await axios.delete(`${API}/growth`, authHeader());
      fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete");
    }
  };

  const handleDownloadGrowth = () => {
    window.open(`${API}/growth/download?token=${localStorage.getItem("token")}`, "_blank");
  };

  const handleDownloadTemplate = () => {
    axios
      .get(`${API}/statistics/template`, { ...authHeader(), responseType: "blob" })
      .then((res) => {
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", "placement-statistics-template.xlsx");
        document.body.appendChild(link);
        link.click();
        link.remove();
      })
      .catch(() => alert("Failed to download template"));
  };

  return (
    <div>
      <div className="placement-page-header">
        <h2>Placement Statistics &amp; Growth</h2>
      </div>

      {uploadMessage && (
        <div className="placement-card" style={{ marginBottom: 16 }}>
          {uploadMessage}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>
        {/* STATISTICS UPLOAD */}
        <div className="placement-table-wrap" style={{ padding: 20 }}>
          <h3 style={{ marginTop: 0 }}>Placement Statistics</h3>
          <p style={{ fontSize: 13, color: "#667085" }}>
            Upload a .xlsx/.csv with columns: Year, Students Eligible, Students Placed, Highest Package, Average
            Package, Placement % (optional — recalculated if blank).
          </p>
          <form onSubmit={handleStatsUpload} style={{ display: "flex", gap: 10, marginBottom: 12 }}>
            <input type="file" accept=".xlsx,.csv" onChange={(e) => setStatsFile(e.target.files[0])} />
            <button className="placement-btn" type="submit" disabled={!statsFile || uploadingStats}>
              {uploadingStats ? "Uploading..." : "Upload"}
            </button>
          </form>
          <button className="placement-btn secondary" onClick={handleDownloadTemplate}>
            Download Template
          </button>
        </div>

        {/* GROWTH UPLOAD */}
        <div className="placement-table-wrap" style={{ padding: 20 }}>
          <h3 style={{ marginTop: 0 }}>Placement Growth</h3>
          <p style={{ fontSize: 13, color: "#667085" }}>
            Upload a .xlsx/.csv with two columns (e.g. Year, Students Placed). Re-uploading replaces the current
            dataset.
          </p>
          <form onSubmit={handleGrowthUpload} style={{ display: "flex", gap: 10, marginBottom: 12 }}>
            <input type="file" accept=".xlsx,.csv" onChange={(e) => setGrowthFile(e.target.files[0])} />
            <button className="placement-btn" type="submit" disabled={!growthFile || uploadingGrowth}>
              {uploadingGrowth ? "Uploading..." : growth ? "Replace" : "Upload"}
            </button>
          </form>
          {growth && (
            <div style={{ display: "flex", gap: 10 }}>
              <button className="placement-btn secondary" onClick={handleDownloadGrowth}>
                Download
              </button>
              <button className="placement-btn danger" onClick={handleDeleteGrowth}>
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {/* GROWTH CHART */}
      {growth?.dataPoints?.length > 0 && (
        <div className="placement-table-wrap" style={{ padding: 20, marginBottom: 24 }}>
          <h3 style={{ marginTop: 0 }}>Placement Growth Chart</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={growth.dataPoints}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2} name="Value" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* STATISTICS TABLE + CHART */}
      <div className="placement-table-wrap" style={{ padding: 20, marginBottom: 24 }}>
        <h3 style={{ marginTop: 0 }}>Year-wise Statistics</h3>
        {stats.length > 0 && (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={stats}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="studentsEligible" fill="#93c5fd" name="Eligible" />
              <Bar dataKey="studentsPlaced" fill="#2563eb" name="Placed" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="placement-table-wrap">
        <table className="placement-table">
          <thead>
            <tr>
              <th>Year</th>
              <th>Eligible</th>
              <th>Placed</th>
              <th>Highest Package</th>
              <th>Average Package</th>
              <th>Placement %</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7}>Loading...</td>
              </tr>
            ) : stats.length === 0 ? (
              <tr>
                <td colSpan={7}>No statistics uploaded yet.</td>
              </tr>
            ) : (
              stats.map((s) => (
                <tr key={s._id}>
                  <td>{s.year}</td>
                  <td>{s.studentsEligible}</td>
                  <td>{s.studentsPlaced}</td>
                  <td>{s.highestPackage} LPA</td>
                  <td>{s.averagePackage} LPA</td>
                  <td>{s.placementPercent}%</td>
                  <td>
                    <button className="placement-btn danger" onClick={() => handleDeleteYear(s.year)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default PlacementStatisticsPage;
