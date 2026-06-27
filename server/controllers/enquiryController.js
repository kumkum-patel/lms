import Enquiry from "../models/Enquiry.js";
import { sendMail, enquiryConfirmationEmail } from "../utils/mailer.js";

// ─────────────────────────────────────────────────────────────
// VALID STATUS TRANSITIONS (simple allow-list, avoids skipping
// stages by mistake — e.g. NEW straight to ADMISSION_COMPLETED)
// ─────────────────────────────────────────────────────────────
const VALID_STATUSES = [
  "NEW",
  "CONTACTED",
  "FOLLOW_UP",
  "APPROVED",
  "REJECTED",
  "ADMISSION_COMPLETED",
];

// ─────────────────────────────────────────────────────────────
// POST /api/enquiries   (PUBLIC — landing page "Enroll Now" form)
// ─────────────────────────────────────────────────────────────
export const createEnquiry = async (req, res) => {
  try {
    const {
      studentName,
      mobile,
      whatsapp,
      email,
      address,
      previousQualification,
      percentage,
      courseInterested,
      parentName,
      parentContact,
      remarks,
    } = req.body;

    // ── Server-side validation ───────────────────────────────
    const errors = [];
    if (!studentName?.trim()) errors.push("Student name is required");
    if (!mobile?.trim()) errors.push("Mobile number is required");
    else if (!/^[0-9]{10}$/.test(mobile)) errors.push("Mobile number must be 10 digits");
    if (!email?.trim()) errors.push("Email is required");
    else if (!/^\S+@\S+\.\S+$/.test(email)) errors.push("Enter a valid email address");
    if (!previousQualification?.trim()) errors.push("Previous qualification is required");
    if (!courseInterested?.trim()) errors.push("Course interested in is required");
    if (whatsapp && !/^[0-9]{10}$/.test(whatsapp)) errors.push("WhatsApp number must be 10 digits");
    if (parentContact && !/^[0-9]{10}$/.test(parentContact)) errors.push("Parent contact number must be 10 digits");
    if (percentage !== undefined && percentage !== "" && (percentage < 0 || percentage > 100)) {
      errors.push("Percentage/CGPA must be between 0 and 100");
    }

    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: errors[0], errors });
    }

    const enquiry = await Enquiry.create({
      studentName: studentName.trim(),
      mobile: mobile.trim(),
      whatsapp: whatsapp?.trim(),
      email: email.trim().toLowerCase(),
      address: address?.trim(),
      previousQualification: previousQualification.trim(),
      percentage: percentage === "" ? undefined : percentage,
      courseInterested: courseInterested.trim(),
      parentName: parentName?.trim(),
      parentContact: parentContact?.trim(),
      remarks: remarks?.trim(),
    });

    // Best-effort confirmation email — failure shouldn't block submission
    const { subject, html } = enquiryConfirmationEmail({
      studentName: enquiry.studentName,
      enquiryId: enquiry.enquiryId,
      courseInterested: enquiry.courseInterested,
    });
    sendMail({ to: enquiry.email, subject, html });

    return res.status(201).json({
      success: true,
      message: "Enquiry submitted successfully",
      enquiryId: enquiry.enquiryId,
      enquiry,
    });
  } catch (err) {
    console.error("CREATE ENQUIRY ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/enquiries   (ADMISSION_OFFICER / ADMIN)
// Supports: search, status filter, course filter, pagination
// Query params: search, status, course, page, limit
// ─────────────────────────────────────────────────────────────
export const getEnquiries = async (req, res) => {
  try {
    const { search, status, course, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status && VALID_STATUSES.includes(status)) filter.status = status;
    if (course) filter.courseInterested = course;

    if (search?.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [
        { studentName: regex },
        { email: regex },
        { mobile: regex },
        { enquiryId: regex },
      ];
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);

    const [enquiries, total] = await Promise.all([
      Enquiry.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Enquiry.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      enquiries,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    console.error("GET ENQUIRIES ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/enquiries/stats   (dashboard statistics cards)
// NOTE: registered BEFORE /:id in routes to avoid being shadowed
// ─────────────────────────────────────────────────────────────
export const getEnquiryStats = async (req, res) => {
  try {
    const counts = await Enquiry.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    const statusMap = counts.reduce((acc, c) => {
      acc[c._id] = c.count;
      return acc;
    }, {});

    const total = await Enquiry.countDocuments();

    return res.json({
      success: true,
      stats: {
        total,
        new: statusMap.NEW || 0,
        contacted: statusMap.CONTACTED || 0,
        followUp: statusMap.FOLLOW_UP || 0,
        approved: statusMap.APPROVED || 0,
        rejected: statusMap.REJECTED || 0,
        admissionCompleted: statusMap.ADMISSION_COMPLETED || 0,
      },
    });
  } catch (err) {
    console.error("GET ENQUIRY STATS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/enquiries/analytics   (Phase 12 — conversion analytics)
// Returns the funnel (NEW → CONTACTED → APPROVED → ADMISSION_COMPLETED)
// plus a conversion rate, and a 30-day trend of daily enquiry counts
// for a simple line chart.
// ─────────────────────────────────────────────────────────────
export const getAdmissionAnalytics = async (req, res) => {
  try {
    const counts = await Enquiry.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);
    const statusMap = counts.reduce((acc, c) => {
      acc[c._id] = c.count;
      return acc;
    }, {});

    const total = await Enquiry.countDocuments();
    const completed = statusMap.ADMISSION_COMPLETED || 0;
    const conversionRate = total > 0 ? Number(((completed / total) * 100).toFixed(1)) : 0;

    // ── Funnel stages, in order ────────────────────────────────
    const funnel = [
      { stage: "Enquiries", count: total },
      { stage: "Contacted", count: (statusMap.CONTACTED || 0) + (statusMap.FOLLOW_UP || 0) + (statusMap.APPROVED || 0) + (statusMap.REJECTED || 0) + completed },
      { stage: "Approved", count: (statusMap.APPROVED || 0) + completed },
      { stage: "Admission Completed", count: completed },
    ];

    // ── Last 30 days daily enquiry volume ──────────────────────
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const dailyTrend = await Enquiry.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return res.json({
      success: true,
      analytics: {
        total,
        completed,
        conversionRate,
        funnel,
        dailyTrend: dailyTrend.map((d) => ({ date: d._id, count: d.count })),
      },
    });
  } catch (err) {
    console.error("GET ADMISSION ANALYTICS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/enquiries/stale   (Phase 12 — follow-up reminders)
// Returns enquiries stuck in NEW/CONTACTED/FOLLOW_UP for longer than
// `days` (default 3) without any communication logged recently —
// these are the ones an officer is most likely forgetting about.
// Query params: days (default 3)
// ─────────────────────────────────────────────────────────────
export const getStaleEnquiries = async (req, res) => {
  try {
    const days = Math.max(parseInt(req.query.days, 10) || 3, 1);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);

    const stale = await Enquiry.find({
      status: { $in: ["NEW", "CONTACTED", "FOLLOW_UP"] },
      updatedAt: { $lte: cutoff },
    })
      .sort({ updatedAt: 1 }) // most overdue first
      .limit(100);

    return res.json({
      success: true,
      days,
      count: stale.length,
      enquiries: stale,
    });
  } catch (err) {
    console.error("GET STALE ENQUIRIES ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/enquiries/:id   (ADMISSION_OFFICER / ADMIN)
// ─────────────────────────────────────────────────────────────
export const getEnquiryById = async (req, res) => {
  try {
    const enquiry = await Enquiry.findById(req.params.id);
    if (!enquiry) {
      return res.status(404).json({ success: false, message: "Enquiry not found" });
    }
    return res.json({ success: true, enquiry });
  } catch (err) {
    console.error("GET ENQUIRY ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/enquiries/:id   (ADMISSION_OFFICER / ADMIN)
// General edit — fields + optional status change
// ─────────────────────────────────────────────────────────────
export const updateEnquiry = async (req, res) => {
  try {
    const { status, ...rest } = req.body;

    if (status && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status value" });
    }

    const update = { ...rest };
    if (status) update.status = status;

    const enquiry = await Enquiry.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });

    if (!enquiry) {
      return res.status(404).json({ success: false, message: "Enquiry not found" });
    }

    return res.json({ success: true, message: "Enquiry updated", enquiry });
  } catch (err) {
    console.error("UPDATE ENQUIRY ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// PATCH /api/enquiries/:id/status   (ADMISSION_OFFICER / ADMIN)
// Dedicated status-only update (used by "Mark Contacted" etc.)
// Body: { status }
// ─────────────────────────────────────────────────────────────
export const updateEnquiryStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status value" });
    }

    const enquiry = await Enquiry.findByIdAndUpdate(
      req.params.id,
      { status, assignedOfficer: req.user?.id },
      { new: true }
    );

    if (!enquiry) {
      return res.status(404).json({ success: false, message: "Enquiry not found" });
    }

    return res.json({ success: true, message: `Status updated to ${status}`, enquiry });
  } catch (err) {
    console.error("UPDATE ENQUIRY STATUS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// ─────────────────────────────────────────────────────────────
// DELETE /api/enquiries/:id   (ADMISSION_OFFICER / ADMIN)
// ─────────────────────────────────────────────────────────────
export const deleteEnquiry = async (req, res) => {
  try {
    const enquiry = await Enquiry.findByIdAndDelete(req.params.id);
    if (!enquiry) {
      return res.status(404).json({ success: false, message: "Enquiry not found" });
    }
    return res.json({ success: true, message: "Enquiry deleted" });
  } catch (err) {
    console.error("DELETE ENQUIRY ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};
