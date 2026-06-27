import React, { useState, useEffect } from "react";
import axios from "axios";
import { Container, Card, Form, Row, Col } from "react-bootstrap";
import { useNavigate } from "react-router-dom";

const API = "http://localhost:5000/api";

// ── Email OTP Verify Block ────────────────────────────────────
function EmailVerifyBlock({ label, emailKey, student, setStudent, verified, setVerified }) {
  const [otpSent, setOtpSent]     = useState(false);
  const [otpValue, setOtpValue]   = useState("");
  const [sending, setSending]     = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError]         = useState("");
  const [countdown, setCountdown] = useState(0);

  const email = emailKey === "email" ? student.email : student.parentEmail;

  const startCountdown = () => {
    setCountdown(30);
    const t = setInterval(() => {
      setCountdown((prev) => { if (prev <= 1) { clearInterval(t); return 0; } return prev - 1; });
    }, 1000);
  };

  const sendOtp = async () => {
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email)) { setError("Enter a valid email address first"); return; }
    setSending(true);
    try {
      await axios.post(`${API}/otp/send-email-otp`, { email, purpose: emailKey === "email" ? "student" : "parent" });
      setOtpSent(true);
      startCountdown();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to send OTP");
    } finally { setSending(false); }
  };

  const verifyOtp = async () => {
    setError("");
    if (otpValue.length !== 6) { setError("Enter the 6-digit OTP"); return; }
    setVerifying(true);
    try {
      await axios.post(`${API}/otp/verify-email-otp`, { email, otp: otpValue });
      setVerified(true);
      setOtpSent(false);
      setOtpValue("");
    } catch (err) {
      setError(err.response?.data?.message || "Invalid OTP");
    } finally { setVerifying(false); }
  };

  return (
    <div>
      <Form.Label className="fw-semibold">{label}</Form.Label>
      <div className="d-flex gap-2 align-items-center">
        <Form.Control
          type="email" size="lg" value={email}
          onChange={(e) => {
            const val = e.target.value;
            setStudent((prev) => ({ ...prev, [emailKey === "email" ? "email" : "parentEmail"]: val }));
            if (verified) setVerified(false);
            if (otpSent) setOtpSent(false);
            setOtpValue("");
          }}
          placeholder="example@gmail.com"
          style={{ borderColor: verified ? "#22c55e" : undefined }}
          required={emailKey === "email"}
        />
        {verified ? (
          <span style={{ whiteSpace: "nowrap", color: "#22c55e", fontWeight: 600, fontSize: "14px", minWidth: "100px" }}>
            ✅ Verified
          </span>
        ) : (
          <button type="button" className="btn btn-outline-primary btn-sm"
            style={{ whiteSpace: "nowrap", minWidth: "100px" }}
            onClick={sendOtp}
            disabled={sending || countdown > 0 || !/^\S+@\S+\.\S+$/.test(email)}
          >
            {sending ? <span className="spinner-border spinner-border-sm" /> :
             countdown > 0 ? `Resend (${countdown}s)` :
             otpSent ? "Resend OTP" : "Send OTP"}
          </button>
        )}
      </div>
      {otpSent && !verified && (
        <div className="d-flex gap-2 mt-2 align-items-center">
          <Form.Control type="text" inputMode="numeric" placeholder="Enter 6-digit OTP from email"
            maxLength={6} value={otpValue}
            onChange={(e) => setOtpValue(e.target.value.replace(/\D/g, "").slice(0, 6))}
            style={{ maxWidth: "240px" }}
          />
          <button type="button" className="btn btn-success btn-sm"
            onClick={verifyOtp} disabled={verifying || otpValue.length !== 6}>
            {verifying ? <span className="spinner-border spinner-border-sm" /> : "Verify"}
          </button>
        </div>
      )}
      {error && <div className="text-danger mt-1" style={{ fontSize: "13px" }}>{error}</div>}
      {otpSent && !verified && (
        <div className="text-muted mt-1" style={{ fontSize: "12px" }}>
          OTP sent to <strong>{email}</strong> — check inbox &amp; spam. Valid 5 minutes.
        </div>
      )}
    </div>
  );
}

