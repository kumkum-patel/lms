import React, { useEffect, useState } from "react";
import axios from "axios";
import { FaBook, FaCheckCircle, FaExclamationCircle, FaBookmark, FaExclamationTriangle, FaBan } from "react-icons/fa";
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from "recharts";
import "../admin/style/dashboard.css";

const API = "http://localhost:5000/api/library";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

function LibraryStatsDashboard() {
  const role = JSON.parse(localStorage.getItem("user"))?.role;
  const isStaff = role === "admin" || role === "librarian";

  const [simpleStats, setSimpleStats] = useState({ total: 0, available: 0, unavailable: 0 });
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (isStaff) {
          const res = await axios.get(`${API}/analytics`, authHeader());
          setAnalytics(res.data);
        } else {
          const [allRes, availRes] = await Promise.all([
            axios.get(`${API}/books`, { ...authHeader(), params: { limit: 1 } }),
            axios.get(`${API}/books`, { ...authHeader(), params: { limit: 1, availability: "available" } }),
          ]);
          const total = allRes.data.pagination?.total || 0;
          const available = availRes.data.pagination?.total || 0;
          setSimpleStats({ total, available, unavailable: total - available });
        }
      } catch (err) {
        // leave stats at defaults
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isStaff]);

  if (loading) {
    return <div className="dashboard-container text-center text-muted py-5">Loading...</div>;
  }

  if (!isStaff) {
    return (
      <div className="dashboard-container">
        <div className="mb-4">
          <h2 className="fw-bold">Library Dashboard</h2>
          <p className="text-muted">Overview of the book catalog</p>
        </div>
        <div className="row g-3">
          <div className="col-md-4">
            <div className="stat-card">
              <div><p>Total Books</p><h3>{simpleStats.total}</h3></div>
              <div className="stat-icon blue"><FaBook /></div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="stat-card">
              <div><p>Available</p><h3>{simpleStats.available}</h3></div>
              <div className="stat-icon green"><FaCheckCircle /></div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="stat-card">
              <div><p>Unavailable</p><h3>{simpleStats.unavailable}</h3></div>
              <div className="stat-icon orange"><FaExclamationCircle /></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { cards, monthlyActivity, categoryUsage, mostBorrowedBooks, topReaders } = analytics || {};

  return (
    <div className="dashboard-container">
      <div className="mb-4">
        <h2 className="fw-bold">Library Dashboard</h2>
        <p className="text-muted">Overview and analytics</p>
      </div>

      {/* Summary cards */}
      <div className="row g-3 mb-4">
        <div className="col-md-4 col-lg-2">
          <div className="stat-card">
            <div><p>Total Books</p><h3>{cards?.totalBooks ?? 0}</h3></div>
            <div className="stat-icon blue"><FaBook /></div>
          </div>
        </div>
        <div className="col-md-4 col-lg-2">
          <div className="stat-card">
            <div><p>Available</p><h3>{cards?.availableBooks ?? 0}</h3></div>
            <div className="stat-icon green"><FaCheckCircle /></div>
          </div>
        </div>
        <div className="col-md-4 col-lg-2">
          <div className="stat-card">
            <div><p>Issued</p><h3>{cards?.issuedBooks ?? 0}</h3></div>
            <div className="stat-icon orange"><FaExclamationCircle /></div>
          </div>
        </div>
        <div className="col-md-4 col-lg-2">
          <div className="stat-card">
            <div><p>Reserved</p><h3>{cards?.reservedBooks ?? 0}</h3></div>
            <div className="stat-icon blue"><FaBookmark /></div>
          </div>
        </div>
        <div className="col-md-4 col-lg-2">
          <div className="stat-card">
            <div><p>Overdue</p><h3>{cards?.overdueBooks ?? 0}</h3></div>
            <div className="stat-icon orange"><FaExclamationTriangle /></div>
          </div>
        </div>
        <div className="col-md-4 col-lg-2">
          <div className="stat-card">
            <div><p>Lost</p><h3>{cards?.lostBooks ?? 0}</h3></div>
            <div className="stat-icon"><FaBan /></div>
          </div>
        </div>
      </div>

      <div className="row g-3 mb-4">
        {/* Monthly activity line chart */}
        <div className="col-lg-7">
          <div className="card custom-card p-3">
            <h6 className="fw-bold mb-3">Monthly Issues & Returns</h6>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={monthlyActivity || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="issued" stroke="#3b82f6" strokeWidth={2} name="Issued" />
                <Line type="monotone" dataKey="returned" stroke="#10b981" strokeWidth={2} name="Returned" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category usage bar chart */}
        <div className="col-lg-5">
          <div className="card custom-card p-3">
            <h6 className="fw-bold mb-3">Category Usage</h6>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={categoryUsage || []} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" allowDecimals={false} fontSize={12} />
                <YAxis type="category" dataKey="category" width={90} fontSize={11} />
                <Tooltip />
                <Bar dataKey="count" fill="#9333ea" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="row g-3">
        {/* Most borrowed books */}
        <div className="col-md-6">
          <div className="card custom-card p-3">
            <h6 className="fw-bold mb-3">Most Borrowed Books</h6>
            {!mostBorrowedBooks || mostBorrowedBooks.length === 0 ? (
              <p className="small text-muted mb-0">No issue data yet.</p>
            ) : (
              <table className="table table-sm mb-0">
                <tbody>
                  {mostBorrowedBooks.map((b, i) => (
                    <tr key={i}>
                      <td className="small">{b.title}</td>
                      <td className="small text-end fw-semibold">{b.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Top readers */}
        <div className="col-md-6">
          <div className="card custom-card p-3">
            <h6 className="fw-bold mb-3">Top Readers</h6>
            {!topReaders || topReaders.length === 0 ? (
              <p className="small text-muted mb-0">No issue data yet.</p>
            ) : (
              <table className="table table-sm mb-0">
                <tbody>
                  {topReaders.map((r, i) => (
                    <tr key={i}>
                      <td className="small">{r.name} <span className="text-muted">({r.role})</span></td>
                      <td className="small text-end fw-semibold">{r.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default LibraryStatsDashboard;