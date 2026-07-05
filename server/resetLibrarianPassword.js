/**
 * RESET LIBRARIAN PASSWORD
 * ─────────────────────────────────────────────
 * Resets the password for a librarian by email.
 * Relies on the User model's own pre-save hashing hook.
 *
 * Usage:
 *   cd server
 *   node resetLibrarianPassword.js
 */
import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

import User from "./models/User.js";

const EMAIL_TO_RESET = "librarian@test.com";
const NEW_PASSWORD    = "Librarian@1234"; // change this to whatever you want

async function run() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to MongoDB");

    const user = await User.findOne({ email: EMAIL_TO_RESET, role: "librarian" });
    if (!user) {
      console.log(`\n⚠️  No librarian found with email: ${EMAIL_TO_RESET}`);
      return;
    }

    user.password = NEW_PASSWORD; // triggers the model's pre-save hash hook
    await user.save();

    console.log(`\n🔑 Password reset for ${user.email}`);
    console.log(`   New password: ${NEW_PASSWORD}`);
    console.log(`   ⚠️  Change this after logging in!`);
  } catch (err) {
    console.error("❌ Failed:", err.message);
  } finally {
    await mongoose.disconnect();
    console.log("🔌 Disconnected");
  }
}

run();