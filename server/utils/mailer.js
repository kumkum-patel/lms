import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

// ─────────────────────────────────────────────────────────────
// Shared transporter — reads credentials from environment vars.
// Required in .env:
//   MAIL_USER=your_email@gmail.com
//   MAIL_PASS=your_gmail_app_password
// ─────────────────────────────────────────────────────────────
let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  if (!process.env.MAIL_USER || !process.env.MAIL_PASS) {
    console.warn(
      "⚠️  MAIL_USER / MAIL_PASS not set in .env — emails will not be sent."
    );
  }

  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS,
    },
  });

  return transporter;
};

// ─────────────────────────────────────────────────────────────
// sendMail({ to, subject, html })
// Returns true/false instead of throwing, so callers (e.g. enquiry
// submission) don't fail the whole request just because mail failed.
// ─────────────────────────────────────────────────────────────
export const sendMail = async ({ to, subject, html, attachments }) => {
  try {
    if (!process.env.MAIL_USER || !process.env.MAIL_PASS) return false;

    await getTransporter().sendMail({
      from: `"ATSS College Admissions" <${process.env.MAIL_USER}>`,
      to,
      subject,
      html,
      ...(attachments ? { attachments } : {}),
    });

    return true;
  } catch (err) {
    console.error("MAIL ERROR:", err.message);
    return false;
  }
};

// ─────────────────────────────────────────────────────────────
// Email templates used by the admission module
// ─────────────────────────────────────────────────────────────
export const enquiryConfirmationEmail = ({ studentName, enquiryId, courseInterested }) => ({
  subject: `Enquiry Received — ${enquiryId}`,
  html: `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: auto;">
      <h2 style="color:#3b82f6;">Thank you for your enquiry, ${studentName}!</h2>
      <p>We've received your admission enquiry for <strong>${courseInterested}</strong>.</p>
      <p>Your enquiry reference number is:</p>
      <p style="font-size:20px; font-weight:bold; background:#eef2ff; padding:10px 16px; border-radius:8px; display:inline-block;">
        ${enquiryId}
      </p>
      <p>Our admissions team will reach out to you shortly. Please keep this reference number for any follow-up.</p>
      <p style="color:#6b7280; font-size:13px; margin-top:30px;">— ATSS College Admissions Team</p>
    </div>
  `,
});

export const admissionApprovalEmail = ({ studentName, admissionLink }) => ({
  subject: "You're Approved — Complete Your Admission Form",
  html: `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: auto;">
      <h2 style="color:#16a34a;">Congratulations, ${studentName}!</h2>
      <p>Your enquiry has been approved. Please complete your admission form using the secure link below:</p>
      <p>
        <a href="${admissionLink}" style="background:#3b82f6; color:white; padding:12px 20px; border-radius:8px; text-decoration:none; display:inline-block;">
          Complete Admission Form
        </a>
      </p>
      <p style="color:#6b7280; font-size:13px;">This link is unique to you — please do not share it.</p>
    </div>
  `,
});

export const enquiryRejectionEmail = ({ studentName, reason }) => ({
  subject: "Update on Your Admission Enquiry",
  html: `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: auto;">
      <h2>Dear ${studentName},</h2>
      <p>Thank you for your interest in our institution. After review, we're unable to proceed with your enquiry at this time.</p>
      ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ""}
      <p>We encourage you to reach out to our admissions office if you have any questions.</p>
      <p style="color:#6b7280; font-size:13px; margin-top:30px;">— ATSS College Admissions Team</p>
    </div>
  `,
});

export const correctionRequiredEmail = ({ studentName, notes, admissionLink }) => ({
  subject: "Action Needed — Correction Required on Your Admission Form",
  html: `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: auto;">
      <h2 style="color:#d97706;">Hi ${studentName},</h2>
      <p>Our admissions team reviewed your submitted form and found a few things that need correction before we can proceed:</p>
      <p style="background:#fef3c7; padding:14px 18px; border-radius:8px;">${notes || "Please review your submitted details and documents."}</p>
      ${admissionLink
      ? `<p><a href="${admissionLink}" style="background:#3b82f6; color:white; padding:12px 20px; border-radius:8px; text-decoration:none; display:inline-block;">Update Your Form</a></p>`
      : ""
    }
      <p style="color:#6b7280; font-size:13px; margin-top:30px;">— ATSS College Admissions Team</p>
    </div>
  `,
});

