/**
 * MIGRATION SCRIPT
 * ────────────────────────────────────────────────────────────
 * Converts old Student and Faculty collections (which each had
 * their own email + password) into the new central User model
 * with separate profile documents.
 *
 * RUN ONCE on your existing database, then delete this file.
 *
 * Usage:
 *   cd server
 *   node migrate.js
 *
 * What it does:
 *   1. Reads every document from the OLD Student collection
 *   2. Creates a User (role: student) for each
 *   3. Creates a Student profile linked via userId
 *   4. Reads every document from the OLD Faculty collection
 *   5. Creates a User (role: faculty) for each
 *   6. Creates a Faculty profile linked via userId
 *   7. Creates one Admin User if none exists
 * ────────────────────────────────────────────────────────────
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcrypt";

dotenv.config();

// ── New models ───────────────────────────────────────────────
import User    from "./models/User.js";
import Student from "./models/Student.js";
import Faculty from "./models/Faculty.js";
import Admin   from "./models/Admin.js";

// ── OLD schemas (inline — don't import new models for these) ─
const OldStudentSchema = new mongoose.Schema({
  fullName:      String,
  email:         String,
  phone:         String,
  password:      String,
  course:        String,
  year:          String,
  rollNo:        String,
  admissionDate: Date,
  address:       String,
  status:        String,
  courses:       Array,
}, { timestamps: true, collection: "students" });   // reads same collection

const OldFacultySchema = new mongoose.Schema({
  fullName:         String,
  gender:           String,
  email:            String,
  phone:            String,
  password:         String,
  currentAddress:   String,
  permanentAddress: String,
  qualification:    String,
  experience:       String,
  department:       String,
  teacherId:        String,
  joiningDate:      String,
}, { collection: "faculties" });

// Use different model names to avoid conflicts
const OldStudent = mongoose.model("OldStudent", OldStudentSchema);
const OldFaculty = mongoose.model("OldFaculty", OldFacultySchema);

// ─────────────────────────────────────────────────────────────
async function migrateStudents() {
  const oldStudents = await OldStudent.find();
  console.log(`\n📚 Found ${oldStudents.length} students to migrate`);

  let created = 0, skipped = 0, errors = 0;

  for (const old of oldStudents) {
    try {
      // Skip if a User with this email already exists
      const exists = await User.findOne({ email: old.email?.toLowerCase() });
      if (exists) {
        console.log(`  ⏭  Skipping ${old.email} — already migrated`);
        skipped++;
        continue;
      }

      // Old passwords are plain text — hash them now
      // (User pre-save hook will hash again, so pass raw here)
      const user = await User.create({
        name:     old.fullName || "Unknown",
        email:    old.email?.toLowerCase(),
        password: old.password || "changeme123",  // default if missing
        role:     "student",
      });

      await Student.create({
        userId:        user._id,
        phone:         old.phone,
        course:        old.course,
        year:          old.year,
        rollNo:        old.rollNo,
        admissionDate: old.admissionDate,
        address:       old.address,
        status:        old.status || "Active",
        courses:       old.courses || [],
      });

      console.log(`  ✅ Migrated student: ${old.email}`);
      created++;
    } catch (err) {
      console.error(`  ❌ Error migrating student ${old.email}:`, err.message);
      errors++;
    }
  }

  console.log(`\n  Students — created: ${created}, skipped: ${skipped}, errors: ${errors}`);
}

// ─────────────────────────────────────────────────────────────
async function migrateFaculty() {
  const oldFaculty = await OldFaculty.find();
  console.log(`\n👩‍🏫 Found ${oldFaculty.length} faculty to migrate`);

  let created = 0, skipped = 0, errors = 0;

  for (const old of oldFaculty) {
    try {
      const exists = await User.findOne({ email: old.email?.toLowerCase() });
      if (exists) {
        console.log(`  ⏭  Skipping ${old.email} — already migrated`);
        skipped++;
        continue;
      }

      const user = await User.create({
        name:     old.fullName || "Unknown",
        email:    old.email?.toLowerCase(),
        password: old.password || "changeme123",
        role:     "faculty",
      });

      await Faculty.create({
        userId:           user._id,
        phone:            old.phone,
        gender:           old.gender,
        currentAddress:   old.currentAddress,
        permanentAddress: old.permanentAddress,
        qualification:    old.qualification,
        experience:       old.experience,
        department:       old.department,
        teacherId:        old.teacherId,
        joiningDate:      old.joiningDate,
      });

      console.log(`  ✅ Migrated faculty: ${old.email}`);
      created++;
    } catch (err) {
      console.error(`  ❌ Error migrating faculty ${old.email}:`, err.message);
      errors++;
    }
  }

  console.log(`\n  Faculty — created: ${created}, skipped: ${skipped}, errors: ${errors}`);
}

// ─────────────────────────────────────────────────────────────
async function createDefaultAdmin() {
  const ADMIN_EMAIL    = process.env.ADMIN_EMAIL    || "admin@lms.com";
  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin@1234";
  const ADMIN_NAME     = process.env.ADMIN_NAME     || "Super Admin";

  const exists = await User.findOne({ email: ADMIN_EMAIL, role: "admin" });
  if (exists) {
    console.log(`\n🔑 Admin already exists: ${ADMIN_EMAIL}`);
    return;
  }

  const user = await User.create({
    name:     ADMIN_NAME,
    email:    ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    role:     "admin",
  });

  await Admin.create({ userId: user._id });

  console.log(`\n🔑 Default admin created`);
  console.log(`   Email:    ${ADMIN_EMAIL}`);
  console.log(`   Password: ${ADMIN_PASSWORD}`);
  console.log(`   ⚠️  Change this password immediately after first login!`);
}

// ─────────────────────────────────────────────────────────────
async function run() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to MongoDB");

    await migrateStudents();
    await migrateFaculty();
    await createDefaultAdmin();

    console.log("\n🎉 Migration complete!\n");
  } catch (err) {
    console.error("Migration failed:", err);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

run();