// ── Main AddStudent Component ─────────────────────────────────
export default function AddStudent() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const [student, setStudent] = useState({
    fullName: "", gender: "", email: "", phone: "", password: "",
    course: "", year: "", admissionDate: "", address: "", prn: "",
    parentName: "", parentEmail: "", parentPhone: "", parentRelationship: "",
  });

  const [studentEmailVerified, setStudentEmailVerified] = useState(false);
  const [parentEmailVerified,  setParentEmailVerified]  = useState(false);

  // ── Roll number preview state ─────────────────────────────
  const [rollNoPreview, setRollNoPreview]   = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);

  // ── Fetch roll number preview whenever course or year changes ─
  useEffect(() => {
    if (!student.course || !student.year) {
      setRollNoPreview("");
      return;
    }
    const timer = setTimeout(async () => {
      setPreviewLoading(true);
      try {
        const res = await axios.get(`${API}/auth/preview-rollno`, {
          params: { course: student.course, year: student.year },
        });
        if (res.data.success) setRollNoPreview(res.data.rollNo);
      } catch {
        setRollNoPreview("—");
      } finally {
        setPreviewLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [student.course, student.year]);

  const handleChange = (e) => setStudent({ ...student, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!studentEmailVerified) { alert("Please verify the student's email via OTP before submitting."); return; }
    if (student.parentEmail && !parentEmailVerified) { alert("Please verify the parent's email, or leave it empty."); return; }

    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) { alert("❌ Not logged in."); navigate("/login"); return; }

      const res = await axios.post(
        `${API}/auth/register-student`,
        {
          name:          student.fullName,
          email:         student.email,
          password:      student.password,
          phone:         student.phone,
          prn:           student.prn,
          emailVerified: studentEmailVerified,
          course:        student.course,
          year:          student.year,
          admissionDate: student.admissionDate,
          address:       student.address,
          parent: {
            name:         student.parentName,
            contact:      student.parentPhone,
            email:        student.parentEmail,
            relationship: student.parentRelationship,
            emailVerified: parentEmailVerified,
          },
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Show the generated roll number to admin after success
      const generatedRoll = res.data.rollNo || rollNoPreview;
      alert(`Student Added Successfully ✅\nGenerated Roll No: ${generatedRoll}`);

      setStudent({
        fullName: "", gender: "", email: "", phone: "", password: "",
        course: "", year: "", admissionDate: "", address: "", prn: "",
        parentName: "", parentEmail: "", parentPhone: "", parentRelationship: "",
      });
      setStudentEmailVerified(false);
      setParentEmailVerified(false);
      setRollNoPreview("");

    } catch (err) {
      alert(`❌ ${err.response?.data?.message || "Error adding student"}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ background: "#f5f7fb", minHeight: "100vh", paddingTop: "30px" }}>
      <Container>
        <button className="btn d-flex align-items-center gap-2 shadow-sm mb-4"
          style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)", color: "white", border: "none", borderRadius: "12px", padding: "10px 18px", fontWeight: "500" }}
          onClick={() => navigate("/admin/manage-student")}
        >
          ← Back to Manage Student
        </button>

        <div className="text-center mb-4">
          <h2 className="fw-bold">Add Student</h2>
          <p className="text-muted">Register new student — Roll number is auto-generated</p>
        </div>

        <Card className="shadow border-0 p-4" style={{ borderRadius: "18px" }}>
          <form onSubmit={handleSubmit} autoComplete="off">
            <input type="text" style={{ display: "none" }} />
            <input type="password" style={{ display: "none" }} />

            {/* ── Student Details ── */}
            <h5 className="fw-semibold mb-3" style={{ color: "#4f46e5" }}>Student Details</h5>
            <Row className="g-4">

              <Col md={6}>
                <Form.Label className="fw-semibold">Full Name</Form.Label>
                <Form.Control name="fullName" size="lg" value={student.fullName} onChange={handleChange} required />
              </Col>

              <Col md={6}>
                <Form.Label className="fw-semibold">Gender</Form.Label>
                <Form.Select name="gender" size="lg" value={student.gender} onChange={handleChange} required>
                  <option value="">Select Gender</option>
                  <option>Male</option><option>Female</option><option>Other</option>
                </Form.Select>
              </Col>

              <Col md={12}>
                <EmailVerifyBlock label="Student Email (OTP will be sent here)"
                  emailKey="email" student={student} setStudent={setStudent}
                  verified={studentEmailVerified} setVerified={setStudentEmailVerified}
                />
              </Col>

              <Col md={6}>
                <Form.Label className="fw-semibold">Mobile Number</Form.Label>
                <Form.Control name="phone" size="lg" value={student.phone} onChange={handleChange} placeholder="10-digit mobile" required />
              </Col>

              <Col md={6}>
                <Form.Label className="fw-semibold">Password</Form.Label>
                <Form.Control type="password" name="password" size="lg" value={student.password} onChange={handleChange} autoComplete="new-password" required />
              </Col>

              <Col md={6}>
                <Form.Label className="fw-semibold">PRN (optional)</Form.Label>
                <Form.Control name="prn" size="lg" value={student.prn} onChange={handleChange} placeholder="University PRN if available" />
              </Col>

              {/* ── Course & Year — drive roll number preview ── */}
              <Col md={6}>
                <Form.Label className="fw-semibold">Course</Form.Label>
                <Form.Select name="course" size="lg" value={student.course} onChange={handleChange} required>
                  <option value="">Select Course</option>
                  <option>BCA</option>
                  <option>BBA</option>
                  <option>BBA (CA)</option>
                  <option>BCom (CA)</option>
                  <option>BSc (CS)</option>
                  <option>BSc (AI & ML)</option>
                  <option>MSc (CS)</option>
                </Form.Select>
              </Col>

              <Col md={6}>
                <Form.Label className="fw-semibold">Year</Form.Label>
                <Form.Select name="year" size="lg" value={student.year} onChange={handleChange} required>
                  <option value="">Select Year</option>
                  <option>First Year</option>
                  <option>Second Year</option>
                  <option>Third Year</option>
                </Form.Select>
              </Col>

              {/* ── Roll Number Preview ── */}
              {(student.course && student.year) && (
                <Col md={6}>
                  <Form.Label className="fw-semibold">Roll Number (auto-generated)</Form.Label>
                  <div style={{
                    height: "48px", borderRadius: "8px", border: "1.5px dashed #6366f1",
                    background: "#eef2ff", display: "flex", alignItems: "center",
                    padding: "0 16px", gap: "10px",
                  }}>
                    {previewLoading ? (
                      <span className="spinner-border spinner-border-sm text-primary" />
                    ) : (
                      <>
                        <span style={{ fontSize: "20px", fontWeight: "700", color: "#4f46e5", letterSpacing: "2px" }}>
                          {rollNoPreview}
                        </span>
                        <span style={{ fontSize: "12px", color: "#6366f1" }}>
                          will be assigned on save
                        </span>
                      </>
                    )}
                  </div>
                </Col>
              )}

              <Col md={6}>
                <Form.Label className="fw-semibold">Admission Date</Form.Label>
                <Form.Control type="date" name="admissionDate" size="lg" value={student.admissionDate} onChange={handleChange} required />
              </Col>

              <Col md={12}>
                <Form.Label className="fw-semibold">Address</Form.Label>
                <Form.Control as="textarea" rows={2} name="address" value={student.address} onChange={handleChange} required />
              </Col>

            </Row>

            {/* ── Parent Details ── */}
            <hr className="my-4" />
            <h5 className="fw-semibold mb-3" style={{ color: "#4f46e5" }}>Parent / Guardian Details</h5>
            <Row className="g-4">

              <Col md={6}>
                <Form.Label className="fw-semibold">Parent Name</Form.Label>
                <Form.Control name="parentName" size="lg" value={student.parentName} onChange={handleChange} />
              </Col>

              <Col md={6}>
                <Form.Label className="fw-semibold">Relationship</Form.Label>
                <Form.Select name="parentRelationship" size="lg" value={student.parentRelationship} onChange={handleChange}>
                  <option value="">Select Relationship</option>
                  <option>Father</option><option>Mother</option><option>Guardian</option>
                </Form.Select>
              </Col>

              <Col md={6}>
                <Form.Label className="fw-semibold">Parent Mobile Number</Form.Label>
                <Form.Control name="parentPhone" size="lg" value={student.parentPhone} onChange={handleChange} placeholder="10-digit mobile" />
              </Col>

              <Col md={12}>
                <EmailVerifyBlock label="Parent Email (optional — OTP will be sent here)"
                  emailKey="parentEmail" student={student} setStudent={setStudent}
                  verified={parentEmailVerified} setVerified={setParentEmailVerified}
                />
              </Col>

            </Row>

            {/* ── Submit ── */}
            <button type="submit"
              className="mt-4 w-100 fw-bold btn"
              disabled={loading || !studentEmailVerified}
              style={{
                background: studentEmailVerified ? "linear-gradient(135deg,#4f46e5,#9333ea)" : "#ccc",
                color: "white", border: "none", padding: "14px",
                fontSize: "18px", borderRadius: "12px",
              }}
            >
              {loading ? (
                <><span className="spinner-border spinner-border-sm me-2" />Adding...</>
              ) : !studentEmailVerified ? (
                "Verify student email to continue"
              ) : (
                `Add Student ✅${rollNoPreview ? `  —  Roll No: ${rollNoPreview}` : ""}`
              )}
            </button>

          </form>
        </Card>
      </Container>
    </div>
  );
}