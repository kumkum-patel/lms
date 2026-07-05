import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Student, { generateRollNo } from "../models/Student.js";
import Faculty from "../models/Faculty.js";
import Admin from "../models/Admin.js";
import AdmissionOfficer from "../models/AdmissionOfficer.js";
import Librarian from "../models/Librarian.js";
import Parent from "../models/Parent.js";

// ─────────────────────────────────────────────────────────────
// HELPER — sign JWT
// ─────────────────────────────────────────────────────────────
const signToken = (userId, role) =>
  jwt.sign({ id: userId, role }, process.env.JWT_SECRET, { expiresIn: "7d" });

// ─────────────────────────────────────────────────────────────
// HELPER — fetch role-specific profile by userId
// ─────────────────────────────────────────────────────────────
const getProfile = async (role, userId) => {
  if (role === "student") return Student.findOne({ userId });
  if (role === "faculty") return Faculty.findOne({ userId });
  if (role === "admin")   return Admin.findOne({ userId });
  if (role === "admission_officer") return AdmissionOfficer.findOne({ userId });
  if (role === "librarian") return Librarian.findOne({ userId });
  if (role === "parent") {
    return Parent.findOne({ userId }).populate({
      path: "children",
      populate: { path: "userId", select: "name email" },
    });
  }
  return null;
};

// ─────────────────────────────────────────────────────────────
// HELPER — is a string an email address?
// ─────────────────────────────────────────────────────────────
const isEmail = (str) => /^\S+@\S+\.\S+$/.test(str);

// ─────────────────────────────────────────────────────────────
// POST /api/auth/login
// ─────────────────────────────────────────────────────────────
export const login = async (req, res) => {
  try {
    const { email: loginField, password } = req.body;

    if (!loginField || !password) {
      return res.status(400).json({ success: false, message: "Login ID and password are required" });
    }

    let user = null;

    if (isEmail(loginField)) {
      user = await User.findOne({ email: loginField.toLowerCase() });
      if (!user) {
        return res.status(404).json({ success: false, message: "No account found with this email" });
      }
    } else {
      const student = await Student.findOne({
        rollNo: loginField.trim().toUpperCase(),
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "No student found with this roll number",
        });
      }

      user = await User.findById(student.userId);
      if (!user) {
        return res.status(404).json({ success: false, message: "User account not found" });
      }
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated. Contact admin.",
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid password" });
    }

    const profile = await getProfile(user.role, user._id);
    const token   = signToken(user._id, user.role);

    return res.status(200).json({
      success:            true,
      message:            "Login successful",
      token,
      mustChangePassword: user.mustChangePassword,
      user: {
        _id:   user._id,
        name:  user.name,
        email: user.email,
        role:  user.role,
      },
      profile: profile || null,
    });

  } catch (error) {
    console.error("LOGIN ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/auth/register-student
// ─────────────────────────────────────────────────────────────
export const registerStudent = async (req, res) => {
  try {
    const {
      name, email, password,
      prn, phone, course, year, semester, address, admissionDate,
      emailVerified,
      parent,
    } = req.body;

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(400).json({ success: false, message: "Email already registered" });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: "student",
      mustChangePassword: true,
    });

    const student = await Student.create({
      userId: user._id,
      prn,
      phone,
      phoneVerified: emailVerified || false,
      course,
      year,
      semester,
      address,
      admissionDate,
      ...(parent && {
        parent: {
          name:          parent.name,
          contact:       parent.contact,
          email:         parent.email,
          relationship:  parent.relationship,
          phoneVerified: parent.emailVerified || false,
        },
      }),
    });

    user.password = student.rollNo;
    await user.save();

    console.log(`✅ Student: ${name} | Roll: ${student.rollNo} | Initial pwd = roll number`);

    return res.status(201).json({
      success: true,
      message: "Student registered successfully",
      user,
      student,
      rollNo: student.rollNo,
    });

  } catch (error) {
    console.error("REGISTER STUDENT ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/auth/preview-rollno?course=BCA&year=First Year
// ─────────────────────────────────────────────────────────────
export const previewRollNo = async (req, res) => {
  try {
    const { course, year } = req.query;
    if (!course || !year) {
      return res.status(400).json({ success: false, message: "course and year are required" });
    }

    const count = await Student.countDocuments({
      course,
      year,
      rollNo: { $exists: true, $ne: null },
    });

    const preview = generateRollNo(course, year, count + 1);
    return res.status(200).json({ success: true, rollNo: preview });

  } catch (error) {
    console.error("PREVIEW ROLLNO ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/auth/register-faculty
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

    const user    = await User.create({ name, email, password, role: "faculty" });
    const faculty = await Faculty.create({
      userId: user._id,
      phone, gender, department, qualification, experience,
      teacherId, joiningDate, currentAddress, permanentAddress,
    });

    return res.status(201).json({ success: true, message: "Faculty registered successfully", user, faculty });

  } catch (error) {
    console.error("REGISTER FACULTY ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/auth/register-admin
// ─────────────────────────────────────────────────────────────
export const registerAdmin = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(400).json({ success: false, message: "Email already registered" });
    }

    const user  = await User.create({ name, email, password, role: "admin" });
    const admin = await Admin.create({ userId: user._id, phone });

    return res.status(201).json({ success: true, message: "Admin registered successfully", user, admin });

  } catch (error) {
    console.error("REGISTER ADMIN ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/auth/register-admission-officer
// ─────────────────────────────────────────────────────────────
export const registerAdmissionOfficer = async (req, res) => {
  try {
    const { name, email, password, phone, employeeId } = req.body;

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(400).json({ success: false, message: "Email already registered" });
    }

    const user    = await User.create({ name, email, password, role: "admission_officer" });
    const officer = await AdmissionOfficer.create({ userId: user._id, phone, employeeId });

    return res.status(201).json({ success: true, message: "Admission officer registered successfully", user, officer });

  } catch (error) {
    console.error("REGISTER ADMISSION OFFICER ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/auth/register-librarian
// Body: { name, email, password, phone, employeeId }
// ─────────────────────────────────────────────────────────────
export const registerLibrarian = async (req, res) => {
  try {
    const { name, email, password, phone, employeeId } = req.body;

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(400).json({ success: false, message: "Email already registered" });
    }

    const user      = await User.create({ name, email, password, role: "librarian" });
    const librarian = await Librarian.create({ userId: user._id, phone, employeeId });

    return res.status(201).json({
      success:  true,
      message:  "Librarian registered successfully",
      user,
      librarian,
    });

  } catch (error) {
    console.error("REGISTER LIBRARIAN ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/auth/me
// ─────────────────────────────────────────────────────────────
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const profile = await getProfile(user.role, user._id);
    return res.status(200).json({ success: true, user, profile });

  } catch (error) {
    console.error("GET ME ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/auth/forgot-password
// Body: { email, newPassword }
// ─────────────────────────────────────────────────────────────
export const forgotPassword = async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ success: false, message: "No account with this email" });
    }

    user.password = newPassword;
    await user.save();

    return res.status(200).json({ success: true, message: "Password updated successfully" });

  } catch (error) {
    console.error("FORGOT PASSWORD ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/auth/change-password   (requires auth token)
// Body: { currentPassword, newPassword }
// ─────────────────────────────────────────────────────────────
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user.id);

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Current password is incorrect" });
    }

    user.password           = newPassword;
    user.mustChangePassword = false;
    await user.save();

    return res.status(200).json({ success: true, message: "Password changed successfully" });

  } catch (error) {
    console.error("CHANGE PASSWORD ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};