export const admissionConfirmedEmail = ({ studentName }) => ({
  subject: "Your Admission is Confirmed!",
  html: `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: auto;">
      <h2 style="color:#16a34a;">Congratulations, ${studentName}!</h2>
      <p>Your documents have been verified and your admission is now <strong>confirmed</strong>.</p>
      <p>Your student login credentials will be sent to you shortly in a separate email.</p>
      <p style="color:#6b7280; font-size:13px; margin-top:30px;">— ATSS College Admissions Team</p>
    </div>
  `,
});

export const studentCredentialsEmail = ({ studentName, studentId, loginEmail, tempPassword, loginUrl }) => ({
  subject: "Your LMS Login Credentials",
  html: `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: auto;">
      <h2 style="color:#3b82f6;">Welcome, ${studentName}!</h2>
      <p>Your student account has been created. Here are your login details:</p>
      <table style="width:100%; margin:16px 0; border-collapse:collapse;">
        <tr>
          <td style="padding:8px 0; color:#6b7280;">Student ID</td>
          <td style="padding:8px 0; font-weight:bold;">${studentId}</td>
        </tr>
        <tr>
          <td style="padding:8px 0; color:#6b7280;">Login Email</td>
          <td style="padding:8px 0; font-weight:bold;">${loginEmail}</td>
        </tr>
        <tr>
          <td style="padding:8px 0; color:#6b7280;">Temporary Password</td>
          <td style="padding:8px 0; font-weight:bold; background:#eef2ff; border-radius:6px;">${tempPassword}</td>
        </tr>
      </table>
      <p>
        <a href="${loginUrl}" style="background:#3b82f6; color:white; padding:12px 20px; border-radius:8px; text-decoration:none; display:inline-block;">
          Log In to LMS
        </a>
      </p>
      <p style="color:#6b7280; font-size:13px;">For your security, please log in and change your password as soon as possible. Do not share these credentials with anyone.</p>
      <p style="color:#6b7280; font-size:13px; margin-top:20px;">— ATSS College Admissions Team</p>
    </div>
  `,
});

export const parentCredentialsEmail = ({ parentName, studentName, loginEmail, tempPassword, loginUrl }) => ({
  subject: `Parent Portal Access — ${studentName}'s Account`,
  html: `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: auto;">
      <h2 style="color:#3b82f6;">Welcome, ${parentName}!</h2>
      <p>A Parent Portal account has been created for you to follow <strong>${studentName}</strong>'s academic progress — attendance, exam results, report cards, and teacher communications.</p>
      <table style="width:100%; margin:16px 0; border-collapse:collapse;">
        <tr>
          <td style="padding:8px 0; color:#6b7280;">Login Email</td>
          <td style="padding:8px 0; font-weight:bold;">${loginEmail}</td>
        </tr>
        <tr>
          <td style="padding:8px 0; color:#6b7280;">Temporary Password</td>
          <td style="padding:8px 0; font-weight:bold; background:#eef2ff; border-radius:6px;">${tempPassword}</td>
        </tr>
      </table>
      <p>
        <a href="${loginUrl}" style="background:#3b82f6; color:white; padding:12px 20px; border-radius:8px; text-decoration:none; display:inline-block;">
          Log In to Parent Portal
        </a>
      </p>
      <p style="color:#6b7280; font-size:13px;">For your security, please log in and change your password as soon as possible. Do not share these credentials with anyone.</p>
      <p style="color:#6b7280; font-size:13px; margin-top:20px;">— ATSS College Admissions Team</p>
    </div>
  `,
});

export const reportCardEmail = ({ studentName, overallPercentage }) => ({
  subject: "Semester Report Card",
  html: `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: auto;">
      <h2 style="color:#3b82f6;">Hi ${studentName},</h2>
      <p>This semester's report card is attached as a PDF.</p>
      ${overallPercentage !== undefined
      ? `<p>Overall Percentage: <strong>${overallPercentage}%</strong></p>`
      : ""
    }
      <p style="color:#6b7280; font-size:13px;">If you have any questions about your results, please reach out to your class teacher.</p>
      <p style="color:#6b7280; font-size:13px; margin-top:20px;">— ATSS College Admissions Team</p>
    </div>
  `,
});

