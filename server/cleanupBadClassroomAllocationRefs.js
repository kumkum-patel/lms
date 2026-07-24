/**
 * CLASSROOM ALLOCATION CLEANUP SCRIPT
 * ────────────────────────────────────────────────────────────
 * Finds any ClassroomAllocation record with a corrupted (non-
 * ObjectId) value in departmentId / semesterId / invigilator —
 * this is exactly what causes:
 *   "Cast to ObjectId failed for value "ugjh" ... for model Faculty"
 * when the Classroom Allocation page tries to populate() it.
 *
 * Safe to run multiple times (idempotent) — only touches records
 * that actually have a bad value.
 *
 * Usage:
 *   cd server
 *   node cleanupBadClassroomAllocationRefs.js
 * ────────────────────────────────────────────────────────────
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

const isValidId = (v) => v != null && mongoose.Types.ObjectId.isValid(v) && String(new mongoose.Types.ObjectId(v)) === String(v);

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB ✅");

  const collection = mongoose.connection.db.collection("classroomallocations");
  const allDocs = await collection.find({}).toArray();
  console.log(`Scanning ${allDocs.length} classroom allocation record(s)...`);

  let fixed = 0;
  for (const doc of allDocs) {
    const updates = {};
    const unsets = {};

    if (doc.departmentId !== undefined && doc.departmentId !== null && !isValidId(doc.departmentId)) {
      console.log(`  Record ${doc._id}: bad departmentId = ${JSON.stringify(doc.departmentId)} → removing`);
      unsets.departmentId = "";
    }
    if (doc.semesterId !== undefined && doc.semesterId !== null && !isValidId(doc.semesterId)) {
      console.log(`  Record ${doc._id}: bad semesterId = ${JSON.stringify(doc.semesterId)} → removing`);
      unsets.semesterId = "";
    }
    if (doc.invigilator !== undefined && doc.invigilator !== null && !isValidId(doc.invigilator)) {
      console.log(`  Record ${doc._id}: bad invigilator = ${JSON.stringify(doc.invigilator)} → removing`);
      unsets.invigilator = "";
    }

    if (Object.keys(unsets).length > 0) {
      await collection.updateOne({ _id: doc._id }, { $unset: unsets });
      fixed++;
    }
  }

  console.log(`\nDone. Fixed ${fixed} record(s) out of ${allDocs.length}. ✅`);
  console.log(
    fixed > 0
      ? "Note: department/semester/invigilator on the fixed record(s) are now blank — re-edit them from Manage Classroom Allocation to set correct values."
      : "No corrupted references found."
  );

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error("CLEANUP ERROR:", err);
  process.exit(1);
});
