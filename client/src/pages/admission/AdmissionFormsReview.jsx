import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import {
  FaEye,
  FaCheckCircle,
  FaExclamationTriangle,
  FaTimesCircle,
  FaFileAlt,
  FaDownload,
} from "react-icons/fa";
import ConfirmDialog from "../../components/common_files/ConfirmDialog";
import "../admin/style/dashboard.css";
import "./style/enquiry.css";

const API = "http://localhost:5000/api";
const SERVER_ORIGIN = "http://localhost:5000";

const REVIEW_STATUS_OPTIONS = [
  "PENDING_VERIFICATION",
  "CORRECTION_REQUIRED",
  "VERIFIED",
  "ADMISSION_CONFIRMED",
];

const REVIEW_STATUS_LABELS = {
  PENDING_VERIFICATION: "Pending Verification",
  CORRECTION_REQUIRED: "Correction Required",
  VERIFIED: "Verified",
  ADMISSION_CONFIRMED: "Admission Confirmed",
};

const REVIEW_STATUS_CLASS = {
  PENDING_VERIFICATION: "status-new",
  CORRECTION_REQUIRED: "status-followup",
  VERIFIED: "status-approved",
  ADMISSION_CONFIRMED: "status-completed",
};

const DOCUMENT_LABELS = {
  photo: "Photo",
  signature: "Signature",
  aadhaarCard: "Aadhaar Card",
  marksheet: "Marksheet",
  leavingCertificate: "Leaving Certificate",
  migrationCertificate: "Migration Certificate",
};

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

function AdmissionFormsReview() {
  const [forms, setForms] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Correction / reject modal state
  const [noteModal, setNoteModal] = useState(null); // { form, action }
  const [noteText, setNoteText] = useState("");

  // Confirm dialog state (replaces window.confirm)
  const [confirmDialog, setConfirmDialog] = useState(null);

  const fetchForms = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API}/admission/form/all`, {
        ...authHeader(),
        params: { reviewStatus: statusFilter, page, limit: 15 },
      });
      if (res.data.success) {
        setForms(res.data.forms);
        setPagination(res.data.pagination);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load admission forms");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    fetchForms();
  }, [fetchForms]);

  const refreshAfterAction = async (updatedForm) => {
    await fetchForms();
    if (selected && updatedForm && selected._id === updatedForm._id) {
      setSelected(updatedForm);
    }
  };

  const runReviewAction = async (formId, action, notes) => {
    setActionLoading(true);
    try {
      const res = await axios.patch(
        `${API}/admission/form/${formId}/review`,
        { action, notes },
        authHeader()
      );
      await refreshAfterAction(res.data.admissionForm);
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed");
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerify = (form) => {
    setConfirmDialog({
      title: "Mark documents as verified?",
      message: `Confirms ${form.fullName}'s documents have been checked. No email is sent at this stage.`,
      confirmLabel: "Mark Verified",
      variant: "primary",
      onConfirm: async () => {
        const ok = await runReviewAction(form._id, "verify");
        if (ok) toast.success("Documents marked as verified");
      },
    });
  };

  const openNoteModal = (form, action) => {
    setNoteModal({ form, action });
    setNoteText("");
  };

  const handleNoteSubmit = async (e) => {
    e.preventDefault();
    const { form, action } = noteModal;
    const ok = await runReviewAction(form._id, action, noteText);
    if (ok) {
      setNoteModal(null);
      toast.success(action === "reject" ? "Admission rejected" : "Correction request sent to student");
    }
  };

  const handleConfirm = (form) => {
    setConfirmDialog({
      title: "Confirm this admission?",
      message: `This creates a student account for ${form.fullName} and emails them their login credentials. This action is final.`,
      confirmLabel: "Confirm Admission",
      variant: "primary",
      onConfirm: async () => {
        const ok = await runReviewAction(form._id, "confirm");
        if (ok) {
          toast.success(
            `${form.fullName}'s admission is confirmed. Login credentials emailed to ${form.email}.`
          );
        }
      },
    });
  };

  return (
    <div className="dashboard-container">
      <div className="students-header mb-4">
        <div>
          <h2 className="fw-bold">Admission Form Review</h2>
          <p className="text-muted mb-0">{pagination.total} forms submitted</p>
        </div>
      </div>

      {/* FILTER */}
      <div className="card custom-card mb-3 p-3">
        <div className="row g-2 align-items-center">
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
              {REVIEW_STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{REVIEW_STATUS_LABELS[s]}</option>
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
                <th>Course</th>
                <th>Submitted</th>
                <th>Review Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center text-muted py-4">Loading forms...</td></tr>
              ) : forms.length === 0 ? (
                <tr><td colSpan={6} className="text-center text-muted py-4">No admission forms submitted yet</td></tr>
              ) : (
                forms.map((form) => {
                  const isFinal = form.reviewStatus === "ADMISSION_CONFIRMED";
                  return (
                    <tr key={form._id}>
                      <td className="fw-medium">{form.enquiryId}</td>
                      <td>
                        <div className="fw-medium">{form.fullName}</div>
                        <div className="small text-muted">{form.email}</div>
                      </td>
                      <td className="small" style={{ maxWidth: "180px" }}>{form.selectedCourse}</td>
                      <td className="small text-nowrap">{new Date(form.createdAt).toLocaleDateString()}</td>
                      <td>
                        <span className={`status-badge ${REVIEW_STATUS_CLASS[form.reviewStatus]}`}>
                          {REVIEW_STATUS_LABELS[form.reviewStatus]}
                        </span>
                      </td>
                      <td className="text-nowrap">
                        <div className="d-flex gap-2 align-items-center">
                          <button className="icon-btn" title="Review Details" onClick={() => setSelected(form)}>
                            <FaEye />
                          </button>
                          {!isFinal && (
                            <>
                              <button
                                className="icon-btn approve"
                                title="Mark Verified"
                                disabled={actionLoading}
                                onClick={() => handleVerify(form)}
                              >
                                <FaCheckCircle />
                              </button>
                              <button
                                className="icon-btn"
                                title="Request Correction"
                                disabled={actionLoading}
                                onClick={() => openNoteModal(form, "request-correction")}
                                style={{ background: "#fef3c7", color: "#d97706" }}
                              >
                                <FaExclamationTriangle />
                              </button>
                              <button
                                className="icon-btn delete"
                                title="Reject"
                                disabled={actionLoading}
                                onClick={() => openNoteModal(form, "reject")}
                              >
                                <FaTimesCircle />
                              </button>
                            </>
                          )}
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
          <button className="btn btn-sm btn-outline-secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span className="align-self-center small text-muted">Page {page} of {pagination.pages}</span>
          <button className="btn btn-sm btn-outline-secondary" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}

      {/* REVIEW DETAILS MODAL */}
      {selected && (
        <div className="enquiry-modal-overlay" onClick={() => setSelected(null)}>
          <div className="enquiry-modal-card" style={{ width: "720px" }} onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">{selected.enquiryId} — {selected.fullName}</h5>
              <button className="btn-close" onClick={() => setSelected(null)}></button>
            </div>

            <div className="mb-3">
              <span className={`status-badge ${REVIEW_STATUS_CLASS[selected.reviewStatus]}`}>
                {REVIEW_STATUS_LABELS[selected.reviewStatus]}
              </span>
              {selected.correctionNotes && (
                <p className="small text-muted mt-2 mb-0">
                  <strong>Correction notes sent:</strong> {selected.correctionNotes}
                </p>
              )}
            </div>

            <div className="row g-3 small mb-3">
              <div className="col-6"><strong>DOB:</strong><br />{selected.dob ? new Date(selected.dob).toLocaleDateString() : "-"}</div>
              <div className="col-6"><strong>Gender:</strong><br />{selected.gender}</div>
              <div className="col-6"><strong>Mobile:</strong><br />{selected.mobile}</div>
              <div className="col-6"><strong>Email:</strong><br />{selected.email}</div>
              <div className="col-12"><strong>Address:</strong><br />{selected.address}</div>
              <div className="col-6"><strong>Course:</strong><br />{selected.selectedCourse}</div>
              <div className="col-6"><strong>Specialization:</strong><br />{selected.specialization || "-"}</div>
              <div className="col-6"><strong>Father's Name:</strong><br />{selected.fatherName}</div>
              <div className="col-6"><strong>Mother's Name:</strong><br />{selected.motherName}</div>
            </div>

            <hr />
            <h6 className="fw-bold mb-3">Academic Details</h6>
            <div className="row g-3 small mb-3">
              <div className="col-12">
                <strong>SSC:</strong> {selected.ssc?.schoolName || "-"} ({selected.ssc?.board || "-"}) — {selected.ssc?.percentage ?? "-"}% ({selected.ssc?.passingYear || "-"})
              </div>
              <div className="col-12">
                <strong>HSC:</strong> {selected.hsc?.collegeName || "-"} ({selected.hsc?.board || "-"}) — {selected.hsc?.percentage ?? "-"}% ({selected.hsc?.passingYear || "-"})
              </div>
              <div className="col-12">
                <strong>Graduation:</strong> {selected.graduation?.collegeName || "-"} ({selected.graduation?.university || "-"}) — {selected.graduation?.percentage ?? "-"}% ({selected.graduation?.passingYear || "-"})
              </div>
            </div>

            <hr />
            <h6 className="fw-bold mb-3">Documents</h6>
            <div className="row g-2 mb-3">
              {Object.entries(DOCUMENT_LABELS).map(([key, label]) => {
                const doc = selected.documents?.[key];
                return (
                  <div className="col-6" key={key}>
                    <div className="d-flex align-items-center justify-content-between border rounded p-2">
                      <span className="small d-flex align-items-center gap-2">
                        <FaFileAlt className="text-muted" /> {label}
                      </span>
                      {doc?.path ? (
                        <a
                          href={`${SERVER_ORIGIN}${doc.path}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="small text-primary"
                        >
                          <FaDownload /> View
                        </a>
                      ) : (
                        <span className="small text-muted">Missing</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {selected.reviewStatus !== "ADMISSION_CONFIRMED" && (
              <div className="d-flex gap-2 flex-wrap mt-3">
                <button
                  className="btn btn-sm text-white"
                  style={{ background: "#16a34a", borderRadius: "8px" }}
                  disabled={actionLoading}
                  onClick={() => handleVerify(selected)}
                >
                  Mark Verified
                </button>
                <button
                  className="btn btn-sm text-white"
                  style={{ background: "#d97706", borderRadius: "8px" }}
                  disabled={actionLoading}
                  onClick={() => openNoteModal(selected, "request-correction")}
                >
                  Request Correction
                </button>
                <button
                  className="btn btn-sm text-white"
                  style={{ background: "#3b82f6", borderRadius: "8px" }}
                  disabled={actionLoading}
                  onClick={() => handleConfirm(selected)}
                >
                  Confirm Admission
                </button>
                <button
                  className="btn btn-sm btn-danger"
                  style={{ borderRadius: "8px" }}
                  disabled={actionLoading}
                  onClick={() => openNoteModal(selected, "reject")}
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CORRECTION / REJECT NOTES MODAL */}
      {noteModal && (
        <div className="enquiry-modal-overlay" onClick={() => setNoteModal(null)}>
          <div className="enquiry-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">
                {noteModal.action === "reject" ? "Reject Admission" : "Request Correction"} — {noteModal.form.fullName}
              </h5>
              <button className="btn-close" onClick={() => setNoteModal(null)}></button>
            </div>
            <form onSubmit={handleNoteSubmit}>
              <div className="mb-3">
                <label className="form-label fw-medium small">
                  {noteModal.action === "reject" ? "Reason (sent to student)" : "What needs correction? (sent to student)"}
                </label>
                <textarea
                  className="form-control"
                  rows="4"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder={
                    noteModal.action === "reject"
                      ? "e.g. Documents do not meet eligibility requirements"
                      : "e.g. Marksheet image is blurry, please re-upload"
                  }
                />
              </div>
              <button
                type="submit"
                className={`btn w-100 ${noteModal.action === "reject" ? "btn-danger" : "text-white"}`}
                style={noteModal.action === "reject" ? { borderRadius: "10px" } : { background: "#d97706", borderRadius: "10px" }}
                disabled={actionLoading}
              >
                {actionLoading ? "Submitting..." : noteModal.action === "reject" ? "Confirm Rejection" : "Send Correction Request"}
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

export default AdmissionFormsReview;
