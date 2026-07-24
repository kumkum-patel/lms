import JobDrive from "../models/JobDrive.js";
import JobDriveRegistration from "../models/JobDriveRegistration.js";
import { pushPlacementNotification } from "./placementNotificationController.js";
import Student from "../models/Student.js";

// ── GET /api/placement/job-drives ───────────────────────────────
export const getJobDrives = async (req, res) => {
  try {
    const { status, department, search, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (department) filter["eligibility.eligibleDepartments"] = department;
    if (search) filter.companyName = { $regex: search, $options: "i" };

    const skip = (Number(page) - 1) * Number(limit);

    const [drives, total] = await Promise.all([
      JobDrive.find(filter)
        .populate("hiringPartner", "companyName logo")
        .sort({ driveDate: -1 })
        .skip(skip)
        .limit(Number(limit)),
      JobDrive.countDocuments(filter),
    ]);

    res.json({
      success: true,
      count: drives.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      data: drives,
    });
  } catch (err) {
    console.error("GET JOB DRIVES ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching job drives" });
  }
};

// ── GET /api/placement/job-drives/:id ───────────────────────────
export const getJobDriveById = async (req, res) => {
  try {
    const drive = await JobDrive.findById(req.params.id)
      .populate("hiringPartner", "companyName logo")
      .populate("eligibility.eligibleDepartments", "name");
    if (!drive) {
      return res.status(404).json({ success: false, message: "Job drive not found" });
    }
    res.json({ success: true, data: drive });
  } catch (err) {
    console.error("GET JOB DRIVE ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching job drive" });
  }
};

// ── POST /api/placement/job-drives ──────────────────────────────
export const createJobDrive = async (req, res) => {
  try {
    const body = req.body;

    if (!body.companyName || !body.jobRole || !body.driveDate) {
      return res.status(400).json({
        success: false,
        message: "companyName, jobRole and driveDate are required",
      });
    }

    const drive = await JobDrive.create({
      companyName: body.companyName,
      hiringPartner: body.hiringPartner || undefined,
      jobRole: body.jobRole,
      description: body.description,
      eligibility: {
        minCgpa: Number(body.minCgpa) || 0,
        maxBacklogs: Number(body.maxBacklogs) || 0,
        eligibleDepartments: body.eligibleDepartments || [],
        eligibleYears: body.eligibleYears || [],
        notes: body.eligibilityNotes,
      },
      package: { min: Number(body.packageMin) || 0, max: Number(body.packageMax) || 0 },
      driveDate: body.driveDate,
      registrationDeadline: body.registrationDeadline,
      venue: body.venue,
      rounds: body.rounds || [],
      status: body.status || "upcoming",
      createdBy: req.user.id,
    });

    await pushPlacementNotification({
      type: "new_job_drive",
      title: `New job drive: ${drive.companyName}`,
      message: `${drive.companyName} is hiring for ${drive.jobRole}. Registrations are open.`,
      linkTo: `/placement/job-drives/${drive._id}`,
      audience: "all",
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, message: "Job drive created", data: drive });
  } catch (err) {
    console.error("CREATE JOB DRIVE ERROR:", err);
    res.status(500).json({ success: false, message: "Server error creating job drive" });
  }
};

// ── PUT /api/placement/job-drives/:id ───────────────────────────
export const updateJobDrive = async (req, res) => {
  try {
    const drive = await JobDrive.findById(req.params.id);
    if (!drive) {
      return res.status(404).json({ success: false, message: "Job drive not found" });
    }

    const body = req.body;
    const directFields = ["companyName", "hiringPartner", "jobRole", "description", "driveDate", "registrationDeadline", "venue", "status"];
    directFields.forEach((f) => {
      if (body[f] !== undefined) drive[f] = body[f];
    });

    if (body.packageMin !== undefined) drive.package.min = Number(body.packageMin);
    if (body.packageMax !== undefined) drive.package.max = Number(body.packageMax);
    if (body.minCgpa !== undefined) drive.eligibility.minCgpa = Number(body.minCgpa);
    if (body.maxBacklogs !== undefined) drive.eligibility.maxBacklogs = Number(body.maxBacklogs);
    if (body.eligibleDepartments !== undefined) drive.eligibility.eligibleDepartments = body.eligibleDepartments;
    if (body.eligibleYears !== undefined) drive.eligibility.eligibleYears = body.eligibleYears;
    if (body.eligibilityNotes !== undefined) drive.eligibility.notes = body.eligibilityNotes;
    if (body.rounds !== undefined) drive.rounds = body.rounds;

    const previousStatus = drive.status;
    await drive.save();

    if (body.status && body.status !== previousStatus) {
      await pushPlacementNotification({
        type: "drive_status_update",
        title: `${drive.companyName} drive is now ${drive.status}`,
        linkTo: `/placement/job-drives/${drive._id}`,
        audience: "all",
        createdBy: req.user.id,
      });
    }

    res.json({ success: true, message: "Job drive updated", data: drive });
  } catch (err) {
    console.error("UPDATE JOB DRIVE ERROR:", err);
    res.status(500).json({ success: false, message: "Server error updating job drive" });
  }
};

