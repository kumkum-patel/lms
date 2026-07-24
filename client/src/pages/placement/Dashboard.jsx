import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from "recharts";

const API = "http://localhost:5000/api/placement";
const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const PIE_COLORS = ["#2563eb", "#7c3aed", "#0891b2", "#d97706", "#dc2626"];

function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [departmentWise, setDepartmentWise] = useState([]);
  const [companyWise, setCompanyWise] = useState([]);
  const [packageDistribution, setPackageDistribution] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [summaryRes, deptRes, companyRes, packageRes] = await Promise.all([
          axios.get(`${API}/dashboard/summary`, authHeader()),
          axios.get(`${API}/dashboard/department-wise`, authHeader()),
          axios.get(`${API}/dashboard/company-wise`, authHeader()),
          axios.get(`${API}/dashboard/package-distribution`, authHeader()),
        ]);
        setSummary(summaryRes.data.data);
        setDepartmentWise(deptRes.data.data);
        setCompanyWise(companyRes.data.data);
        setPackageDistribution(packageRes.data.data);
      } catch (err) {
        console.error("Dashboard fetch failed:", err);
        setError("Could not load placement dashboard data.");
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  if (loading) return <p>Loading dashboard…</p>;
  if (error) return <p style={{ color: "#dc2626" }}>{error}</p>;

  const cards = [
    { label: "Total Companies", value: summary.totalCompanies },
    { label: "Total Job Drives", value: summary.totalJobDrives },
    { label: "Students Registered", value: summary.studentsRegistered },
    { label: "Students Placed", value: summary.studentsPlaced },
    { label: "Highest Package", value: `${summary.highestPackage} LPA` },
    { label: "Average Package", value: `${summary.averagePackage} LPA` },
    { label: "Upcoming Drives", value: summary.upcomingDrives },
  ];

  const hasPackageData = packageDistribution.some((d) => d.count > 0);

  return (
    <div>
      <div className="placement-page-header">
        <h2>Placement Dashboard</h2>
      </div>

      <div className="placement-cards-grid">
        {cards.map((c) => (
          <div className="placement-card glass" key={c.label}>
            <div className="label">{c.label}</div>
            <div className="value">{c.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>
        <div className="placement-table-wrap" style={{ padding: 20 }}>
          <h3 style={{ marginTop: 0 }}>Department-wise Placements</h3>
          {departmentWise.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={departmentWise}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="department" tick={{ fontSize: 11 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#2563eb" name="Students Placed" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p style={{ color: "#667085", fontSize: 13 }}>No placement records yet.</p>
          )}
        </div>

        <div className="placement-table-wrap" style={{ padding: 20 }}>
          <h3 style={{ marginTop: 0 }}>Package Distribution</h3>
          {hasPackageData ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={packageDistribution}
                  dataKey="count"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={(entry) => (entry.count > 0 ? `${entry.label}: ${entry.count}` : "")}
                >
                  {packageDistribution.map((entry, i) => (
                    <Cell key={entry.label} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p style={{ color: "#667085", fontSize: 13 }}>No placement records yet.</p>
          )}
        </div>
      </div>

      <div className="placement-table-wrap" style={{ padding: 20, marginBottom: 20 }}>
        <h3 style={{ marginTop: 0 }}>Top Recruiting Companies</h3>
        {companyWise.length > 0 ? (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={companyWise} layout="vertical" margin={{ left: 40 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis type="category" dataKey="company" width={120} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#7c3aed" name="Students Placed" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p style={{ color: "#667085", fontSize: 13 }}>No placement records yet.</p>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div className="placement-table-wrap">
          <table className="placement-table">
            <thead>
              <tr>
                <th>Recent Placements</th>
                <th>Company</th>
                <th>Package</th>
              </tr>
            </thead>
            <tbody>
              {summary.recentPlacements?.length ? (
                summary.recentPlacements.map((p) => (
                  <tr key={p._id}>
                    <td>{p.studentName}</td>
                    <td>{p.companyPlaced}</td>
                    <td>{p.package} LPA</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3}>No placements recorded yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="placement-table-wrap">
          <table className="placement-table">
            <thead>
              <tr>
                <th>Recent Notifications</th>
              </tr>
            </thead>
            <tbody>
              {summary.recentNotifications?.length ? (
                summary.recentNotifications.map((n) => (
                  <tr key={n._id}>
                    <td>{n.title}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td>No notifications yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
