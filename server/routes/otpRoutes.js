import express from "express";
import Otp from "../models/Otp.js";
import { sendMail } from "../utils/mailer.js";

const router = express.Router();

// ─────────────────────────────────────────────────────────────
// HELPER — generate 6-digit OTP
// ─────────────────────────────────────────────────────────────
const generateOTP = () =>
  Math.floor(100000 + Math.random() * 900000).toString();

// ─────────────────────────────────────────────────────────────
// POST /api/otp/send-otp        (original — kept for backward compat)
// Body: { mobile }
// Saves OTP to DB and logs it to console (no SMS provider yet)
// ─────────────────────────────────────────────────────────────
router.post("/send-otp", async (req, res) => {
  try {
    const { mobile } = req.body;
    if (!mobile) {
      return res.status(400).json({ success: false, message: "Mobile number is required" });
    }

    const otp = generateOTP();
    await Otp.deleteMany({ mobile });
    await Otp.create({ mobile, otp });

    // ── TODO: Replace console.log with real SMS when provider is ready ──
    // Example (Twilio): await twilioClient.messages.create({ to: mobile, from: '...', body: `Your OTP: ${otp}` });
    console.log("=======================");
    console.log("OTP for", mobile, "=", otp);
    console.log("=======================");

    return res.status(200).json({ success: true, message: "OTP sent successfully" });
  } catch (error) {
    console.error("SEND OTP ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/otp/verify-otp      (original — kept for backward compat)
// Body: { mobile, otp }
// ─────────────────────────────────────────────────────────────
router.post("/verify-otp", async (req, res) => {
  try {
    const { mobile, otp } = req.body;
    if (!mobile || !otp) {
      return res.status(400).json({ success: false, message: "Mobile and OTP are required" });
    }

    const record = await Otp.findOne({ mobile, otp });
    if (!record) {
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    await Otp.deleteMany({ mobile });
    return res.status(200).json({ success: true, message: "OTP verified successfully" });
  } catch (error) {
    console.error("VERIFY OTP ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/otp/send-phone-otp
// Body: { phone, purpose }   purpose = "student" | "parent"
// Sends OTP to verify a phone number during student registration.
// OTP is stored in DB against the phone number (expires in 5 min).
// ─────────────────────────────────────────────────────────────
router.post("/send-phone-otp", async (req, res) => {
  try {
    const { phone, purpose } = req.body;

    if (!phone) {
      return res.status(400).json({ success: false, message: "Phone number is required" });
    }
    if (!/^[0-9]{10}$/.test(phone)) {
      return res.status(400).json({ success: false, message: "Enter a valid 10-digit phone number" });
    }

    const otp = generateOTP();

    // Delete any old OTP for this phone
    await Otp.deleteMany({ mobile: phone });
    await Otp.create({ mobile: phone, otp });

    // ── TODO: Integrate SMS provider here ──────────────────────────────
    // Option 1 — Twilio (international):
    //   npm install twilio
    //   const client = twilio(process.env.TWILIO_SID, process.env.TWILIO_TOKEN);
    //   await client.messages.create({ to: `+91${phone}`, from: process.env.TWILIO_FROM, body: `Your LMS OTP is ${otp}. Valid for 5 minutes.` });
    //
    // Option 2 — MSG91 (India, cheaper):
    //   Use axios to call https://api.msg91.com/api/v5/otp
    //   Set MSG91_AUTHKEY and MSG91_TEMPLATE_ID in .env
    //
    // For now: OTP is printed to console so you can test without SMS cost.
    console.log(`==========================`);
    console.log(`[${purpose?.toUpperCase() || "PHONE"} OTP] ${phone} → ${otp}`);
    console.log(`==========================`);

    return res.status(200).json({
      success: true,
      message: `OTP sent to ${phone.slice(0, 2)}xxxxxxxx${phone.slice(-2)}`,
    });
  } catch (error) {
    console.error("SEND PHONE OTP ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/otp/verify-phone-otp
// Body: { phone, otp }
// Returns success: true if OTP matches and is not expired.
// On success, OTP record is deleted so it can't be reused.
// ─────────────────────────────────────────────────────────────
router.post("/verify-phone-otp", async (req, res) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ success: false, message: "Phone and OTP are required" });
    }

    const record = await Otp.findOne({ mobile: phone, otp });
    if (!record) {
      return res.status(400).json({ success: false, message: "Invalid or expired OTP. Please request a new one." });
    }

    // Delete OTP so it cannot be reused
    await Otp.deleteMany({ mobile: phone });

    return res.status(200).json({
      success: true,
      message: "Phone number verified successfully ✅",
    });
  } catch (error) {
    console.error("VERIFY PHONE OTP ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/otp/send-email-otp
// Body: { email }
// Used for forgot-password flow. Sends OTP via nodemailer (email).
// ─────────────────────────────────────────────────────────────
router.post("/send-email-otp", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    const otp = generateOTP();

    // Store OTP keyed by email (reuse mobile field for simplicity)
    await Otp.deleteMany({ mobile: email });
    await Otp.create({ mobile: email, otp });

    // Send via nodemailer
    const sent = await sendMail({
      to: email,
      subject: "Your LMS OTP Code",
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:auto">
          <h2 style="color:#4f46e5">Your OTP Code</h2>
          <p>Use the code below to verify your identity. It expires in <strong>5 minutes</strong>.</p>
          <div style="font-size:36px;font-weight:bold;letter-spacing:8px;color:#111;margin:20px 0">${otp}</div>
          <p style="color:#888;font-size:12px">If you didn't request this, ignore this email.</p>
        </div>
      `,
    });

    if (!sent) {
      return res.status(500).json({ success: false, message: "Failed to send OTP email. Check server mail config." });
    }

    return res.status(200).json({ success: true, message: "OTP sent to your email" });
  } catch (error) {
    console.error("SEND EMAIL OTP ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/otp/verify-email-otp
// Body: { email, otp }
// ─────────────────────────────────────────────────────────────
router.post("/verify-email-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: "Email and OTP are required" });
    }

    const record = await Otp.findOne({ mobile: email, otp });
    if (!record) {
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    await Otp.deleteMany({ mobile: email });

    return res.status(200).json({ success: true, message: "Email verified successfully ✅" });
  } catch (error) {
    console.error("VERIFY EMAIL OTP ERROR:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

export default router;