export const ptmInvitationEmail = ({ parentName, studentName, title, agenda, meetingDate, meetingTime, location, teacherName, teacherContact, teacherEmail }) => ({
  subject: `${title} — ${studentName}`,
  html: `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: auto;">
      <h2 style="color:#3b82f6;">Dear ${parentName || "Parent/Guardian"},</h2>
      <p>You are invited to a Parent-Teacher Meeting regarding <strong>${studentName}</strong>.</p>
      <table style="width:100%; margin:16px 0; border-collapse:collapse;">
        <tr><td style="padding:6px 0; color:#6b7280; width:120px;">Date</td><td style="padding:6px 0; font-weight:bold;">${meetingDate}</td></tr>
        <tr><td style="padding:6px 0; color:#6b7280;">Time</td><td style="padding:6px 0; font-weight:bold;">${meetingTime}</td></tr>
        <tr><td style="padding:6px 0; color:#6b7280;">Location</td><td style="padding:6px 0; font-weight:bold;">${location}</td></tr>
      </table>
      <p style="background:#eef2ff; padding:14px 18px; border-radius:8px;"><strong>Agenda:</strong> ${agenda}</p>
      <p style="color:#6b7280; font-size:13px; margin-top:16px;">
        Class Teacher: ${teacherName || "-"}${teacherContact ? ` · ${teacherContact}` : ""}${teacherEmail ? ` · ${teacherEmail}` : ""}
      </p>
      <p style="color:#6b7280; font-size:13px; margin-top:20px;">— ATSS College Admissions Team</p>
    </div>
  `,
});

export const attendanceShortageEmail = ({ parentName, studentName, subject, attendancePercentage }) => ({
  subject: `Attendance Alert — ${studentName}`,
  html: `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: auto;">
      <h2 style="color:#d97706;">Dear ${parentName || "Parent/Guardian"},</h2>
      <p>This is to inform you that <strong>${studentName}</strong>'s attendance ${subject ? `in <strong>${subject}</strong>` : "overall"} has fallen below the required threshold.</p>
      <p style="background:#fef3c7; padding:14px 18px; border-radius:8px; font-weight:bold;">
        Current Attendance: ${attendancePercentage}%
      </p>
      <p>Please ensure regular attendance going forward. Contact the class teacher if you have any concerns.</p>
      <p style="color:#6b7280; font-size:13px; margin-top:20px;">— ATSS College Admissions Team</p>
    </div>
  `,
});

export const academicWarningEmail = ({ parentName, studentName, message }) => ({
  subject: `Academic Performance Notice — ${studentName}`,
  html: `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: auto;">
      <h2 style="color:#dc2626;">Dear ${parentName || "Parent/Guardian"},</h2>
      <p>This is a notice regarding <strong>${studentName}</strong>'s recent academic performance.</p>
      <p style="background:#fee2e2; padding:14px 18px; border-radius:8px;">${message}</p>
      <p>Please reach out to the class teacher to discuss next steps.</p>
      <p style="color:#6b7280; font-size:13px; margin-top:20px;">— ATSS College Admissions Team</p>
    </div>
  `,
});

export const reservationAvailableEmail = ({ userName, bookTitle }) => ({
  subject: `Good news — "${bookTitle}" is now available`,
  html: `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: auto;">
      <h2 style="color:#059669;">Hi ${userName || "there"},</h2>
      <p>The book you reserved is now available at the library:</p>
      <p style="background:#d1fae5; padding:14px 18px; border-radius:8px; font-weight:bold;">
        ${bookTitle}
      </p>
      <p>Copies are limited and available on a first-come, first-served basis — visit the library soon to collect it.</p>
      <p style="color:#6b7280; font-size:13px; margin-top:20px;">— ATSS College Library</p>
    </div>
  `,
});

export const resultDeclarationEmail = ({ parentName, studentName, examType, overallPercentage }) => ({
  subject: `Result Declared — ${studentName}`,
  html: `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: auto;">
      <h2 style="color:#16a34a;">Dear ${parentName || "Parent/Guardian"},</h2>
      <p>Results for <strong>${studentName}</strong>${examType ? ` (${examType})` : ""} have been declared.</p>
      ${overallPercentage !== undefined ? `<p>Overall Percentage: <strong>${overallPercentage}%</strong></p>` : ""}
      <p>Log in to the Parent Portal to view detailed marks and the report card.</p>
      <p style="color:#6b7280; font-size:13px; margin-top:20px;">— ATSS College Admissions Team</p>
    </div>
  `,
});
