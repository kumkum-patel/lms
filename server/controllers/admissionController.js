import Enquiry from "../models/Enquiry.js";
import {
  sendMail,
  admissionApprovalEmail,
  enquiryRejectionEmail,
} from "../utils/mailer.js";
import {
  generateAdmissionToken,
  getAdmissionTokenExpiry,
} from "../utils/tokenUtils.js";

const VALID_COMM_MODES = ["EMAIL", "WHATSAPP", "CALL", "NOTE"];

// ─────────────────────────────────────────────────────────────
// PHASE 4 — COMMUNICATION HISTORY
// ─────────────────────────────────────────────────────────────

// POST /api/enquiries/:id/communications
// Body: { mode, message }
// Logs a communication entry against an enquiry. Used by:
//   - "Send Email" composer (after a successful send)
//   - "Open WhatsApp Chat" button (logged client-side on click)
//   - "Call" button (logged client-side on click)
//   - Manual notes added by the officer
export const logCommunication = async (req, res) => {
  try {
    const { mode, message } = req.body;

    if (!mode || !VALID_COMM_MODES.includes(mode)) {
      return res.status(400).json({ success: false, message: "Invalid communication mode" });
    }

    const enquiry = await Enquiry.findById(req.params.id);
    if (!enquiry) {
      return res.status(404).json({ success: false, message: "Enquiry not found" });
    }

    enquiry.communications.push({
      mode,
      message: message?.trim() || "",
      officerName: req.user?.name || "Admission Officer",
      officerId: req.user?.id,
    });

    // Logging a contact attempt is also a natural moment to move
    // a brand-new enquiry forward, unless it's already further along.
    if (enquiry.status === "NEW") {
      enquiry.status = "CONTACTED";
    }

    await enquiry.save();

    return res.json({
      success: true,
      message: "Communication logged",
      enquiry,
    });
  } catch (err) {
    console.error("LOG COMMUNICATION ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// GET /api/enquiries/:id/communications
// Convenience endpoint — communications are also included on the
// full enquiry object, but this is handy for a focused history view.
export const getCommunications = async (req, res) => {
  try {
    const enquiry = await Enquiry.findById(req.params.id).select("communications enquiryId studentName");
    if (!enquiry) {
      return res.status(404).json({ success: false, message: "Enquiry not found" });
    }
    return res.json({
      success: true,
      enquiryId: enquiry.enquiryId,
      studentName: enquiry.studentName,
      communications: enquiry.communications.sort((a, b) => b.createdAt - a.createdAt),
    });
  } catch (err) {
    console.error("GET COMMUNICATIONS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/enquiries/activity-log   (Phase 12 — audit trail)
// Flattens every communication entry across every enquiry into one
// consolidated, paginated, most-recent-first feed — a global view
// of "everything that happened" instead of digging into individual
// enquiries one at a time.
// Query params: page, limit
// ─────────────────────────────────────────────────────────────
export const getActivityLog = async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);

    // $unwind turns each enquiry's communications array into separate
    // documents we can sort/paginate globally across all enquiries.
    const pipeline = [
      { $unwind: "$communications" },
      {
        $project: {
          enquiryId: 1,
          studentName: 1,
          mode: "$communications.mode",
          message: "$communications.message",
          officerName: "$communications.officerName",
          createdAt: "$communications.createdAt",
        },
      },
      { $sort: { createdAt: -1 } },
      { $skip: (pageNum - 1) * limitNum },
      { $limit: limitNum },
    ];

    const [activity, totalResult] = await Promise.all([
      Enquiry.aggregate(pipeline),
      Enquiry.aggregate([
        { $unwind: "$communications" },
        { $count: "total" },
      ]),
    ]);

    const total = totalResult[0]?.total || 0;

    return res.json({
      success: true,
      activity,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    console.error("GET ACTIVITY LOG ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// POST /api/email/send
// Body: { enquiryId, type: "counselling" | "invitation" | "rejection", subject, message }
// Generic "send an email + log it" endpoint used by the Send Email composer.
// (Approve/Reject below send their own dedicated templates and log automatically;
// this endpoint is for free-form counselling emails or ad-hoc messages.)
export const sendEnquiryEmail = async (req, res) => {
  try {
    const { enquiryId, subject, message } = req.body;

    if (!enquiryId || !subject?.trim() || !message?.trim()) {
      return res.status(400).json({ success: false, message: "enquiryId, subject, and message are required" });
    }

    const enquiry = await Enquiry.findById(enquiryId);
    if (!enquiry) {
      return res.status(404).json({ success: false, message: "Enquiry not found" });
    }

    const html = `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: auto;">
        <p>${message.replace(/\n/g, "<br/>")}</p>
        <p style="color:#6b7280; font-size:13px; margin-top:30px;">— ATSS College Admissions Team</p>
      </div>
    `;

    const sent = await sendMail({ to: enquiry.email, subject, html });

    if (!sent) {
      return res.status(502).json({ success: false, message: "Failed to send email — check mail server configuration" });
    }

    enquiry.communications.push({
      mode: "EMAIL",
      message: `${subject} — ${message}`.slice(0, 500),
      officerName: req.user?.name || "Admission Officer",
      officerId: req.user?.id,
    });
    if (enquiry.status === "NEW") enquiry.status = "CONTACTED";
    await enquiry.save();

    return res.json({ success: true, message: "Email sent and logged", enquiry });
  } catch (err) {
    console.error("SEND ENQUIRY EMAIL ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// PHASE 5 — ADMISSION APPROVAL FLOW
// ─────────────────────────────────────────────────────────────

// POST /api/admission/approve/:id
// Generates a secure admission token + link, emails it to the student,
// and moves the enquiry to APPROVED. Until this happens, the student
// has no way to reach the (Phase 6) admission form.
export const approveEnquiry = async (req, res) => {
  try {
    const enquiry = await Enquiry.findById(req.params.id);
    if (!enquiry) {
      return res.status(404).json({ success: false, message: "Enquiry not found" });
    }

    if (enquiry.status === "ADMISSION_COMPLETED") {
      return res.status(400).json({ success: false, message: "This student has already completed admission" });
    }

    // ── Generate secure token + expiry ───────────────────────
    const token = generateAdmissionToken();
    enquiry.admissionToken = token;
    enquiry.admissionTokenExpires = getAdmissionTokenExpiry();
    enquiry.status = "APPROVED";
    enquiry.assignedOfficer = req.user?.id;

    const admissionLink = `${process.env.CLIENT_URL || "http://localhost:5173"}/admission-form/${token}`;

    // ── Send approval email (best-effort) ────────────────────
    const { subject, html } = admissionApprovalEmail({
      studentName: enquiry.studentName,
      admissionLink,
    });
    const emailSent = await sendMail({ to: enquiry.email, subject, html });

    // ── Log communication ─────────────────────────────────────
    enquiry.communications.push({
      mode: "EMAIL",
      message: `Enquiry approved. Admission link sent (${emailSent ? "delivered" : "delivery failed"}).`,
      officerName: req.user?.name || "Admission Officer",
      officerId: req.user?.id,
    });

    await enquiry.save();

    return res.json({
      success: true,
      message: emailSent
        ? "Enquiry approved and admission link emailed to student"
        : "Enquiry approved, but the email could not be sent — share the link manually",
      admissionLink,
      enquiry,
    });
  } catch (err) {
    console.error("APPROVE ENQUIRY ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// POST /api/admission/reject/:id
// Body: { reason? }
export const rejectEnquiry = async (req, res) => {
  try {
    const { reason } = req.body;

    const enquiry = await Enquiry.findById(req.params.id);
    if (!enquiry) {
      return res.status(404).json({ success: false, message: "Enquiry not found" });
    }

    enquiry.status = "REJECTED";
    enquiry.rejectionReason = reason?.trim() || "";
    enquiry.assignedOfficer = req.user?.id;
    // Clear any previously issued admission token, just in case
    enquiry.admissionToken = undefined;
    enquiry.admissionTokenExpires = undefined;

    const { subject, html } = enquiryRejectionEmail({
      studentName: enquiry.studentName,
      reason: enquiry.rejectionReason,
    });
    const emailSent = await sendMail({ to: enquiry.email, subject, html });

    enquiry.communications.push({
      mode: "EMAIL",
      message: `Enquiry rejected.${reason ? ` Reason: ${reason}` : ""} (${emailSent ? "email delivered" : "email delivery failed"})`,
      officerName: req.user?.name || "Admission Officer",
      officerId: req.user?.id,
    });

    await enquiry.save();

    return res.json({
      success: true,
      message: "Enquiry rejected",
      enquiry,
    });
  } catch (err) {
    console.error("REJECT ENQUIRY ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// GET /api/admission/verify-token/:token   (PUBLIC)
// Used by the future admission form (Phase 6) to confirm a link is
// valid before letting the student fill out the form.
export const verifyAdmissionToken = async (req, res) => {
  try {
    const { token } = req.params;

    const enquiry = await Enquiry.findOne({ admissionToken: token }).select(
      "+admissionToken studentName email courseInterested status admissionTokenExpires"
    );

    if (!enquiry) {
      return res.status(404).json({ success: false, message: "Invalid or unknown admission link" });
    }

    if (enquiry.status !== "APPROVED") {
      return res.status(400).json({ success: false, message: "This admission link is no longer active" });
    }

    if (enquiry.admissionTokenExpires && enquiry.admissionTokenExpires < new Date()) {
      return res.status(410).json({ success: false, message: "This admission link has expired" });
    }

    return res.json({
      success: true,
      enquiry: {
        studentName: enquiry.studentName,
        email: enquiry.email,
        courseInterested: enquiry.courseInterested,
      },
    });
  } catch (err) {
    console.error("VERIFY ADMISSION TOKEN ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};
