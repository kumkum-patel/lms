import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Student from "../models/Student.js";
import Faculty from "../models/Faculty.js";
import Admin from "../models/Admin.js";

// ─────────────────────────────────────────────────────────────
// HELPER — sign JWT
// ─────────────────────────────────────────────────────────────
const signToken = (userId, role) =>
  jwt.sign({ id: userId, role }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

// ─────────────────────────────────────────────────────────────
// HELPER — fetch role-specific profile by userId
// Returns null if none found yet (profile created separately)
// ─────────────────────────────────────────────────────────────
const getProfile = async (role, userId) => {
  if (role === "student") return Student.findOne({ userId });
  if (role === "faculty") return Faculty.findOne({ userId });
  if (role === "admin")   return Admin.findOne({ userId });
  return null;
};

// ─────────────────────────────────────────────────────────────
// POST /api/auth/login
// Single endpoint for all roles.
// Body: { email, password }
// ─────────────────────────────────────────────────────────────
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    // 1. Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ success: false, message: "No account found with this email" });
    }

    // 2. Check active status
    if (!user.isActive) {
      return res.status(403).json({ success: false, message: "Your account has been deactivated. Contact admin." });
    }

    // 3. Verify password (uses model method — bcrypt compare)
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid password" });
    }

    // 4. Load role-specific profile
    const profile = await getProfile(user.role, user._id);

    // 5. Sign token  { id, role }
    const token = signToken(user._id, user.role);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        _id:     user._id,
        name:    user.name,
        email:   user.email,
        role:    user.role,
      },
      // profile is null if admin has no separate Admin doc yet
      profile: profile || null,
    });

  } catch (error) {
    console.error("LOGIN ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/auth/register-student   (called by admin)
// Body: { name, email, password, prn, rollNo, phone, course,
//         year, semester, address, admissionDate }
// ─────────────────────────────────────────────────────────────
export const registerStudent = async (req, res) => {
  try {
    const {
      name, email, password,
      prn, rollNo, phone, course, year, semester, address, admissionDate,
    } = req.body;

    // 1. Check duplicate
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(400).json({ success: false, message: "Email already registered" });
    }

    // 2. Create User (password hashed by pre-save hook)
    const user = await User.create({ name, email, password, role: "student" });

    // 3. Create Student profile
    const student = await Student.create({
      userId: user._id,
      prn, rollNo, phone, course, year, semester, address, admissionDate,
    });

    return res.status(201).json({
      success: true,
      message: "Student registered successfully",
      user,
      student,
    });

  } catch (error) {
    console.error("REGISTER STUDENT ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/auth/register-faculty   (called by admin)
// Body: { name, email, password, phone, gender, department,
//         qualification, experience, teacherId, joiningDate,
//         currentAddress, permanentAddress }
// ─────────────────────────────────────────────────────────────
export const registerFaculty = async (req, res) => {
  try {
    const {
      name, email, password,
      phone, gender, department, qualification, experience,
      teacherId, joiningDate, currentAddress, permanentAddress,
    } = req.body;

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(400).json({ success: false, message: "Email already registered" });
    }

    const user = await User.create({ name, email, password, role: "faculty" });

    const faculty = await Faculty.create({
      userId: user._id,
      phone, gender, department, qualification, experience,
      teacherId, joiningDate, currentAddress, permanentAddress,
    });

    return res.status(201).json({
      success: true,
      message: "Faculty registered successfully",
      user,
      faculty,
    });

  } catch (error) {
    console.error("REGISTER FACULTY ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/auth/register-admin
// Body: { name, email, password, phone? }
// ─────────────────────────────────────────────────────────────
export const registerAdmin = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(400).json({ success: false, message: "Email already registered" });
    }

    const user = await User.create({ name, email, password, role: "admin" });
    const admin = await Admin.create({ userId: user._id, phone });

    return res.status(201).json({
      success: true,
      message: "Admin registered successfully",
      user,
      admin,
    });

  } catch (error) {
    console.error("REGISTER ADMIN ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/auth/me     (requires auth token)
// Returns full user + their role-specific profile
// ─────────────────────────────────────────────────────────────
export const getMe = async (req, res) => {
  try {
    // req.user is set by authMiddleware { id, role }
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const profile = await getProfile(user.role, user._id);

    return res.status(200).json({
      success: true,
      user,
      profile,
    });

  } catch (error) {
    console.error("GET ME ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/auth/forgot-password
// Body: { email, newPassword }
// (OTP verification is handled separately via /api/otp routes
//  — call this only after OTP is verified)
// ─────────────────────────────────────────────────────────────
export const forgotPassword = async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ success: false, message: "No account with this email" });
    }

    // Setting password triggers pre-save hook → bcrypt hash
    user.password = newPassword;
    await user.save();

    return res.status(200).json({ success: true, message: "Password updated successfully" });

  } catch (error) {
    console.error("FORGOT PASSWORD ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/auth/change-password    (requires auth token)
// Body: { currentPassword, newPassword }
// ─────────────────────────────────────────────────────────────
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Must re-fetch with password field (toJSON strips it)
    const user = await User.findById(req.user.id);

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Current password is incorrect" });
    }

    user.password = newPassword;
    await user.save();

    return res.status(200).json({ success: true, message: "Password changed successfully" });

  } catch (error) {
    console.error("CHANGE PASSWORD ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
