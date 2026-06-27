import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash } from "react-icons/fa";

// ─────────────────────────────────────────────────────────────
// ChangePassword page
// Route: /student/change-password
// Shown automatically on first login when mustChangePassword=true.
//
// ADD THIS ROUTE in App.jsx inside the /student section:
//   import ChangePassword from "./pages/student/ChangePassword";
//   <Route path="change-password" element={<ChangePassword />} />
// ─────────────────────────────────────────────────────────────

export default function ChangePassword() {
  const navigate = useNavigate();

  const [form, setForm]               = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew]         = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState("");

  const checkStrength = (pwd) => {
    let score = 0;
    if (pwd.length >= 6) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    if (score <= 1) return { label: "Weak",   color: "#ef4444", width: "33%" };
    if (score <= 3) return { label: "Medium", color: "#f59e0b", width: "66%" };
    return              { label: "Strong",  color: "#22c55e", width: "100%" };
  };

  const strength = form.newPassword ? checkStrength(form.newPassword) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.newPassword !== form.confirmPassword) {
      setError("New passwords do not match");
      return;
    }
    if (form.newPassword.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:5000/api/auth/change-password", {
        method: "PUT",
        headers: {
          "Content-Type":  "application/json",
          Authorization:   `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: form.currentPassword,
          newPassword:     form.newPassword,
        }),
      });

      const data = await res.json();

      if (!data.success) {
        setError(data.message || "Failed to change password");
        return;
      }

      // Password changed — go to dashboard
      alert("✅ Password changed successfully! Welcome to your LMS.");
      navigate("/student/dashboard");

    } catch (err) {
      console.error(err);
      setError("Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Get student's roll number from localStorage to show as hint
  const student   = JSON.parse(localStorage.getItem("student") || "{}");
  const rollNo    = student.rollNo || "";

  return (
    <div style={{
      minHeight: "100vh", background: "linear-gradient(135deg,#667eea,#764ba2)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: "20px",
    }}>
      <div style={{
        background: "white", borderRadius: "20px", padding: "40px",
        width: "100%", maxWidth: "420px", boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
      }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "28px" }}>
          <div style={{ fontSize: "48px", marginBottom: "10px" }}>🔐</div>
          <h4 style={{ fontWeight: 700, color: "#1f2937", margin: 0 }}>Set Your Password</h4>
          <p style={{ color: "#6b7280", fontSize: "14px", marginTop: "6px" }}>
            This is your first login. Please set a new password to continue.
          </p>
        </div>

        {/* Roll number hint banner */}
        {rollNo && (
          <div style={{
            background: "#f3f0ff", border: "1px solid #c4b5fd",
            borderRadius: "10px", padding: "10px 14px", marginBottom: "20px",
            fontSize: "13px", color: "#5b21b6",
          }}>
            Your current password is your roll number: <strong>{rollNo}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit}>

          {/* Current password */}
          <div style={{ marginBottom: "16px" }}>
            <label style={{ fontWeight: 600, fontSize: "14px", display: "block", marginBottom: "6px" }}>
              Current Password (your roll number)
            </label>
            <div style={{ position: "relative" }}>
              <input
                type={showCurrent ? "text" : "password"}
                value={form.currentPassword}
                onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
                placeholder={rollNo || "Enter your roll number"}
                required
                style={{
                  width: "100%", padding: "10px 38px 10px 12px",
                  border: "1.5px solid #d1d5db", borderRadius: "8px",
                  fontSize: "14px", outline: "none", boxSizing: "border-box",
                }}
              />
              <span onClick={() => setShowCurrent(!showCurrent)} style={{
                position: "absolute", right: "12px", top: "50%",
                transform: "translateY(-50%)", cursor: "pointer", color: "#6b7280",
              }}>
                {showCurrent ? <FaEyeSlash /> : <FaEye />}
              </span>
            </div>
          </div>

          {/* New password */}
          <div style={{ marginBottom: "16px" }}>
            <label style={{ fontWeight: 600, fontSize: "14px", display: "block", marginBottom: "6px" }}>
              New Password
            </label>
            <div style={{ position: "relative" }}>
              <input
                type={showNew ? "text" : "password"}
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                placeholder="Create a strong password"
                required
                style={{
                  width: "100%", padding: "10px 38px 10px 12px",
                  border: "1.5px solid #d1d5db", borderRadius: "8px",
                  fontSize: "14px", outline: "none", boxSizing: "border-box",
                }}
              />
              <span onClick={() => setShowNew(!showNew)} style={{
                position: "absolute", right: "12px", top: "50%",
                transform: "translateY(-50%)", cursor: "pointer", color: "#6b7280",
              }}>
                {showNew ? <FaEyeSlash /> : <FaEye />}
              </span>
            </div>
            {/* Strength meter */}
            {strength && (
              <div style={{ marginTop: "6px" }}>
                <div style={{ height: "4px", background: "#e5e7eb", borderRadius: "4px" }}>
                  <div style={{
                    height: "100%", width: strength.width,
                    background: strength.color, borderRadius: "4px", transition: "0.3s",
                  }} />
                </div>
                <span style={{ fontSize: "12px", color: strength.color, fontWeight: 600 }}>
                  {strength.label}
                </span>
              </div>
            )}
          </div>

          {/* Confirm password */}
          <div style={{ marginBottom: "20px" }}>
            <label style={{ fontWeight: 600, fontSize: "14px", display: "block", marginBottom: "6px" }}>
              Confirm New Password
            </label>
            <div style={{ position: "relative" }}>
              <input
                type={showConfirm ? "text" : "password"}
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Re-enter new password"
                required
                style={{
                  width: "100%", padding: "10px 38px 10px 12px",
                  border: form.confirmPassword && form.confirmPassword !== form.newPassword
                    ? "1.5px solid #ef4444"
                    : form.confirmPassword && form.confirmPassword === form.newPassword
                    ? "1.5px solid #22c55e"
                    : "1.5px solid #d1d5db",
                  borderRadius: "8px", fontSize: "14px", outline: "none", boxSizing: "border-box",
                }}
              />
              <span onClick={() => setShowConfirm(!showConfirm)} style={{
                position: "absolute", right: "12px", top: "50%",
                transform: "translateY(-50%)", cursor: "pointer", color: "#6b7280",
              }}>
                {showConfirm ? <FaEyeSlash /> : <FaEye />}
              </span>
            </div>
            {form.confirmPassword && form.confirmPassword !== form.newPassword && (
              <div style={{ fontSize: "12px", color: "#ef4444", marginTop: "4px" }}>
                Passwords do not match
              </div>
            )}
            {form.confirmPassword && form.confirmPassword === form.newPassword && (
              <div style={{ fontSize: "12px", color: "#22c55e", marginTop: "4px" }}>
                ✅ Passwords match
              </div>
            )}
          </div>

          {/* Error */}
          {error && (
            <div style={{
              background: "#fef2f2", border: "1px solid #fecaca",
              borderRadius: "8px", padding: "10px 14px", marginBottom: "16px",
              fontSize: "13px", color: "#dc2626",
            }}>
              ⚠️ {error}
            </div>
          )}

          {/* Submit */}
          <button type="submit" disabled={loading} style={{
            width: "100%", padding: "13px",
            background: loading ? "#ccc" : "linear-gradient(135deg,#667eea,#764ba2)",
            color: "white", border: "none", borderRadius: "10px",
            fontSize: "16px", fontWeight: 600, cursor: loading ? "not-allowed" : "pointer",
          }}>
            {loading
              ? <><span className="spinner-border spinner-border-sm me-2" />Saving...</>
              : "Set New Password & Continue →"
            }
          </button>

        </form>
      </div>
    </div>
  );
}