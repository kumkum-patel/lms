import React, { useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaFileExcel, FaDownload, FaUpload, FaCheckCircle, FaTimesCircle, FaExclamationTriangle } from "react-icons/fa";

const API = "http://localhost:5000/api/library";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const STATUS_ICON = {
  created: <FaCheckCircle className="text-success" />,
  "created-with-warnings": <FaExclamationTriangle className="text-warning" />,
  failed: <FaTimesCircle className="text-danger" />,
};

function BulkImportModal({ onClose, onImportComplete }) {
  const [file, setFile] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);

  const handleDownloadTemplate = async () => {
    setDownloading(true);
    try {
      const res = await axios.get(`${API}/books/bulk-import/template`, {
        ...authHeader(),
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "book-import-template.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error("Failed to download template");
    } finally {
      setDownloading(false);
    }
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (!selected.name.toLowerCase().endsWith(".xlsx")) {
      toast.error("Please select a .xlsx file");
      return;
    }
    setFile(selected);
    setResult(null);
  };

  const handleImport = async () => {
    if (!file) {
      toast.error("Please choose a file first");
      return;
    }
    setImporting(true);
    setResult(null);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await axios.post(`${API}/books/bulk-import`, formData, authHeader());

      setResult(res.data);
      if (res.data.created > 0) {
        toast.success(`${res.data.created} book${res.data.created === 1 ? "" : "s"} imported`);
        onImportComplete?.();
      }
      if (res.data.failed > 0) {
        toast.warning(`${res.data.failed} row${res.data.failed === 1 ? "" : "s"} failed — see details below`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Import failed");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="enquiry-modal-overlay" onClick={onClose}>
      <div
        className="enquiry-modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "640px", width: "95%" }}
      >
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold mb-0">
            <FaFileExcel className="me-2 text-success" /> Bulk Import Books
          </h5>
          <button className="btn-close" onClick={onClose}></button>
        </div>

        <p className="text-muted small mb-3">
          Download the template, fill in your book details, then upload it here.
          Categories, authors, and publishers that don't exist yet will be created automatically.
        </p>

        <div className="d-flex gap-2 mb-4">
          <button
            className="btn btn-outline-secondary d-flex align-items-center gap-2"
            onClick={handleDownloadTemplate}
            disabled={downloading}
          >
            <FaDownload /> {downloading ? "Downloading..." : "Download Template"}
          </button>
        </div>

        <div className="mb-3">
          <label className="form-label small fw-bold">Upload filled-in .xlsx file</label>
          <input
            type="file"
            accept=".xlsx"
            className="form-control"
            onChange={handleFileChange}
          />
          {file && <p className="small text-muted mt-1 mb-0">Selected: {file.name}</p>}
        </div>

        <button
          className="btn text-white d-flex align-items-center gap-2 mb-3"
          style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "10px" }}
          onClick={handleImport}
          disabled={!file || importing}
        >
          <FaUpload /> {importing ? "Importing..." : "Upload & Import"}
        </button>

        {result && (
          <div className="mt-3">
            <div className="d-flex gap-3 mb-2">
              <span className="badge bg-success">{result.created} created</span>
              <span className="badge bg-danger">{result.failed} failed</span>
            </div>
            <div style={{ maxHeight: "260px", overflowY: "auto" }}>
              <table className="table table-sm">
                <thead>
                  <tr>
                    <th></th>
                    <th>Row</th>
                    <th>Title</th>
                    <th>Message</th>
                  </tr>
                </thead>
                <tbody>
                  {result.results.map((r, idx) => (
                    <tr key={idx}>
                      <td>{STATUS_ICON[r.status]}</td>
                      <td className="small">{r.row}</td>
                      <td className="small">{r.title}</td>
                      <td className="small text-muted">{r.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default BulkImportModal;