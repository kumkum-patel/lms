import React, { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  FaUserGraduate,
  FaCheckCircle,
  FaPhoneAlt,
  FaWhatsapp,
  FaEnvelope,
} from "react-icons/fa";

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

const initialForm = {
  studentName: "",
  mobile: "",
  whatsapp: "",
  email: "",
  address: "",
  previousQualification: "",
  percentage: "",
  courseInterested: "",
  parentName: "",
  parentContact: "",
  remarks: "",
};

function EnrollNow() {
  const [formData, setFormData] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [sameAsMobile, setSameAsMobile] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [enquiryId, setEnquiryId] = useState("");
  const [serverError, setServerError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (name === "mobile" && sameAsMobile) {
      setFormData((prev) => ({ ...prev, whatsapp: value }));
    }
  };

  // ── Client-side validation ───────────────────────────────────
  const validate = () => {
    const next = {};

    if (!formData.studentName.trim()) next.studentName = "Student name is required";
    if (!/^[0-9]{10}$/.test(formData.mobile)) next.mobile = "Enter a valid 10-digit mobile number";
    if (!sameAsMobile && formData.whatsapp && !/^[0-9]{10}$/.test(formData.whatsapp)) {
      next.whatsapp = "Enter a valid 10-digit WhatsApp number";
    }
    if (!/^\S+@\S+\.\S+$/.test(formData.email)) next.email = "Enter a valid email address";
    if (!formData.previousQualification.trim()) next.previousQualification = "This field is required";
    if (
      formData.percentage !== "" &&
      (isNaN(formData.percentage) || formData.percentage < 0 || formData.percentage > 100)
    ) {
      next.percentage = "Enter a value between 0 and 100";
    }
    if (!formData.courseInterested) next.courseInterested = "Please select a course";
    if (formData.parentContact && !/^[0-9]{10}$/.test(formData.parentContact)) {
      next.parentContact = "Enter a valid 10-digit number";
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
      const payload = {
        ...formData,
        whatsapp: sameAsMobile ? formData.mobile : formData.whatsapp,
        percentage: formData.percentage === "" ? undefined : Number(formData.percentage),
      };

      const res = await axios.post("http://localhost:5000/api/enquiries", payload);

      if (res.data.success) {
        setEnquiryId(res.data.enquiryId);
        setSubmitted(true);
      } else {
        setServerError(res.data.message || "Something went wrong. Please try again.");
      }
    } catch (err) {
      setServerError(
        err.response?.data?.message || "Server error — please try again in a moment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ── SUCCESS STATE ────────────────────────────────────────────
  if (submitted) {
    return (
      <div className="container py-5" style={{ minHeight: "70vh" }}>
        <div className="row justify-content-center">
          <div className="col-lg-6">
            <div className="card shadow border-0 text-center p-5" style={{ borderRadius: "20px" }}>
              <div
                className="mx-auto mb-4 d-flex align-items-center justify-content-center"
                style={{
                  width: "80px",
                  height: "80px",
                  borderRadius: "50%",
                  background: "linear-gradient(135deg,#22c55e,#16a34a)",
                  color: "white",
                  fontSize: "36px",
                }}
              >
                <FaCheckCircle />
              </div>
              <h3 className="fw-bold mb-2">Enquiry Submitted!</h3>
              <p className="text-muted">
                Thank you, {formData.studentName}. Our admissions team will reach out to you shortly.
              </p>
              <p className="mb-4">
                Your enquiry reference number:
                <br />
                <span
                  style={{
                    display: "inline-block",
                    marginTop: "8px",
                    fontSize: "20px",
                    fontWeight: "bold",
                    background: "#eef2ff",
                    padding: "10px 20px",
                    borderRadius: "10px",
                  }}
                >
                  {enquiryId}
                </span>
              </p>
              <p className="text-muted small">
                A confirmation email has been sent to <strong>{formData.email}</strong>.
              </p>
              <Link to="/home" className="btn btn-primary mt-3" style={{ borderRadius: "10px" }}>
                Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── FORM STATE ───────────────────────────────────────────────
  return (
    <div style={{ background: "#f5f7fb", minHeight: "100vh" }}>
      {/* Hero */}
      <div
        className="text-center text-white py-5"
        style={{ background: "linear-gradient(90deg,#3b82f6,#a855f7)" }}
      >
        <FaUserGraduate size={36} className="mb-2" />
        <h1 className="fw-bold display-6">Admission Enquiry</h1>
        <p className="lead mb-0">Take the first step towards your future with us</p>
      </div>

      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-lg-8">
            <div className="card shadow border-0 p-4 p-md-5" style={{ borderRadius: "20px" }}>
              {serverError && (
                <div className="alert alert-danger" role="alert">
                  {serverError}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <h5 className="fw-bold mb-4">Student Information</h5>

                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label fw-medium">Student Name *</label>
                    <input
                      type="text"
                      name="studentName"
                      className={`form-control ${errors.studentName ? "is-invalid" : ""}`}
                      value={formData.studentName}
                      onChange={handleChange}
                    />
                    {errors.studentName && <div className="invalid-feedback">{errors.studentName}</div>}
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-medium">Email Address *</label>
                    <input
                      type="email"
                      name="email"
                      className={`form-control ${errors.email ? "is-invalid" : ""}`}
                      value={formData.email}
                      onChange={handleChange}
                    />
                    {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-medium">
                      <FaPhoneAlt className="me-1" /> Mobile Number *
                    </label>
                    <input
                      type="tel"
                      name="mobile"
                      maxLength={10}
                      className={`form-control ${errors.mobile ? "is-invalid" : ""}`}
                      value={formData.mobile}
                      onChange={handleChange}
                      placeholder="10-digit mobile number"
                    />
                    {errors.mobile && <div className="invalid-feedback">{errors.mobile}</div>}
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-medium">
                      <FaWhatsapp className="me-1" /> WhatsApp Number
                    </label>
                    <input
                      type="tel"
                      name="whatsapp"
                      maxLength={10}
                      className={`form-control ${errors.whatsapp ? "is-invalid" : ""}`}
                      value={sameAsMobile ? formData.mobile : formData.whatsapp}
                      onChange={handleChange}
                      disabled={sameAsMobile}
                      placeholder="10-digit WhatsApp number"
                    />
                    <div className="form-check mt-2">
                      <input
                        type="checkbox"
                        className="form-check-input"
                        id="sameAsMobile"
                        checked={sameAsMobile}
                        onChange={(e) => setSameAsMobile(e.target.checked)}
                      />
                      <label className="form-check-label small text-muted" htmlFor="sameAsMobile">
                        Same as mobile number
                      </label>
                    </div>
                    {errors.whatsapp && <div className="invalid-feedback d-block">{errors.whatsapp}</div>}
                  </div>

                  <div className="col-12">
                    <label className="form-label fw-medium">Address</label>
                    <textarea
                      name="address"
                      rows="2"
                      className="form-control"
                      value={formData.address}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <hr className="my-4" />
                <h5 className="fw-bold mb-4">Academic Information</h5>

                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label fw-medium">Previous Qualification *</label>
                    <input
                      type="text"
                      name="previousQualification"
                      className={`form-control ${errors.previousQualification ? "is-invalid" : ""}`}
                      placeholder="e.g. HSC, Diploma, Graduation"
                      value={formData.previousQualification}
                      onChange={handleChange}
                    />
                    {errors.previousQualification && (
                      <div className="invalid-feedback">{errors.previousQualification}</div>
                    )}
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-medium">Percentage / CGPA</label>
                    <input
                      type="number"
                      step="0.01"
                      name="percentage"
                      className={`form-control ${errors.percentage ? "is-invalid" : ""}`}
                      value={formData.percentage}
                      onChange={handleChange}
                    />
                    {errors.percentage && <div className="invalid-feedback">{errors.percentage}</div>}
                  </div>

                  <div className="col-12">
                    <label className="form-label fw-medium">Course Interested In *</label>
                    <select
                      name="courseInterested"
                      className={`form-select ${errors.courseInterested ? "is-invalid" : ""}`}
                      value={formData.courseInterested}
                      onChange={handleChange}
                    >
                      <option value="">Select a course</option>
                      {COURSES.map((course) => (
                        <option key={course} value={course}>
                          {course}
                        </option>
                      ))}
                    </select>
                    {errors.courseInterested && (
                      <div className="invalid-feedback">{errors.courseInterested}</div>
                    )}
                  </div>
                </div>

                <hr className="my-4" />
                <h5 className="fw-bold mb-4">Parent / Guardian Information</h5>

                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label fw-medium">Parent / Guardian Name</label>
                    <input
                      type="text"
                      name="parentName"
                      className="form-control"
                      value={formData.parentName}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-medium">Parent Contact Number</label>
                    <input
                      type="tel"
                      maxLength={10}
                      name="parentContact"
                      className={`form-control ${errors.parentContact ? "is-invalid" : ""}`}
                      value={formData.parentContact}
                      onChange={handleChange}
                    />
                    {errors.parentContact && (
                      <div className="invalid-feedback">{errors.parentContact}</div>
                    )}
                  </div>

                  <div className="col-12">
                    <label className="form-label fw-medium">Remarks / Queries</label>
                    <textarea
                      name="remarks"
                      rows="3"
                      className="form-control"
                      value={formData.remarks}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn w-100 text-white mt-4 py-2"
                  disabled={submitting}
                  style={{
                    background: "linear-gradient(90deg,#3b82f6,#a855f7)",
                    borderRadius: "10px",
                    fontWeight: 600,
                  }}
                >
                  {submitting ? "Submitting..." : "Submit Enquiry"}
                </button>

                <p className="text-center text-muted small mt-3 mb-0">
                  <FaEnvelope className="me-1" />
                  A confirmation will be sent to your email after submission.
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EnrollNow;
