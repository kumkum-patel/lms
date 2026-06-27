
import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
import {
  FaCheckCircle,
  FaExclamationTriangle,
  FaCloudUploadAlt,
  FaFileAlt,
} from "react-icons/fa";

const API = "http://localhost:5000/api";

const COURSES = [
  "Bachelor of Business Administration [BBA]",
  "Bachelor of Business Administration in Computer Application [BBA(CA)]",
  "Bachelor of Commerce (Business Management) [BCOM(BM)]",
  "Bachelor of Commerce in Computer Application [BCOM(CA)]",
  "Bachelor of Computer Science [BSC(CS)]",
  "Bachelor of Science (Artificial Intelligence & Machine Learning) [BSC(AI&ML)]",
  "Master of Science (Computer Science) [M.Sc CS]",
  "Master of Science (Data Science) [M.Sc DS]",
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png"];
const DOC_TYPES   = [...IMAGE_TYPES, "application/pdf"];
const MAX_IMAGE_MB = 2;
const MAX_DOC_MB   = 5;

const DOCUMENT_FIELDS = [
  { key: "photo",               label: "Passport-size Photo",  types: IMAGE_TYPES, maxMb: MAX_IMAGE_MB, hint: "JPG/PNG, max 2MB" },
  { key: "signature",           label: "Signature",            types: IMAGE_TYPES, maxMb: MAX_IMAGE_MB, hint: "JPG/PNG, max 2MB" },
  { key: "aadhaarCard",         label: "Aadhaar Card",         types: DOC_TYPES,   maxMb: MAX_DOC_MB,   hint: "JPG/PNG/PDF, max 5MB" },
  { key: "marksheet",           label: "Marksheet",            types: DOC_TYPES,   maxMb: MAX_DOC_MB,   hint: "JPG/PNG/PDF, max 5MB" },
  { key: "leavingCertificate",  label: "Leaving Certificate",  types: DOC_TYPES,   maxMb: MAX_DOC_MB,   hint: "JPG/PNG/PDF, max 5MB" },
  { key: "migrationCertificate",label: "Migration Certificate",types: DOC_TYPES,   maxMb: MAX_DOC_MB,   hint: "JPG/PNG/PDF, max 5MB" },
];

const initialForm = {
  fullName: "",
  dob: "",
  gender: "",
  bloodGroup: "",
  nationality: "Indian",

  mobile: "",
  alternateMobile: "",
  email: "",
  address: "",

  sscSchoolName: "",
  sscBoard: "",
  sscPercentage: "",
  sscPassingYear: "",

  hscCollegeName: "",
  hscBoard: "",
  hscPercentage: "",
  hscPassingYear: "",

  gradCollegeName: "",
  gradUniversity: "",
  gradPercentage: "",
  gradPassingYear: "",

  selectedCourse: "",
  specialization: "",

  fatherName: "",
  motherName: "",
  parentContact: "",
  primaryParentName: "",
  primaryParentEmail: "",
  primaryParentRelationship: "Father",
};

// ── Reusable Email OTP block ─────────────────────────────────────
// Works for both student email and parent email.
// Props:
//   label       — field label shown above the input
//   value       — current email string
//   onChange    — (newEmail: string) => void   (called when user types)
//   verified    — boolean
//   setVerified — (bool) => void
//   purpose     — "student" | "parent"  (sent to backend)
//   required    — whether the field is required (default true)
// ────────────────────────────────────────────────────────────────
function EmailVerifyBlock({ label, value, onChange, verified, setVerified, purpose, required = true }) {
  const [otpSent,   setOtpSent]   = useState(false);
  const [otpValue,  setOtpValue]  = useState("");
  const [sending,   setSending]   = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error,     setError]     = useState("");
  const [countdown, setCountdown] = useState(0);

  const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  const startCountdown = () => {
    setCountdown(60);
    const t = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) { clearInterval(t); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  const handleEmailChange = (e) => {
    onChange(e.target.value);
    // Reset verification whenever the address changes
    if (verified)  setVerified(false);
    if (otpSent)   setOtpSent(false);
    setOtpValue("");
    setError("");
  };

  const sendOtp = async () => {
    setError("");
    if (!isValidEmail(value)) { setError("Enter a valid email address first"); return; }
    setSending(true);
    try {
      await axios.post(`${API}/otp/send-email-otp`, { email: value, purpose });
      setOtpSent(true);
      startCountdown();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to send OTP");
    } finally {
      setSending(false);
    }
  };

  const verifyOtp = async () => {
    setError("");
    if (otpValue.length !== 6) { setError("Enter 6-digit OTP"); return; }
    setVerifying(true);
    try {
      await axios.post(`${API}/otp/verify-email-otp`, { email: value, otp: otpValue });
      setVerified(true);
      setOtpSent(false);
      setOtpValue("");
    } catch (err) {
      setError(err.response?.data?.message || "Invalid OTP");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div>
      <label className="form-label fw-medium">
        {label} {required && "*"}
      </label>

      {/* Email input + Send OTP / Verified badge */}
      <div className="d-flex gap-2 align-items-center">
        <input
          type="email"
          className="form-control"
          style={{ borderColor: verified ? "#22c55e" : undefined }}
          value={value}
          onChange={handleEmailChange}
          placeholder="example@email.com"
          required={required}
        />
        {verified ? (
          <span style={{ whiteSpace: "nowrap", color: "#22c55e", fontWeight: 600, fontSize: "14px", minWidth: "100px" }}>
            ✅ Verified
          </span>
        ) : (
          <button
            type="button"
            className="btn btn-outline-primary btn-sm"
            style={{ whiteSpace: "nowrap", minWidth: "100px" }}
            onClick={sendOtp}
            disabled={sending || countdown > 0 || !isValidEmail(value)}
          >
            {sending ? (
              <span className="spinner-border spinner-border-sm" />
            ) : countdown > 0 ? (
              `Resend (${countdown}s)`
            ) : otpSent ? (
              "Resend OTP"
            ) : (
              "Send OTP"
            )}
          </button>
        )}
      </div>

      {/* OTP input — shown after send, before verify */}
      {otpSent && !verified && (
        <div className="d-flex gap-2 mt-2 align-items-center">
          <input
            type="text"
            inputMode="numeric"
            className="form-control"
            placeholder="Enter 6-digit OTP"
            maxLength={6}
            value={otpValue}
            onChange={(e) => setOtpValue(e.target.value.replace(/\D/g, "").slice(0, 6))}
            style={{ maxWidth: "200px" }}
          />
          <button
            type="button"
            className="btn btn-success btn-sm"
            onClick={verifyOtp}
            disabled={verifying || otpValue.length !== 6}
          >
            {verifying ? <span className="spinner-border spinner-border-sm" /> : "Verify"}
          </button>
        </div>
      )}

      {error && <div className="text-danger mt-1" style={{ fontSize: "13px" }}>{error}</div>}

      {otpSent && !verified && (
        <div className="form-text mt-1">OTP sent to {value} — valid for 10 minutes</div>
      )}
    </div>
  );
}

// ── Main AdmissionForm Component ─────────────────────────────────
function AdmissionForm() {
  const { token } = useParams();

  const [verifying,       setVerifying]       = useState(true);
  const [verifyError,     setVerifyError]     = useState("");
  const [alreadySubmitted,setAlreadySubmitted]= useState(false);
  const [enquiryInfo,     setEnquiryInfo]     = useState(null);

  const [formData,    setFormData]    = useState(initialForm);
  const [files,       setFiles]       = useState({});
  const [fileErrors,  setFileErrors]  = useState({});
  const [errors,      setErrors]      = useState({});
  const [submitting,  setSubmitting]  = useState(false);
  const [serverError, setServerError] = useState("");
  const [submitted,   setSubmitted]   = useState(false);

  // OTP verification state — kept outside formData so EmailVerifyBlock can reset them independently
  const [studentEmailVerified, setStudentEmailVerified] = useState(false);
  const [parentEmailVerified,  setParentEmailVerified]  = useState(false);

  // ── Verify token + prefill on mount ───────────────────────────
  useEffect(() => {
    const verify = async () => {
      try {
        const res = await axios.get(`${API}/admission/form/prefill/${token}`);
        if (res.data.success) {
          setEnquiryInfo(res.data.enquiry);
          setAlreadySubmitted(res.data.alreadySubmitted);
          setFormData((prev) => ({
            ...prev,
            fullName:       res.data.enquiry.studentName    || "",
            mobile:         res.data.enquiry.mobile         || "",
            email:          res.data.enquiry.email          || "",
            selectedCourse: res.data.enquiry.courseInterested || "",
          }));
        }
      } catch (err) {
        setVerifyError(err.response?.data?.message || "Unable to verify this admission link.");
      } finally {
        setVerifying(false);
      }
    };
    verify();
  }, [token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // ── Client-side file validation ────────────────────────────────
  const handleFileChange = (field, types, maxMb) => (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!types.includes(file.type)) {
      setFileErrors((prev) => ({
        ...prev,
        [field]: types === IMAGE_TYPES ? "Only JPG/PNG images are allowed" : "Only JPG, PNG, or PDF files are allowed",
      }));
      e.target.value = "";
      return;
    }

    if (file.size > maxMb * 1024 * 1024) {
      setFileErrors((prev) => ({ ...prev, [field]: `File must be ${maxMb}MB or smaller` }));
      e.target.value = "";
      return;
    }

    setFileErrors((prev) => ({ ...prev, [field]: "" }));
    setFiles((prev) => ({ ...prev, [field]: file }));
  };

  // ── Validation ─────────────────────────────────────────────────
  const validate = () => {
    const next = {};

    if (!formData.fullName.trim()) next.fullName = "Full name is required";
    if (!formData.dob)             next.dob      = "Date of birth is required";
    if (!formData.gender)          next.gender   = "Gender is required";

    if (!/^[0-9]{10}$/.test(formData.mobile)) next.mobile = "Enter a valid 10-digit mobile number";
    if (formData.alternateMobile && !/^[0-9]{10}$/.test(formData.alternateMobile)) {
      next.alternateMobile = "Enter a valid 10-digit number";
    }

    if (!/^\S+@\S+\.\S+$/.test(formData.email)) {
      next.email = "Enter a valid email address";
    } else if (!studentEmailVerified) {
      next.email = "Please verify your email via OTP before submitting";
    }

    if (!formData.address.trim())     next.address       = "Address is required";
    if (!formData.selectedCourse)     next.selectedCourse= "Please select a course";
    if (!formData.fatherName.trim())  next.fatherName    = "Father's name is required";
    if (!formData.motherName.trim())  next.motherName    = "Mother's name is required";
    if (!/^[0-9]{10}$/.test(formData.parentContact)) next.parentContact = "Enter a valid 10-digit number";

    if (formData.primaryParentEmail) {
      if (!/^\S+@\S+\.\S+$/.test(formData.primaryParentEmail)) {
        next.primaryParentEmail = "Enter a valid email address";
      } else if (!parentEmailVerified) {
        next.primaryParentEmail = "Please verify the parent email via OTP before submitting";
      }
    }

    const missingDocs = DOCUMENT_FIELDS.filter((d) => !files[d.key]);
    if (missingDocs.length > 0) {
      next.documents = `Please upload: ${missingDocs.map((d) => d.label).join(", ")}`;
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        if (value !== "" && value !== undefined) fd.append(key, value);
      });
      // Pass verified flags to backend so it can trust them
      fd.append("studentEmailVerified", studentEmailVerified);
      fd.append("parentEmailVerified",  parentEmailVerified);
      Object.entries(files).forEach(([key, file]) => fd.append(key, file));

      const res = await axios.post(`${API}/admission/form/${token}`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (res.data.success) {
        setSubmitted(true);
      } else {
        setServerError(res.data.message || "Submission failed. Please try again.");
      }
    } catch (err) {
      setServerError(err.response?.data?.message || "Server error — please try again in a moment.");
    } finally {
      setSubmitting(false);
    }
  };

  // ── LOADING ────────────────────────────────────────────────────
  if (verifying) {
    return (
      <div className="d-flex align-items-center justify-content-center" style={{ minHeight: "60vh" }}>
        <p className="text-muted">Verifying your admission link...</p>
      </div>
    );
  }

  // ── INVALID TOKEN ──────────────────────────────────────────────
  if (verifyError) {
    return (
      <div className="container py-5 text-center" style={{ minHeight: "60vh" }}>
        <FaExclamationTriangle size={40} className="text-danger mb-3" />
        <h4 className="fw-bold">{verifyError}</h4>
        <p className="text-muted">Please contact the admissions office if you believe this is a mistake.</p>
        <Link to="/home" className="btn btn-primary mt-2" style={{ borderRadius: "10px" }}>Back to Home</Link>
      </div>
    );
  }

  // ── ALREADY SUBMITTED ──────────────────────────────────────────
  if (alreadySubmitted && !submitted) {
    return (
      <div className="container py-5 text-center" style={{ minHeight: "60vh" }}>
        <FaCheckCircle size={40} className="text-success mb-3" />
        <h4 className="fw-bold">You've already submitted your admission form</h4>
        <p className="text-muted">Our admissions team is reviewing it. We'll be in touch soon.</p>
        <Link to="/home" className="btn btn-primary mt-2" style={{ borderRadius: "10px" }}>Back to Home</Link>
      </div>
    );
  }

  // ── SUCCESS ────────────────────────────────────────────────────
  if (submitted) {
    return (
      <div className="container py-5" style={{ minHeight: "60vh" }}>
        <div className="row justify-content-center">
          <div className="col-lg-6">
            <div className="card shadow border-0 text-center p-5" style={{ borderRadius: "20px" }}>
              <FaCheckCircle size={50} className="text-success mb-3 mx-auto" />
              <h3 className="fw-bold mb-2">Admission Form Submitted!</h3>
              <p className="text-muted">
                Thank you, {formData.fullName}. Our team will review your documents and get back to you shortly.
              </p>
              <Link to="/home" className="btn btn-primary mt-3" style={{ borderRadius: "10px" }}>Back to Home</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── FORM ───────────────────────────────────────────────────────
  return (
    <div style={{ background: "#f5f7fb", minHeight: "100vh" }}>
      <div className="text-center text-white py-5" style={{ background: "linear-gradient(90deg,#3b82f6,#a855f7)" }}>
        <h1 className="fw-bold display-6">Admission Form</h1>
        <p className="lead mb-0">
          {enquiryInfo?.enquiryId ? `Reference: ${enquiryInfo.enquiryId}` : "Complete your admission below"}
        </p>
      </div>

      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-lg-9">
            <div className="card shadow border-0 p-4 p-md-5" style={{ borderRadius: "20px" }}>
              {serverError          && <div className="alert alert-danger">{serverError}</div>}
              {errors.documents     && <div className="alert alert-warning">{errors.documents}</div>}

              <form onSubmit={handleSubmit} noValidate>

                {/* ── PERSONAL DETAILS ── */}
                <h5 className="fw-bold mb-4">Personal Details</h5>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label fw-medium">Full Name *</label>
                    <input
                      type="text" name="fullName"
                      className={`form-control ${errors.fullName ? "is-invalid" : ""}`}
                      value={formData.fullName} onChange={handleChange}
                    />
                    {errors.fullName && <div className="invalid-feedback">{errors.fullName}</div>}
                  </div>
                  <div className="col-md-3">
                    <label className="form-label fw-medium">Date of Birth *</label>
                    <input
                      type="date" name="dob"
                      className={`form-control ${errors.dob ? "is-invalid" : ""}`}
                      value={formData.dob} onChange={handleChange}
                    />
                    {errors.dob && <div className="invalid-feedback">{errors.dob}</div>}
                  </div>
                  <div className="col-md-3">
                    <label className="form-label fw-medium">Gender *</label>
                    <select
                      name="gender"
                      className={`form-select ${errors.gender ? "is-invalid" : ""}`}
                      value={formData.gender} onChange={handleChange}
                    >
                      <option value="">Select</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                    {errors.gender && <div className="invalid-feedback">{errors.gender}</div>}
                  </div>
                  <div className="col-md-3">
                    <label className="form-label fw-medium">Blood Group</label>
                    <select name="bloodGroup" className="form-select" value={formData.bloodGroup} onChange={handleChange}>
                      <option value="">Select</option>
                      {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                    </select>
                  </div>
                  <div className="col-md-9">
                    <label className="form-label fw-medium">Nationality</label>
                    <input type="text" name="nationality" className="form-control" value={formData.nationality} onChange={handleChange} />
                  </div>
                </div>

                <hr className="my-4" />

                {/* ── CONTACT DETAILS ── */}
                <h5 className="fw-bold mb-4">Contact Details</h5>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label fw-medium">Mobile *</label>
                    <input
                      type="tel" maxLength={10} name="mobile"
                      className={`form-control ${errors.mobile ? "is-invalid" : ""}`}
                      value={formData.mobile} onChange={handleChange}
                    />
                    {errors.mobile && <div className="invalid-feedback">{errors.mobile}</div>}
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-medium">Alternate Mobile</label>
                    <input
                      type="tel" maxLength={10} name="alternateMobile"
                      className={`form-control ${errors.alternateMobile ? "is-invalid" : ""}`}
                      value={formData.alternateMobile} onChange={handleChange}
                    />
                    {errors.alternateMobile && <div className="invalid-feedback">{errors.alternateMobile}</div>}
                  </div>

                  {/* ── Student Email with OTP ── */}
                  <div className="col-md-6">
                    <EmailVerifyBlock
                      label="Email"
                      value={formData.email}
                      onChange={(val) => {
                        setFormData((prev) => ({ ...prev, email: val }));
                        if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                      }}
                      verified={studentEmailVerified}
                      setVerified={setStudentEmailVerified}
                      purpose="student"
                      required={true}
                    />
                    {errors.email && (
                      <div className="text-danger mt-1" style={{ fontSize: "13px" }}>{errors.email}</div>
                    )}
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-medium">Address *</label>
                    <input
                      type="text" name="address"
                      className={`form-control ${errors.address ? "is-invalid" : ""}`}
                      value={formData.address} onChange={handleChange}
                    />
                    {errors.address && <div className="invalid-feedback">{errors.address}</div>}
                  </div>
                </div>

                <hr className="my-4" />

                {/* ── ACADEMIC DETAILS ── */}
                <h5 className="fw-bold mb-4">Academic Details</h5>

                <p className="fw-medium text-muted small mb-2">SSC (10th)</p>
                <div className="row g-3 mb-3">
                  <div className="col-md-4">
                    <input type="text" name="sscSchoolName" placeholder="School Name" className="form-control" value={formData.sscSchoolName} onChange={handleChange} />
                  </div>
                  <div className="col-md-3">
                    <input type="text" name="sscBoard" placeholder="Board" className="form-control" value={formData.sscBoard} onChange={handleChange} />
                  </div>
                  <div className="col-md-2">
                    <input type="number" step="0.01" name="sscPercentage" placeholder="%" className="form-control" value={formData.sscPercentage} onChange={handleChange} />
                  </div>
                  <div className="col-md-3">
                    <input type="number" name="sscPassingYear" placeholder="Passing Year" className="form-control" value={formData.sscPassingYear} onChange={handleChange} />
                  </div>
                </div>

                <p className="fw-medium text-muted small mb-2">HSC (12th) / Diploma</p>
                <div className="row g-3 mb-3">
                  <div className="col-md-4">
                    <input type="text" name="hscCollegeName" placeholder="College Name" className="form-control" value={formData.hscCollegeName} onChange={handleChange} />
                  </div>
                  <div className="col-md-3">
                    <input type="text" name="hscBoard" placeholder="Board" className="form-control" value={formData.hscBoard} onChange={handleChange} />
                  </div>
                  <div className="col-md-2">
                    <input type="number" step="0.01" name="hscPercentage" placeholder="%" className="form-control" value={formData.hscPercentage} onChange={handleChange} />
                  </div>
                  <div className="col-md-3">
                    <input type="number" name="hscPassingYear" placeholder="Passing Year" className="form-control" value={formData.hscPassingYear} onChange={handleChange} />
                  </div>
                </div>

                <p className="fw-medium text-muted small mb-2">Graduation (if applicable)</p>
                <div className="row g-3">
                  <div className="col-md-4">
                    <input type="text" name="gradCollegeName" placeholder="College Name" className="form-control" value={formData.gradCollegeName} onChange={handleChange} />
                  </div>
                  <div className="col-md-3">
                    <input type="text" name="gradUniversity" placeholder="University" className="form-control" value={formData.gradUniversity} onChange={handleChange} />
                  </div>
                  <div className="col-md-2">
                    <input type="number" step="0.01" name="gradPercentage" placeholder="%" className="form-control" value={formData.gradPercentage} onChange={handleChange} />
                  </div>
                  <div className="col-md-3">
                    <input type="number" name="gradPassingYear" placeholder="Passing Year" className="form-control" value={formData.gradPassingYear} onChange={handleChange} />
                  </div>
                </div>

                <hr className="my-4" />

                {/* ── COURSE DETAILS ── */}
                <h5 className="fw-bold mb-4">Course Details</h5>
                <div className="row g-3">
                  <div className="col-md-8">
                    <label className="form-label fw-medium">Selected Course *</label>
                    <select
                      name="selectedCourse"
                      className={`form-select ${errors.selectedCourse ? "is-invalid" : ""}`}
                      value={formData.selectedCourse} onChange={handleChange}
                    >
                      <option value="">Select a course</option>
                      {COURSES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    {errors.selectedCourse && <div className="invalid-feedback">{errors.selectedCourse}</div>}
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-medium">Specialization</label>
                    <input type="text" name="specialization" className="form-control" value={formData.specialization} onChange={handleChange} />
                  </div>
                </div>

                <hr className="my-4" />

                {/* ── PARENT DETAILS ── */}
                <h5 className="fw-bold mb-4">Parent Details</h5>
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label fw-medium">Father's Name *</label>
                    <input
                      type="text" name="fatherName"
                      className={`form-control ${errors.fatherName ? "is-invalid" : ""}`}
                      value={formData.fatherName} onChange={handleChange}
                    />
                    {errors.fatherName && <div className="invalid-feedback">{errors.fatherName}</div>}
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-medium">Mother's Name *</label>
                    <input
                      type="text" name="motherName"
                      className={`form-control ${errors.motherName ? "is-invalid" : ""}`}
                      value={formData.motherName} onChange={handleChange}
                    />
                    {errors.motherName && <div className="invalid-feedback">{errors.motherName}</div>}
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-medium">Parent Contact *</label>
                    <input
                      type="tel" maxLength={10} name="parentContact"
                      className={`form-control ${errors.parentContact ? "is-invalid" : ""}`}
                      value={formData.parentContact} onChange={handleChange}
                    />
                    {errors.parentContact && <div className="invalid-feedback">{errors.parentContact}</div>}
                  </div>

                  <div className="col-12">
                    <hr className="my-2" />
                    <p className="small text-muted mb-2">
                      Parent Portal access — this person will receive a login to view attendance, marks, and report cards.
                    </p>
                  </div>

                  <div className="col-md-4">
                    <label className="form-label fw-medium">Relationship to Student</label>
                    <select
                      name="primaryParentRelationship"
                      className="form-select"
                      value={formData.primaryParentRelationship}
                      onChange={handleChange}
                    >
                      <option value="Father">Father</option>
                      <option value="Mother">Mother</option>
                      <option value="Guardian">Guardian</option>
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-medium">Primary Parent / Guardian Name</label>
                    <input
                      type="text" name="primaryParentName" className="form-control"
                      placeholder="Defaults to Father's name if left blank"
                      value={formData.primaryParentName} onChange={handleChange}
                    />
                  </div>

                  {/* ── Parent Email with OTP ── */}
                  <div className="col-md-4">
                    <EmailVerifyBlock
                      label="Parent Email (for Parent Portal)"
                      value={formData.primaryParentEmail}
                      onChange={(val) => {
                        setFormData((prev) => ({ ...prev, primaryParentEmail: val }));
                        if (errors.primaryParentEmail) setErrors((prev) => ({ ...prev, primaryParentEmail: "" }));
                      }}
                      verified={parentEmailVerified}
                      setVerified={setParentEmailVerified}
                      purpose="parent"
                      required={false}
                    />
                    {errors.primaryParentEmail && (
                      <div className="text-danger mt-1" style={{ fontSize: "13px" }}>{errors.primaryParentEmail}</div>
                    )}
                    <div className="form-text">Optional, but required to enable Parent Portal access.</div>
                  </div>
                </div>

                <hr className="my-4" />

                {/* ── DOCUMENT UPLOADS ── */}
                <h5 className="fw-bold mb-4">Document Uploads</h5>
                <div className="row g-3">
                  {DOCUMENT_FIELDS.map((doc) => (
                    <div className="col-md-6" key={doc.key}>
                      <label className="form-label fw-medium d-flex align-items-center gap-2">
                        <FaFileAlt className="text-muted" /> {doc.label} *
                      </label>
                      <input
                        type="file"
                        className={`form-control ${fileErrors[doc.key] ? "is-invalid" : ""}`}
                        accept={doc.types.join(",")}
                        onChange={handleFileChange(doc.key, doc.types, doc.maxMb)}
                      />
                      <div className="form-text">{doc.hint}</div>
                      {fileErrors[doc.key] && <div className="invalid-feedback d-block">{fileErrors[doc.key]}</div>}
                      {files[doc.key] && !fileErrors[doc.key] && (
                        <div className="small text-success mt-1">
                          <FaCheckCircle className="me-1" /> {files[doc.key].name}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  className="btn w-100 text-white mt-4 py-2"
                  disabled={submitting || !studentEmailVerified}
                  style={{
                    background: studentEmailVerified
                      ? "linear-gradient(90deg,#3b82f6,#a855f7)"
                      : "#ccc",
                    borderRadius: "10px",
                    fontWeight: 600,
                  }}
                >
                  <FaCloudUploadAlt className="me-2" />
                  {submitting
                    ? "Submitting..."
                    : !studentEmailVerified
                    ? "Verify your email to continue"
                    : "Submit Admission Form"}
                </button>

              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdmissionForm;