import express from "express";
import User from "../models/User.js";
import Student from "../models/Student.js";

const router = express.Router();

// ─────────────────────────────────────────────────────────────
// POST /api/users/register
// Public self-registration (used by the Career page's "Register
// Now" button → pages/landing/Register.jsx).
//
// Fixed three bugs found while testing:
// 1. `role` was never set, but User.role is required — every
//    registration failed Mongoose validation.
// 2. Password was hashed here AND again by User's pre("save")
//    hook, double-hashing it — even if #1 hadn't failed first,
//    nobody would ever be able to log in with the password they
//    set (comparePassword would never match).
// 3. No linked Student profile was created, so a self-registered
//    student would exist as a User but be invisible to every
//    Student-keyed feature (job drive registration, ATSS gating,
//    the ATSS Portal roster, etc.) — those all look up
//    Student.findOne({ userId }), which would return null.
// ─────────────────────────────────────────────────────────────
router.post("/register", async (req, res) => {
  try {
    const { name, email, phone, course, password } = req.body;

    if (!name || !email || !password) {
      return res.json({ message: "Name, email and password are required" });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.json({ message: "Email is already registered" });
    }

    // Password hashing is handled by User's pre("save") hook — do not hash here.
    const user = await User.create({
      name,
      email,
      password,
      role: "student",
    });

    await Student.create({
      userId: user._id,
      phone,
      course,
    });

    res.json({ message: "User registered successfully" });
  } catch (error) {
    console.error("PUBLIC REGISTER ERROR:", error);
    res.json({ message: error.message });
  }
});


router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // 🔥 STATIC ADMIN LOGIN
    if (email === "admin@atsscollege.edu" && password === "admin123") {
      return res.json({
        message: "Login successful",
        user: {
          name: "Admin",
          email: "admin@atsscollege.edu",
          role: "Admin"
        }
      });
    }

    // ❌ If wrong credentials
    return res.status(400).json({
      message: "Invalid admin credentials"
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
export default router;