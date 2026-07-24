/**
 * HOD MIGRATION SCRIPT
 * ────────────────────────────────────────────────────────────
 * Converts the old singular Faculty.hodDepartment field into the
 * new Faculty.hodDepartments array (see models/Faculty.js).
 *
 * Safe to run multiple times (idempotent) — it only touches
 * documents that still have a legacy hodDepartment value.
 *
 * RUN ONCE after pulling the new Faculty model, then you can
 * delete this file.
 *
 * Usage:
 *   cd server
 *   node hodMigrateSingularField.js
 * ────────────────────────────────────────────────────────────
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB ✅");

  const db = mongoose.connection.db;
  const facultyCollection = db.collection("faculties");

  // Find any faculty docs still holding the OLD singular field.
  // (Mongoose already stopped writing to it since the schema no
  // longer declares it, but old data may still have it.)
  const legacyDocs = await facultyCollection
    .find({ hodDepartment: { $exists: true, $ne: null } })
    .toArray();

  console.log(`Found ${legacyDocs.length} faculty doc(s) with legacy hodDepartment field.`);

  let migrated = 0;
  for (const doc of legacyDocs) {
    const existingArray = Array.isArray(doc.hodDepartments) ? doc.hodDepartments : [];
    const alreadyPresent = existingArray.some(
      (id) => id.toString() === doc.hodDepartment.toString()
    );

    const newArray = alreadyPresent
      ? existingArray
      : [...existingArray, doc.hodDepartment];

    await facultyCollection.updateOne(
      { _id: doc._id },
      {
        $set: { hodDepartments: newArray },
        $unset: { hodDepartment: "" },
      }
    );
    migrated++;
  }

  console.log(`Migrated ${migrated} faculty doc(s). Done ✅`);
  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error("MIGRATION ERROR:", err);
  process.exit(1);
});
