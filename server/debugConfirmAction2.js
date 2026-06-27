// Attempts the REAL User.create() + Student.create() calls (not just
// .validate()) so we catch database-level errors like duplicate keys,
// then immediately deletes anything created so this is non-destructive.
import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./models/User.js";
import Student from "./models/Student.js";
import AdmissionForm from "./models/AdmissionForm.js";

dotenv.config();

const FORM_ID = "6a37c6f3c454eb9ad2d6b832";

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected ✅\n");

  const admissionForm = await AdmissionForm.findById(FORM_ID);

  const allMatches = await User.find({
    email: { $regex: new RegExp(`^${admissionForm.email}$`, "i") },
  });
  console.log(`Users matching "${admissionForm.email}" (case-insensitive):`, allMatches.length);
  allMatches.forEach((u) => console.log("  -", u.email, "| role:", u.role, "| id:", u._id));

  console.log("\nAttempting real User.create()...");
  let newUser;
  try {
    newUser = await User.create({
      name: admissionForm.fullName,
      email: admissionForm.email,
      password: "TestPassword123",
      role: "student",
    });
    console.log("✅ User created:", newUser._id);
  } catch (err) {
    console.log("❌ User.create() FAILED:");
    console.log("   name:", err.name);
    console.log("   message:", err.message);
    console.log("   code:", err.code);
    await mongoose.disconnect();
    process.exit(1);
  }

  console.log("\nAttempting real Student.create()...");
  try {
    const newStudent = await Student.create({
      userId: newUser._id,
      phone: admissionForm.mobile,
      gender: admissionForm.gender,
      address: admissionForm.address,
      admissionDate: new Date(),
      course: admissionForm.selectedCourse,
      parent: {
        name: admissionForm.primaryParentName || admissionForm.fatherName,
        contact: admissionForm.parentContact,
        email: admissionForm.primaryParentEmail,
        relationship: admissionForm.primaryParentRelationship || "Father",
      },
    });
    console.log("✅ Student created:", newStudent._id, "studentId:", newStudent.studentId);
  } catch (err) {
    console.log("❌ Student.create() FAILED:");
    console.log("   name:", err.name);
    console.log("   message:", err.message);
    console.log("   code:", err.code);
  }

  console.log("\nCleaning up test records...");
  await User.findByIdAndDelete(newUser._id);
  await Student.deleteMany({ userId: newUser._id });
  console.log("Done.");

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error("Script failed:", err);
  process.exit(1);
});