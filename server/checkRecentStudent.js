// Run this in YOUR server folder: node checkRecentStudent.js
// Lists the 5 most recently created Users with role=student,
// to confirm whether the account was actually created.
import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./models/User.js";
import Student from "./models/Student.js";

dotenv.config();

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected ✅\n");

  const recentStudents = await User.find({ role: "student" })
    .sort({ createdAt: -1 })
    .limit(5);

  console.log(`Found ${recentStudents.length} most recent student user(s):\n`);
  for (const u of recentStudents) {
    const profile = await Student.findOne({ userId: u._id });
    console.log(`- ${u.name} <${u.email}> created ${u.createdAt}`);
    console.log(`  studentId: ${profile?.studentId || "(no profile found!)"}`);
  }

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error("Script failed:", err);
  process.exit(1);
});