// Checks whether the minimum setup exists for Stage E testing:
// a Class with a teacher, and a Student linked to that class.
import mongoose from "mongoose";
import dotenv from "dotenv";
import Class from "./models/Class.js";
import Student from "./models/Student.js";

dotenv.config();

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected ✅\n");

  const classes = await Class.find().populate("classTeacher", "userId").populate("department", "name");
  console.log(`Classes: ${classes.length}`);
  for (const c of classes) {
    console.log(`  - ${c.name} | Teacher assigned: ${c.classTeacher ? "YES" : "NO"}`);
  }

  console.log("");
  const studentsWithClass = await Student.find({ classRef: { $exists: true, $ne: null } })
    .populate("userId", "name email");
  console.log(`Students linked to a class: ${studentsWithClass.length}`);
  for (const s of studentsWithClass) {
    console.log(`  - ${s.userId?.name} (${s.studentId}) | parent email: ${s.parent?.email || "NONE"}`);
  }

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error("Script failed:", err);
  process.exit(1);
});