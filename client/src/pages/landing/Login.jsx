import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import Button from "../../components/common_files/Button";
import Modal from "../../components/common_files/Modal";
import "../landing/style/Login.css";
import { FaEye, FaEyeSlash } from "react-icons/fa";

function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [strength, setStrength] = useState("");

  const [loginData, setLoginData] = useState({ email: "", password: "" });

  const [showPopup, setShowPopup] = useState(false);
  const [userRole, setUserRole] = useState("");

  const [showForgotPopup, setShowForgotPopup] = useState(false);
  const [forgotData, setForgotData] = useState({ email: "", newPassword: "" });

  // ── NEW: hint state — show roll number tip for students ────
  const [showRollHint, setShowRollHint] = useState(false);

  // ── NEW: flag from server — redirect to change-password page
  const [mustChange, setMustChange] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    if (showForgotPopup) document.body.classList.add("forgot-open");
    else document.body.classList.remove("forgot-open");
  }, [showForgotPopup]);

  // Detect if input looks like a roll number → show hint
  const handleLoginFieldChange = (e) => {
    const val = e.target.value;
    setLoginData({ ...loginData, email: val });
    // If it contains letters but no @ it's probably a roll number
    setShowRollHint(val.length > 2 && !val.includes("@"));
  };

  const checkStrength = (password) => {
    let score = 0;
    if (password.length >= 6) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    if (score <= 1) return "Weak";
    if (score === 2 || score === 3) return "Medium";
    return "Strong";
  };

  const handleChange = (e) => setLoginData({ ...loginData, [e.target.name]: e.target.value });
  const handleForgotChange = (e) => setForgotData({ ...forgotData, [e.target.name]: e.target.value });

  // ── MAIN LOGIN ──────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginData),
      });

      const data = await res.json();

      if (!data.success) {
        alert(data.message || "Invalid credentials");
        return;
      }

      // Store token + user
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      localStorage.setItem("role", data.user.role);

      // Role-specific profile storage
      if (data.user.role === "student" && data.profile) {
        localStorage.setItem("studentId", data.profile._id);
        localStorage.setItem("studentName", data.user.name);
        localStorage.setItem("student", JSON.stringify({
          name: data.user.name,
          email: data.user.email,
          course: data.profile.course,
          semester: data.profile.semester,
          rollNo: data.profile.rollNo,
        }));
      }

      if (data.user.role === "faculty" && data.profile) {
        localStorage.setItem("profile", JSON.stringify(data.profile));
        localStorage.setItem("facultyId", data.profile._id);
        localStorage.setItem("faculty", JSON.stringify({
          name: data.user.name,
          email: data.user.email,
          department: data.profile.department,
        }));
      }

      if (data.user.role === "admin") localStorage.setItem("adminId", data.user._id);
      if (data.user.role === "admission_officer") localStorage.setItem("officerId", data.user._id);
      if (data.user.role === "parent") localStorage.setItem("parentId", data.user._id);
      if (data.user.role === "librarian") {
        localStorage.setItem("librarianId", data.user._id);
      }

      setUserRole(data.user.role);

      // ── NEW: if server says must change password, redirect directly
      if (data.mustChangePassword) {
        setMustChange(true);
        setShowPopup(true);
      } else {
        setMustChange(false);
        setShowPopup(true);
      }

    } catch (error) {
      console.error(error);
      alert("Server error");
    }
  };

  // ── REDIRECT AFTER LOGIN ────────────────────────────────────
  const handleRedirect = () => {
    setShowPopup(false);

    // If first-time login with roll number → go change password first
    if (mustChange) {
      navigate("/student/change-password");
      return;
    }

    if (userRole === "admin") navigate("/admin/dashboard");
    else if (userRole === "student") navigate("/student/dashboard");
    else if (userRole === "faculty") navigate("/faculty/dashboard");
    else if (userRole === "admission_officer") navigate("/admission/dashboard");
    else if (userRole === "parent") navigate("/parent/dashboard");
    else if (userRole === "librarian") navigate("/library/dashboard");
    else if (userRole === "tpo") navigate("/placement/dashboard");
    else if (userRole === "super_admin") navigate("/placement/dashboard");
  };

  // ── FORGOT PASSWORD ─────────────────────────────────────────
  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!forgotData.email || !forgotData.newPassword) { alert("Please fill all fields"); return; }
    try {
      const res = await fetch("http://localhost:5000/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(forgotData),
      });
      const data = await res.json();
      if (data.success) {
        alert("✅ Password updated successfully");
        setShowForgotPopup(false);
        setForgotData({ email: "", newPassword: "" });
      } else {
        alert(data.message || "Error updating password");
      }
    } catch (error) {
      console.error(error);
      alert("Server error");
    }
  };

  return (
    <>
      <div className={`container-fluid ${showForgotPopup ? "login-blur-bg" : ""}`}>
        <div className="row" style={{ minHeight: "100vh" }}>

          {/* ── LEFT PANEL ── */}
          <div
            className="col-md-6 d-flex flex-column justify-content-center align-items-center text-center text-white"
            style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea,#ec4899)" }}
          >
            <div className="mb-4">
              <div style={{
                width: "70px", height: "70px", borderRadius: "15px",
                background: "white", display: "flex", alignItems: "center",
                justifyContent: "center", color: "#3b82f6", fontSize: "28px", margin: "auto",
              }}>
                🎓
              </div>
            </div>
            <h2 className="fw-bold">Welcome to ATSS College LMS</h2>
            <p className="mt-3">Access your courses, assignments, and learning materials anytime</p>
            <img
              src="https://images.unsplash.com/photo-1584697964358-3e14ca57658b"
              alt="student" className="img-fluid mt-4"
              style={{ width: "300px", borderRadius: "15px" }}
            />
          </div>

          {/* ── RIGHT PANEL ── */}
          <div className="col-md-6 d-flex justify-content-center align-items-center bg-light">
            <div className="card shadow p-4" style={{ width: "400px", borderRadius: "15px" }}>
              <Link className="mb-3 text-primary text-decoration-none" to="/home">
                ← Back to Home
              </Link>

              <h4 className="fw-bold">Login to LMS</h4>
              <p className="text-muted mb-4">Enter your credentials to access your account</p>

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  {/* ── UPDATED label ── */}
                  <label className="form-label">
                    Email Address <span style={{ color: "#9333ea", fontWeight: 500 }}>or Roll Number</span>
                  </label>
                  <input
                    type="text"
                    name="email"
                    className="form-control"
                    placeholder="email@college.edu  or  BCAFY01"
                    value={loginData.email}
                    onChange={handleLoginFieldChange}
                    required
                  />
                  {/* ── Roll number hint ── */}
                  {showRollHint && (
                    <div style={{
                      marginTop: "6px", fontSize: "12px", color: "#7c3aed",
                      background: "#f3f0ff", borderRadius: "6px", padding: "6px 10px",
                    }}>
                      🎓 <strong>Student?</strong> Use your roll number as both your login ID and password on first login.
                    </div>
                  )}
                </div>

                <div style={{ position: "relative" }}>
                  <label className="form-label">Password</label>
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    className="form-control"
                    placeholder="Enter your password or roll number"
                    value={loginData.password}
                    onChange={handleChange}
                    required
                  />
                  <span
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: "absolute", right: "10px", top: "65%",
                      transform: "translateY(-50%)", cursor: "pointer", fontSize: "14px", color: "#555",
                    }}
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </span>
                </div>

                <br />

                <div className="mb-2">
                  <Button text="Login" htmlType="submit" style={{ width: "350px" }} />
                </div>

                <div className="mt-3 text-start">
                  <button type="button" className="forgot-password-link" onClick={() => setShowForgotPopup(true)}>
                    Forgot Password?
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* ── SUCCESS POPUP ── */}
        <Modal isOpen={showPopup} onClose={() => setShowPopup(false)} title="Login Successful 🎉">
          {mustChange ? (
            <>
              <p>Welcome! Since this is your <strong>first login</strong>, your password is your roll number.</p>
              <p className="mt-2 text-danger" style={{ fontSize: "13px" }}>
                ⚠️ You must set a new password before continuing.
              </p>
            </>
          ) : (
            <p>You have logged in successfully as <strong>{userRole}</strong>.</p>
          )}
          <Button
            text={mustChange ? "Set New Password →" : "Go to Dashboard"}
            onClick={handleRedirect}
            style={{ marginTop: "15px", width: "100%" }}
          />
        </Modal>
      </div>

      {/* ── FORGOT PASSWORD POPUP ── */}
      {showForgotPopup && (
        <div className="forgot-overlay">
          <div className="forgot-card-custom">
            <button className="forgot-close-btn" onClick={() => setShowForgotPopup(false)}>✕</button>

            <div className="text-center mb-4">
              <div className="forgot-lock-icon">🔒</div>
              <h4 className="fw-bold mt-4 mb-2">Forgot Password?</h4>
              <p className="text-muted mb-0">Enter your email and create a new password</p>
            </div>

            <form onSubmit={handleForgotSubmit}>
              <div className="mb-3">
                <label className="form-label fw-semibold">Email Address</label>
                <input
                  type="email" name="email" className="form-control forgot-input"
                  placeholder="Enter your email" value={forgotData.email}
                  onChange={handleForgotChange} required
                />
              </div>

              <div className="mb-4">
                <label className="form-label fw-semibold">New Password</label>
                <div style={{ position: "relative" }}>
                  <input
                    type={showNewPassword ? "text" : "password"}
                    name="newPassword" className="form-control forgot-input"
                    placeholder="Enter new password" value={forgotData.newPassword}
                    onChange={(e) => { handleForgotChange(e); setStrength(checkStrength(e.target.value)); }}
                    required
                  />
                  <span onClick={() => setShowNewPassword(!showNewPassword)} style={{
                    position: "absolute", right: "10px", top: "35%",
                    transform: "translateY(-50%)", cursor: "pointer", fontSize: "14px", color: "#555",
                  }}>
                    {showNewPassword ? <FaEyeSlash /> : <FaEye />}
                  </span>

                  {forgotData.newPassword && (
                    <div style={{ marginTop: "5px", fontSize: "13px" }}>
                      Strength:{" "}
                      <span style={{
                        color: strength === "Weak" ? "red" : strength === "Medium" ? "orange" : "green",
                        fontWeight: "bold",
                      }}>
                        {strength}
                      </span>
                    </div>
                  )}

                  <div style={{ height: "5px", marginTop: "5px", background: "#eee" }}>
                    <div style={{
                      width: strength === "Weak" ? "33%" : strength === "Medium" ? "66%" : "100%",
                      height: "100%",
                      background: strength === "Weak" ? "red" : strength === "Medium" ? "orange" : "green",
                      transition: "0.3s",
                    }} />
                  </div>
                </div>
              </div>

              <button type="submit" className="forgot-reset-btn w-100">Reset Password</button>

              <div className="text-center mt-4">
                <button type="button" className="forgot-back-btn" onClick={() => setShowForgotPopup(false)}>
                  ← Back to Login
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default Login;