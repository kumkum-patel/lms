import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./models/User.js";
import Student from "./models/Student.js";
import AdmissionForm from "./models/AdmissionForm.js";
import Enquiry from "./models/Enquiry.js";

dotenv.config();

const EMAILS_TO_CHECK = ["patelkumkum301@gmail.com", "kumkump793@gmail.com"];

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected ✅\n");

  for (const email of EMAILS_TO_CHECK) {
    console.log(`\n=== ${email} ===`);

    const user = await User.findOne({ email: email.toLowerCase() });
    console.log("User account:", user ? `Found — role: ${user.role}, id: ${user._id}` : "NOT FOUND");

    if (user) {
      const student = await Student.findOne({ userId: user._id });
      console.log("Student profile:", student ? `Found — studentId: ${student.studentId}` : "NOT FOUND");
    }

    const form = await AdmissionForm.findOne({ email: email.toLowerCase() });
    console.log("Admission form:", form ? `Found — reviewStatus: ${form.reviewStatus}, _id: ${form._id}` : "NOT FOUND");

    if (form) {
      const enquiry = await Enquiry.findById(form.enquiry);
      console.log("Linked enquiry:", enquiry ? `Found — status: ${enquiry.status}` : "NOT FOUND");
      console.log("Form email field:", form.email);
      console.log("Form fullName:", form.fullName);
    }
  }

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error("Script failed:", err);
  process.exit(1);
});