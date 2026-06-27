// Diagnostic: manually replays the account-creation portion of the
// "confirm" action for a specific AdmissionForm, with full error output,
// WITHOUT actually saving anything (dry run) — to find the real error.
import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./models/User.js";
import Student from "./models/Student.js";
import AdmissionForm from "./models/AdmissionForm.js";

dotenv.config();

const FORM_ID = "6a37c6f3c454eb9ad2d6b832"; // kumkum patel / patelkumkum301@gmail.com

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected ✅\n");

  const admissionForm = await AdmissionForm.findById(FORM_ID);
  if (!admissionForm) {
    console.log("Form not found!");
    process.exit(1);
  }

  console.log("Form data relevant to account creation:");
  console.log("  email:", admissionForm.email);
  console.log("  fullName:", admissionForm.fullName);
  console.log("  mobile:", admissionForm.mobile);
  console.log("  gender:", admissionForm.gender);
  console.log("  address:", admissionForm.address);
  console.log("  selectedCourse:", admissionForm.selectedCourse);
  console.log("  primaryParentName:", JSON.stringify(admissionForm.primaryParentName));
  console.log("  primaryParentEmail:", JSON.stringify(admissionForm.primaryParentEmail));
  console.log("  parentContact:", JSON.stringify(admissionForm.parentContact));
  console.log("  primaryParentRelationship:", JSON.stringify(admissionForm.primaryParentRelationship));
  console.log("  fatherName:", admissionForm.fatherName);
  console.log("");

  try {
    const testUser = new User({
      name: admissionForm.fullName,
      email: admissionForm.email,
      password: "TestPassword123",
      role: "student",
    });
    await testUser.validate();
    console.log("✅ User document would be VALID");
  } catch (err) {
    console.log("❌ User validation FAILED:", err.message);
  }

  try {
    const testStudent = new Student({
      userId: new mongoose.Types.ObjectId(),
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
    await testStudent.validate();
    console.log("✅ Student document would be VALID");
  } catch (err) {
    console.log("❌ Student validation FAILED:", err.message);
  }

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error("Script failed:", err);
  process.exit(1);
});