import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaFileExport, FaFileExcel, FaFileCsv, FaFilePdf } from "react-icons/fa";
import "../admin/style/dashboard.css";
import "./style/library.css";

const API = "http://localhost:5000/api/library";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const FORMATS = [
  { key: "xlsx", label: "Excel", icon: <FaFileExcel />, color: "#10b981" },
  { key: "csv", label: "CSV", icon: <FaFileCsv />, color: "#3b82f6" },
  { key: "pdf", label: "PDF", icon: <FaFilePdf />, color: "#dc2626" },
];

function ExportReports() {
  const [reportTypes, setReportTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingKey, setDownloadingKey] = useState(null);

  useEffect(() => {
    const fetchTypes = async () => {
      try {
        const res = await axios.get(`${API}/reports`, authHeader());
        setReportTypes(res.data.reportTypes || []);
      } catch (err) {
        toast.error("Failed to load report types");
      } finally {
        setLoading(false);
      }
    };
    fetchTypes();
  }, []);

  const handleExport = async (reportKey, format) => {
    const downloadId = `${reportKey}-${format}`;
    setDownloadingKey(downloadId);
    try {
      const res = await axios.get(`${API}/reports/${reportKey}/export`, {
        ...authHeader(),
        params: { format },
        responseType: "blob",
      });

      const extensionMap = { xlsx: "xlsx", csv: "csv", pdf: "pdf" };
      const filename = `${reportKey}_report.${extensionMap[format]}`;

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success(`${format.toUpperCase()} downloaded`);
    } catch (err) {
      toast.error("Failed to generate report");
    } finally {
      setDownloadingKey(null);
    }
  };

  if (loading) return <div className="dashboard-container text-center text-muted py-5">Loading...</div>;

  return (
    <div className="dashboard-container">
      <div className="students-header mb-4">
        <div>
          <h2 className="fw-bold"><FaFileExport className="me-2" />Export Reports</h2>
          <p className="text-muted mb-0">Download library data in Excel, CSV, or PDF format</p>
        </div>
      </div>

      <div className="row g-3">
        {reportTypes.map((rt) => (
          <div className="col-md-6 col-lg-4" key={rt.key}>
            <div className="card custom-card p-3">
              <h6 className="fw-bold mb-3">{rt.label}</h6>
              <div className="d-flex gap-2">
                {FORMATS.map((f) => {
                  const downloadId = `${rt.key}-${f.key}`;
                  const isDownloading = downloadingKey === downloadId;
                  return (
                    <button
                      key={f.key}
                      className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1 flex-fill justify-content-center"
                      style={{ color: f.color, borderColor: f.color }}
                      onClick={() => handleExport(rt.key, f.key)}
                      disabled={isDownloading}
                    >
                      {f.icon} {isDownloading ? "..." : f.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ExportReports;