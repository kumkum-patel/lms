import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

import User from "./models/User.js";

const EMAIL = "tpo@atsscollege.edu";
const PASSWORD = "Tpo@12345";
const NAME = "Placement Officer";

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");

  const existing = await User.findOne({ email: EMAIL });
  if (existing) {
    console.log(`A user with email "${EMAIL}" already exists (role: ${existing.role}).`);
    console.log("Delete that account first, or change EMAIL in this script, then re-run.");
    await mongoose.disconnect();
    return;
  }

  const tpoUser = await User.create({
    name: NAME,
    email: EMAIL,
    password: PASSWORD,
    role: "tpo",
  });

  console.log("\nTPO account created successfully:");
  console.log(`   Email:    ${tpoUser.email}`);
  console.log(`   Password: ${PASSWORD}`);
  console.log(`   Role:     ${tpoUser.role}`);
  console.log("\nLog in at /login with these credentials, then visit /placement.");

  await mongoose.disconnect();
};

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