// ── DELETE /api/placement/job-drives/:id ────────────────────────
export const deleteJobDrive = async (req, res) => {
  try {
    const drive = await JobDrive.findById(req.params.id);
    if (!drive) {
      return res.status(404).json({ success: false, message: "Job drive not found" });
    }
    await JobDriveRegistration.deleteMany({ jobDrive: drive._id });
    await drive.deleteOne();
    res.json({ success: true, message: "Job drive and its registrations deleted" });
  } catch (err) {
    console.error("DELETE JOB DRIVE ERROR:", err);
    res.status(500).json({ success: false, message: "Server error deleting job drive" });
  }
};

// ── POST /api/placement/job-drives/:id/register ─────────────────
// Student self-registration ("Register Now" button).
export const registerForJobDrive = async (req, res) => {
  try {
    const drive = await JobDrive.findById(req.params.id);
    if (!drive) {
      return res.status(404).json({ success: false, message: "Job drive not found" });
    }

    if (drive.registrationDeadline && new Date() > new Date(drive.registrationDeadline)) {
      return res.status(400).json({ success: false, message: "Registration deadline has passed" });
    }

    const studentProfile = await Student.findOne({ userId: req.user.id });
    if (!studentProfile) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }

    const existing = await JobDriveRegistration.findOne({ jobDrive: drive._id, student: studentProfile._id });
    if (existing) {
      return res.status(409).json({ success: false, message: "Already registered for this drive" });
    }

    const registration = await JobDriveRegistration.create({
      jobDrive: drive._id,
      student: studentProfile._id,
    });

    res.status(201).json({ success: true, message: "Registered successfully", data: registration });
  } catch (err) {
    console.error("REGISTER JOB DRIVE ERROR:", err);
    res.status(500).json({ success: false, message: "Server error registering for job drive" });
  }
};

// ── GET /api/placement/job-drives/:id/registrations ─────────────
// TPO/admin view of the pipeline for a drive.
export const getDriveRegistrations = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = { jobDrive: req.params.id };
    if (status) filter.status = status;

    const registrations = await JobDriveRegistration.find(filter)
      .populate({
        path: "student",
        populate: { path: "userId", select: "name email" },
      })
      .sort({ registeredAt: -1 });

    res.json({ success: true, count: registrations.length, data: registrations });
  } catch (err) {
    console.error("GET DRIVE REGISTRATIONS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching registrations" });
  }
};

// ── GET /api/placement/job-drives/:id/summary ───────────────────
// Counts for the TPO dashboard: registered, eligible, selected, rejected, offers.
export const getDriveSummary = async (req, res) => {
  try {
    const jobDriveId = req.params.id;
    const [registered, eligible, selected, rejected, offersReleased, presentCount] = await Promise.all([
      JobDriveRegistration.countDocuments({ jobDrive: jobDriveId }),
      JobDriveRegistration.countDocuments({ jobDrive: jobDriveId, isEligible: true }),
      JobDriveRegistration.countDocuments({ jobDrive: jobDriveId, status: "selected" }),
      JobDriveRegistration.countDocuments({ jobDrive: jobDriveId, status: "rejected" }),
      JobDriveRegistration.countDocuments({ jobDrive: jobDriveId, offerReleased: true }),
      JobDriveRegistration.countDocuments({ jobDrive: jobDriveId, attendance: "present" }),
    ]);

    res.json({
      success: true,
      data: { registered, eligible, selected, rejected, offersReleased, present: presentCount },
    });
  } catch (err) {
    console.error("GET DRIVE SUMMARY ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching drive summary" });
  }
};

// ── PATCH /api/placement/job-drives/registrations/:regId ────────
// TPO updates a single student's pipeline status/attendance/offer.
export const updateRegistrationStatus = async (req, res) => {
  try {
    const registration = await JobDriveRegistration.findById(req.params.regId);
    if (!registration) {
      return res.status(404).json({ success: false, message: "Registration not found" });
    }

    const { status, attendance, offerReleased, isEligible, remarks } = req.body;
    if (status !== undefined) registration.status = status;
    if (attendance !== undefined) registration.attendance = attendance;
    if (offerReleased !== undefined) registration.offerReleased = offerReleased === "true" || offerReleased === true;
    if (isEligible !== undefined) registration.isEligible = isEligible === "true" || isEligible === true;
    if (remarks !== undefined) registration.remarks = remarks;

    await registration.save();
    res.json({ success: true, message: "Registration updated", data: registration });
  } catch (err) {
    console.error("UPDATE REGISTRATION ERROR:", err);
    res.status(500).json({ success: false, message: "Server error updating registration" });
  }
};

// ── GET /api/placement/job-drives/my-registrations ──────────────
// Student's own registered drives.
export const getMyRegistrations = async (req, res) => {
  try {
    const studentProfile = await Student.findOne({ userId: req.user.id });
    if (!studentProfile) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }

    const registrations = await JobDriveRegistration.find({ student: studentProfile._id })
      .populate("jobDrive")
      .sort({ registeredAt: -1 });

    res.json({ success: true, count: registrations.length, data: registrations });
  } catch (err) {
    console.error("GET MY REGISTRATIONS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching your registrations" });
  }
};
