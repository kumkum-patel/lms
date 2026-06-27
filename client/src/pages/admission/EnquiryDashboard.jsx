import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import {
  FaSearch,
  FaTrash,
  FaEye,
  FaPhoneAlt,
  FaWhatsapp,
  FaEnvelope,
  FaCheckCircle,
  FaTimesCircle,
  FaFileExcel,
  FaFilePdf,
} from "react-icons/fa";
import ConfirmDialog from "../../components/common_files/ConfirmDialog";
import { exportEnquiriesToExcel, exportEnquiriesToPDF } from "../../utils/admissionExport";
import "../admin/style/dashboard.css";
import "./style/enquiry.css";

const API = "http://localhost:5000/api";

// Statuses an officer can set directly from the dropdown.
// APPROVED / REJECTED are excluded here because they trigger side
// effects (token generation + email) and are handled by their own
// dedicated buttons instead.
const STATUS_OPTIONS = ["NEW", "CONTACTED", "FOLLOW_UP", "ADMISSION_COMPLETED"];

const ALL_STATUSES = [
  "NEW",
  "CONTACTED",
  "FOLLOW_UP",
  "APPROVED",
  "REJECTED",
  "ADMISSION_COMPLETED",
];

const STATUS_LABELS = {
  NEW: "New",
  CONTACTED: "Contacted",
  FOLLOW_UP: "Follow Up",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  ADMISSION_COMPLETED: "Admission Completed",
};

const STATUS_CLASS = {
  NEW: "status-new",
  CONTACTED: "status-contacted",
  FOLLOW_UP: "status-followup",
  APPROVED: "status-approved",
  REJECTED: "status-rejected",
  ADMISSION_COMPLETED: "status-completed",
};

const COMM_ICON = {
  EMAIL: <FaEnvelope />,
  WHATSAPP: <FaWhatsapp />,
  CALL: <FaPhoneAlt />,
  NOTE: "📝",
};

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

