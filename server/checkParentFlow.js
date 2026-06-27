// Diagnostic: checks why a parent account might not have been created
// for a specific student email, by inspecting the AdmissionForm data
// that the confirm action actually used.
import mongoose from "mongoose";
import dotenv from "dotenv";
import AdmissionForm from "./models/AdmissionForm.js";
import User from "./models/User.js";
import Parent from "./models/Parent.js";

dotenv.config();

const STUDENT_EMAIL = "kumkump793+admtest1@gmail.com"; // <-- change if needed

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected ✅\n");

  const form = await AdmissionForm.findOne({ email: STUDENT_EMAIL.toLowerCase() });

  if (!form) {
    console.log("No admission form found for this email.");
    await mongoose.disconnect();
    process.exit(0);
  }

  console.log("Admission form found:");
  console.log("  reviewStatus:", form.reviewStatus);
  console.log("  primaryParentName:", JSON.stringify(form.primaryParentName));
  console.log("  primaryParentEmail:", JSON.stringify(form.primaryParentEmail));
  console.log("  primaryParentRelationship:", JSON.stringify(form.primaryParentRelationship));
  console.log("  fatherName:", form.fatherName);
  console.log("  parentContact:", form.parentContact);

  if (form.primaryParentEmail) {
    const parentUser = await User.findOne({ email: form.primaryParentEmail.toLowerCase() });
    console.log("\nParent User account:", parentUser ? `Found — role: ${parentUser.role}` : "NOT FOUND");

    if (parentUser) {
      const parentProfile = await Parent.findOne({ userId: parentUser._id });
      console.log("Parent profile:", parentProfile ? `Found — children: ${parentProfile.children.length}` : "NOT FOUND");
    }
  } else {
    console.log("\n⚠️  primaryParentEmail is empty/missing on this form — that's why no parent account was created.");
  }

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error("Script failed:", err);
  process.exit(1);
});