import PlacedStudent from "../models/PlacedStudent.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const deleteFile = (relativePath) => {
  if (!relativePath) return;
  const filePath = path.join(__dirname, "..", relativePath);
  fs.unlink(filePath, () => {});
};

// ── GET /api/placement/placed-students ──────────────────────────
// Supports search (?search=) and filters (?department=&year=&company=&minPackage=&maxPackage=)
export const getPlacedStudents = async (req, res) => {
  try {
    const { search, department, year, company, minPackage, maxPackage, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (department) filter.department = department;
    if (year) filter.year = year;
    if (company) filter.companyPlaced = { $regex: company, $options: "i" };
    if (minPackage || maxPackage) {
      filter.package = {};
      if (minPackage) filter.package.$gte = Number(minPackage);
      if (maxPackage) filter.package.$lte = Number(maxPackage);
    }
    if (search) {
      filter.$or = [
        { studentName: { $regex: search, $options: "i" } },
        { prn: { $regex: search, $options: "i" } },
        { companyPlaced: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [students, total] = await Promise.all([
      PlacedStudent.find(filter)
        .populate("department", "name")
        .sort({ placementDate: -1 })
        .skip(skip)
        .limit(Number(limit)),
      PlacedStudent.countDocuments(filter),
    ]);

    res.json({
      success: true,
      count: students.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      data: students,
    });
  } catch (err) {
    console.error("GET PLACED STUDENTS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching placed students" });
  }
};

// ── GET /api/placement/placed-students/:id ──────────────────────
export const getPlacedStudentById = async (req, res) => {
  try {
    const student = await PlacedStudent.findById(req.params.id).populate("department", "name");
    if (!student) {
      return res.status(404).json({ success: false, message: "Placed student record not found" });
    }
    res.json({ success: true, data: student });
  } catch (err) {
    console.error("GET PLACED STUDENT ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching placed student" });
  }
};

// ── POST /api/placement/placed-students ─────────────────────────
export const createPlacedStudent = async (req, res) => {
  try {
    const {
      studentName,
      prn,
      department,
      course,
      year,
      companyPlaced,
      hiringPartner,
      package: pkg,
      jobRole,
      placementDate,
      location,
      linkedIn,
      isAtss,
    } = req.body;

    if (!studentName || !companyPlaced || !pkg || !placementDate) {
      return res.status(400).json({
        success: false,
        message: "studentName, companyPlaced, package and placementDate are required",
      });
    }

    const files = req.files || {};

    const student = await PlacedStudent.create({
      studentName,
      prn,
      department: department || undefined,
      course,
      year,
      companyPlaced,
      hiringPartner: hiringPartner || undefined,
      package: Number(pkg),
      jobRole,
      placementDate,
      location,
      linkedIn,
      isAtss: isAtss === "true" || isAtss === true,
      photo: files.photo ? `/uploads/placement-student-photos/${files.photo[0].filename}` : "",
      offerLetter: files.offerLetter ? `/uploads/placement-offer-letters/${files.offerLetter[0].filename}` : "",
      addedBy: req.user.id,
    });

    res.status(201).json({ success: true, message: "Placed student added", data: student });
  } catch (err) {
    console.error("CREATE PLACED STUDENT ERROR:", err);
    res.status(500).json({ success: false, message: "Server error creating placed student" });
  }
};

// ── PUT /api/placement/placed-students/:id ──────────────────────
export const updatePlacedStudent = async (req, res) => {
  try {
    const student = await PlacedStudent.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: "Placed student record not found" });
    }

    const fields = [
      "studentName",
      "prn",
      "department",
      "course",
      "year",
      "companyPlaced",
      "hiringPartner",
      "jobRole",
      "placementDate",
      "location",
      "linkedIn",
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) student[f] = req.body[f];
    });

    if (req.body.package !== undefined) student.package = Number(req.body.package);
    if (req.body.isAtss !== undefined) student.isAtss = req.body.isAtss === "true" || req.body.isAtss === true;

    const files = req.files || {};
    if (files.photo) {
      deleteFile(student.photo);
      student.photo = `/uploads/placement-student-photos/${files.photo[0].filename}`;
    }
    if (files.offerLetter) {
      deleteFile(student.offerLetter);
      student.offerLetter = `/uploads/placement-offer-letters/${files.offerLetter[0].filename}`;
    }

    await student.save();
    res.json({ success: true, message: "Placed student updated", data: student });
  } catch (err) {
    console.error("UPDATE PLACED STUDENT ERROR:", err);
    res.status(500).json({ success: false, message: "Server error updating placed student" });
  }
};

// ── DELETE /api/placement/placed-students/:id ───────────────────
export const deletePlacedStudent = async (req, res) => {
  try {
    const student = await PlacedStudent.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: "Placed student record not found" });
    }
    deleteFile(student.photo);
    deleteFile(student.offerLetter);
    await student.deleteOne();
    res.json({ success: true, message: "Placed student record deleted" });
  } catch (err) {
    console.error("DELETE PLACED STUDENT ERROR:", err);
    res.status(500).json({ success: false, message: "Server error deleting placed student" });
  }
};