function EnquiryDashboard() {
  const [enquiries, setEnquiries] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null); // for view-details modal
  const [detailsTab, setDetailsTab] = useState("info"); // "info" | "history"
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // Email composer modal state
  const [emailTarget, setEmailTarget] = useState(null);
  const [emailSubject, setEmailSubject] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);

  // Reject modal state
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejecting, setRejecting] = useState(false);

  // Confirm dialog state (replaces window.confirm)
  const [confirmDialog, setConfirmDialog] = useState(null);

  const fetchEnquiries = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API}/enquiries`, {
        ...authHeader(),
        params: { search, status: statusFilter, page, limit: 15 },
      });
      if (res.data.success) {
        setEnquiries(res.data.enquiries);
        setPagination(res.data.pagination);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load enquiries");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    fetchEnquiries();
  }, [fetchEnquiries]);

  // Debounce search so we don't fire a request on every keystroke
  const [searchInput, setSearchInput] = useState("");
  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setSearch(searchInput);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  // ── Refresh helper that also updates an open details modal ─────
  const refreshAfterAction = async (updatedEnquiry) => {
    await fetchEnquiries();
    if (selected && updatedEnquiry && selected._id === updatedEnquiry._id) {
      setSelected(updatedEnquiry);
    }
  };

  const handleStatusChange = async (id, status) => {
    setActionLoadingId(id);
    try {
      const res = await axios.patch(`${API}/enquiries/${id}/status`, { status }, authHeader());
      await refreshAfterAction(res.data.enquiry);
      toast.success(`Status updated to ${STATUS_LABELS[status] || status}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update status");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDelete = (id) => {
    setConfirmDialog({
      title: "Delete this enquiry?",
      message: "This action cannot be undone.",
      confirmLabel: "Delete",
      variant: "danger",
      onConfirm: async () => {
        try {
          await axios.delete(`${API}/enquiries/${id}`, authHeader());
          fetchEnquiries();
          toast.success("Enquiry deleted");
        } catch (err) {
          toast.error(err.response?.data?.message || "Failed to delete enquiry");
        }
      },
    });
  };

  // ── Phase 4: log a communication entry ──────────────────────────
  const logCommunication = async (id, mode, message = "") => {
    try {
      const res = await axios.post(
        `${API}/enquiries/${id}/communications`,
        { mode, message },
        authHeader()
      );
      await refreshAfterAction(res.data.enquiry);
    } catch (err) {
      // Logging failures shouldn't block the underlying action (call/whatsapp
      // already happened in the user's OS) — just surface quietly.
      console.error("Failed to log communication:", err);
    }
  };

  const handleCall = (en) => {
    logCommunication(en._id, "CALL", `Called ${en.mobile}`);
  };

  const openWhatsApp = (en) => {
    const number = en.whatsapp || en.mobile;
    if (!number) return;
    const message = encodeURIComponent(
      `Hi ${en.studentName}, thank you for your enquiry with ATSS College. We'd love to help with your admission!`
    );
    window.open(`https://wa.me/91${number}?text=${message}`, "_blank");
    logCommunication(en._id, "WHATSAPP", "Opened WhatsApp chat");
  };

  // ── Phase 4: send email composer ────────────────────────────────
  const openEmailComposer = (en, presetSubject = "", presetMessage = "") => {
    setEmailTarget(en);
    setEmailSubject(presetSubject);
    setEmailMessage(presetMessage);
  };

  const handleSendEmail = async (e) => {
    e.preventDefault();
    if (!emailSubject.trim() || !emailMessage.trim()) return;

    setSendingEmail(true);
    try {
      const res = await axios.post(
        `${API}/email/send`,
        { enquiryId: emailTarget._id, subject: emailSubject, message: emailMessage },
        authHeader()
      );
      await refreshAfterAction(res.data.enquiry);
      setEmailTarget(null);
      toast.success("Email sent and logged");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send email");
    } finally {
      setSendingEmail(false);
    }
  };

  // ── Phase 5: approve / reject ────────────────────────────────────
  const handleApprove = (en) => {
    setConfirmDialog({
      title: "Approve this enquiry?",
      message: `${en.studentName} will receive an email with a secure link to complete their admission form.`,
      confirmLabel: "Approve",
      variant: "primary",
      onConfirm: async () => {
        setActionLoadingId(en._id);
        try {
          const res = await axios.post(`${API}/admission/approve/${en._id}`, {}, authHeader());
          await refreshAfterAction(res.data.enquiry);
          toast.success(res.data.message);
        } catch (err) {
          toast.error(err.response?.data?.message || "Failed to approve enquiry");
        } finally {
          setActionLoadingId(null);
        }
      },
    });
  };

  const openRejectModal = (en) => {
    setRejectTarget(en);
    setRejectReason("");
  };

  const handleReject = async (e) => {
    e.preventDefault();
    setRejecting(true);
    try {
      const res = await axios.post(
        `${API}/admission/reject/${rejectTarget._id}`,
        { reason: rejectReason },
        authHeader()
      );
      await refreshAfterAction(res.data.enquiry);
      setRejectTarget(null);
      toast.success("Enquiry rejected");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to reject enquiry");
    } finally {
      setRejecting(false);
    }
  };

  // ── Phase 12: export — fetches the FULL filtered set (not just the
  // current page) before exporting, since officers expect "export"
  // to mean everything matching their filter, not just what's visible. ──
  const [exporting, setExporting] = useState(false);

  const fetchAllMatching = async () => {
    const res = await axios.get(`${API}/enquiries`, {
      ...authHeader(),
      params: { search, status: statusFilter, page: 1, limit: 1000 },
    });
    return res.data.success ? res.data.enquiries : [];
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const all = await fetchAllMatching();
      if (all.length === 0) {
        toast.info("No enquiries to export");
        return;
      }
      exportEnquiriesToExcel(all);
      toast.success(`Exported ${all.length} enquiries to Excel`);
    } catch (err) {
      toast.error("Export failed");
    } finally {
      setExporting(false);
    }
  };

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const all = await fetchAllMatching();
      if (all.length === 0) {
        toast.info("No enquiries to export");
        return;
      }
      exportEnquiriesToPDF(all);
      toast.success(`Exported ${all.length} enquiries to PDF`);
    } catch (err) {
      toast.error("Export failed");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="dashboard-container">
      <div className="students-header mb-4">
        <div>
          <h2 className="fw-bold">Enquiry Management</h2>
          <p className="text-muted mb-0">{pagination.total} total enquiries</p>
        </div>
        <div className="d-flex gap-2">
          <button
            className="btn btn-sm btn-outline-success d-flex align-items-center gap-2"
            disabled={exporting}
            onClick={handleExportExcel}
          >
            <FaFileExcel /> Excel
          </button>
          <button
            className="btn btn-sm btn-outline-danger d-flex align-items-center gap-2"
            disabled={exporting}
            onClick={handleExportPDF}
          >
            <FaFilePdf /> PDF
          </button>
        </div>
      </div>

      {/* FILTERS */}
      <div className="card custom-card mb-3 p-3">
        <div className="row g-2 align-items-center">
          <div className="col-md-6">
            <div className="input-group">
              <span className="input-group-text bg-white">
                <FaSearch className="text-muted" />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Search by name, email, mobile, or enquiry ID..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-4">
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {/* TABLE */}
      <div className="table-box">
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th>Enquiry ID</th>
                <th>Student</th>
                <th>Contact</th>
                <th>Course</th>
                <th>Qualification</th>
                <th>%</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center text-muted py-4">
                    Loading enquiries...
                  </td>
                </tr>
              ) : enquiries.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center text-muted py-4">
                    No enquiries found
                  </td>
                </tr>
              ) : (
                enquiries.map((en) => {
                  const isFinal = en.status === "REJECTED" || en.status === "ADMISSION_COMPLETED";
                  return (
                    <tr key={en._id}>
                      <td className="text-nowrap">
                        <span className="fw-medium">{en.enquiryId}</span>
                      </td>
                      <td>
                        <div className="fw-medium">{en.studentName}</div>
                        <div className="small text-muted">{en.email}</div>
                      </td>
                      <td className="text-nowrap">
                        <div className="d-flex gap-2">
                          <a
                            href={`tel:${en.mobile}`}
                            title="Call"
                            className="contact-icon-btn"
                            onClick={() => handleCall(en)}
                          >
                            <FaPhoneAlt />
                          </a>
                          <button
                            className="contact-icon-btn whatsapp"
                            title="Open WhatsApp"
                            onClick={() => openWhatsApp(en)}
                          >
                            <FaWhatsapp />
                          </button>
                          <button
                            className="contact-icon-btn email"
                            title="Send Email"
                            onClick={() => openEmailComposer(en)}
                          >
                            <FaEnvelope />
                          </button>
                        </div>
                      </td>
                      <td style={{ maxWidth: "180px" }} className="small">
                        {en.courseInterested}
                      </td>
                      <td className="small">{en.previousQualification}</td>
                      <td>{en.percentage ?? "-"}</td>
                      <td className="small text-nowrap">
                        {new Date(en.createdAt).toLocaleDateString()}
                      </td>
                      <td>
                        <span className={`status-badge ${STATUS_CLASS[en.status]}`}>
                          {STATUS_LABELS[en.status]}
                        </span>
                      </td>
                      <td className="text-nowrap">
                        <div className="d-flex gap-2 align-items-center">
                          <button className="icon-btn" title="View Details" onClick={() => { setSelected(en); setDetailsTab("info"); }}>
                            <FaEye />
                          </button>

                          {!isFinal && (
                            <>
                              <button
                                className="icon-btn approve"
                                title="Approve"
                                disabled={actionLoadingId === en._id || en.status === "APPROVED"}
                                onClick={() => handleApprove(en)}
                              >
                                <FaCheckCircle />
                              </button>
                              <button
                                className="icon-btn delete"
                                title="Reject"
                                disabled={actionLoadingId === en._id}
                                onClick={() => openRejectModal(en)}
                              >
                                <FaTimesCircle />
                              </button>
                            </>
                          )}

                          <select
                            className="form-select form-select-sm status-select"
                            value={STATUS_OPTIONS.includes(en.status) ? en.status : ""}
                            disabled={actionLoadingId === en._id}
                            onChange={(e) => handleStatusChange(en._id, e.target.value)}
                          >
                            {!STATUS_OPTIONS.includes(en.status) && (
                              <option value="" disabled>
                                {STATUS_LABELS[en.status]}
                              </option>
                            )}
                            {STATUS_OPTIONS.map((s) => (
                              <option key={s} value={s}>
                                {STATUS_LABELS[s]}
                              </option>
                            ))}
                          </select>

                          <button className="icon-btn delete" title="Delete" onClick={() => handleDelete(en._id)}>
                            <FaTrash />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PAGINATION */}
      {pagination.pages > 1 && (
        <div className="d-flex justify-content-center gap-2 mt-3">
          <button
            className="btn btn-sm btn-outline-secondary"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>
          <span className="align-self-center small text-muted">
            Page {page} of {pagination.pages}
          </span>
          <button
            className="btn btn-sm btn-outline-secondary"
            disabled={page >= pagination.pages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      )}

      {/* VIEW DETAILS MODAL */}
      {selected && (
        <div className="enquiry-modal-overlay" onClick={() => setSelected(null)}>
          <div className="enquiry-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">{selected.enquiryId}</h5>
              <button className="btn-close" onClick={() => setSelected(null)}></button>
            </div>

            {/* Tabs */}
            <div className="d-flex gap-2 mb-3 modal-tabs">
              <button
                className={`modal-tab-btn ${detailsTab === "info" ? "active" : ""}`}
                onClick={() => setDetailsTab("info")}
              >
                Details
              </button>
              <button
                className={`modal-tab-btn ${detailsTab === "history" ? "active" : ""}`}
                onClick={() => setDetailsTab("history")}
              >
                Communication History ({selected.communications?.length || 0})
              </button>
            </div>

            {detailsTab === "info" ? (
              <div className="row g-3 small">
                <div className="col-6"><strong>Student Name:</strong><br />{selected.studentName}</div>
                <div className="col-6"><strong>Email:</strong><br />{selected.email}</div>
                <div className="col-6"><strong>Mobile:</strong><br />{selected.mobile}</div>
                <div className="col-6"><strong>WhatsApp:</strong><br />{selected.whatsapp || "-"}</div>
                <div className="col-12"><strong>Address:</strong><br />{selected.address || "-"}</div>
                <div className="col-6"><strong>Qualification:</strong><br />{selected.previousQualification}</div>
                <div className="col-6"><strong>Percentage/CGPA:</strong><br />{selected.percentage ?? "-"}</div>
                <div className="col-12"><strong>Course Interested:</strong><br />{selected.courseInterested}</div>
                <div className="col-6"><strong>Parent Name:</strong><br />{selected.parentName || "-"}</div>
                <div className="col-6"><strong>Parent Contact:</strong><br />{selected.parentContact || "-"}</div>
                <div className="col-12"><strong>Remarks:</strong><br />{selected.remarks || "-"}</div>
                {selected.status === "REJECTED" && selected.rejectionReason && (
                  <div className="col-12"><strong>Rejection Reason:</strong><br />{selected.rejectionReason}</div>
                )}
                <div className="col-6"><strong>Status:</strong><br />
                  <span className={`status-badge ${STATUS_CLASS[selected.status]}`}>
                    {STATUS_LABELS[selected.status]}
                  </span>
                </div>
                <div className="col-6"><strong>Submitted:</strong><br />{new Date(selected.createdAt).toLocaleString()}</div>
              </div>
            ) : (
              <div className="comm-history-list">
                {!selected.communications || selected.communications.length === 0 ? (
                  <p className="text-muted small text-center py-4">No communication logged yet.</p>
                ) : (
                  [...selected.communications]
                    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                    .map((c, idx) => (
                      <div className="comm-entry" key={c._id || idx}>
                        <div className={`comm-icon comm-${c.mode?.toLowerCase()}`}>
                          {COMM_ICON[c.mode] || "•"}
                        </div>
                        <div className="comm-body">
                          <div className="d-flex justify-content-between">
                            <span className="fw-medium small">{c.mode}</span>
                            <span className="text-muted small">
                              {c.createdAt ? new Date(c.createdAt).toLocaleString() : ""}
                            </span>
                          </div>
                          {c.message && <p className="small mb-1">{c.message}</p>}
                          {c.officerName && (
                            <p className="text-muted small mb-0">by {c.officerName}</p>
                          )}
                        </div>
                      </div>
                    ))
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SEND EMAIL COMPOSER MODAL */}
      {emailTarget && (
        <div className="enquiry-modal-overlay" onClick={() => !sendingEmail && setEmailTarget(null)}>
          <div className="enquiry-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Send Email — {emailTarget.studentName}</h5>
              <button className="btn-close" onClick={() => setEmailTarget(null)}></button>
            </div>

            <div className="mb-3 d-flex gap-2 flex-wrap">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() =>
                  openEmailComposer(
                    emailTarget,
                    "Counselling Session — Next Steps",
                    `Hi ${emailTarget.studentName},\n\nThank you for your interest in our institution. We'd love to schedule a counselling session to discuss your course options and answer any questions you may have.\n\nPlease let us know a time that works for you.`
                  )
                }
              >
                Counselling Template
              </button>
            </div>

            <form onSubmit={handleSendEmail}>
              <div className="mb-3">
                <label className="form-label fw-medium small">Subject</label>
                <input
                  type="text"
                  className="form-control"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label fw-medium small">Message</label>
                <textarea
                  className="form-control"
                  rows="6"
                  value={emailMessage}
                  onChange={(e) => setEmailMessage(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="btn text-white w-100"
                disabled={sendingEmail}
                style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "10px" }}
              >
                {sendingEmail ? "Sending..." : "Send Email"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* REJECT REASON MODAL */}
      {rejectTarget && (
        <div className="enquiry-modal-overlay" onClick={() => !rejecting && setRejectTarget(null)}>
          <div className="enquiry-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Reject Enquiry — {rejectTarget.studentName}</h5>
              <button className="btn-close" onClick={() => setRejectTarget(null)}></button>
            </div>
            <form onSubmit={handleReject}>
              <div className="mb-3">
                <label className="form-label fw-medium small">Reason (optional, included in the email to the student)</label>
                <textarea
                  className="form-control"
                  rows="4"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g. Does not meet minimum eligibility criteria"
                />
              </div>
              <button
                type="submit"
                className="btn btn-danger w-100"
                disabled={rejecting}
                style={{ borderRadius: "10px" }}
              >
                {rejecting ? "Rejecting..." : "Confirm Rejection"}
              </button>
            </form>
          </div>
        </div>
      )}
      {/* CONFIRM DIALOG */}
      {confirmDialog && (
        <ConfirmDialog {...confirmDialog} onCancel={() => setConfirmDialog(null)} />
      )}
    </div>
  );
}

export default EnquiryDashboard;
