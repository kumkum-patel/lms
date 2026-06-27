// Lists every AdmissionForm with its key fields, most recent first,
// so you can immediately see which one is your latest test and
// whether its parent email actually saved.
import mongoose from "mongoose";
import dotenv from "dotenv";
import AdmissionForm from "./models/AdmissionForm.js";

dotenv.config();

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected ✅\n");

  const forms = await AdmissionForm.find().sort({ createdAt: -1 }).limit(10);

  console.log(`Showing ${forms.length} most recent admission form(s):\n`);
  forms.forEach((f) => {
    console.log(`─────────────────────────────────────`);
    console.log(`Submitted: ${f.createdAt}`);
    console.log(`Student email: ${f.email}`);
    console.log(`Full name: ${f.fullName}`);
    console.log(`reviewStatus: ${f.reviewStatus}`);
    console.log(`primaryParentEmail: ${JSON.stringify(f.primaryParentEmail)}`);
    console.log(`primaryParentName: ${JSON.stringify(f.primaryParentName)}`);
  });

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error("Script failed:", err);
  process.exit(1);
});