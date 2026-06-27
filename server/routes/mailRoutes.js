import express from "express";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const router = express.Router();

router.post("/send-mail", async (req, res) => {
  const { name, email, subject, message } = req.body;

  try {
    // ✅ Create transporter (Gmail) — credentials now read from .env
    // (previously hardcoded here; moved to MAIL_USER / MAIL_PASS)
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS,
      }
    });

    // ✅ Mail options
    const mailOptions = {
      from: email,
      to: process.env.MAIL_USER, // 👉 where you want to receive
      subject: subject || "New Contact Message",
      html: `
        <h3>New Message from Contact Form</h3>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Subject:</strong> ${subject}</p>
        <p><strong>Message:</strong> ${message}</p>
      `
    };

    // ✅ Send mail
    await transporter.sendMail(mailOptions);

    res.json({ message: "Email sent successfully" });

  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error sending email" });
  }
});

export default router;
