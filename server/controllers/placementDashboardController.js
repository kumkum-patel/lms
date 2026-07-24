import HiringPartner from "../models/HiringPartner.js";
import PlacedStudent from "../models/PlacedStudent.js";
import JobDrive from "../models/JobDrive.js";
import JobDriveRegistration from "../models/JobDriveRegistration.js";
import PlacementNotification from "../models/PlacementNotification.js";

// ── GET /api/placement/dashboard/summary ────────────────────────
// Powers the dashboard cards. Charts (growth/statistics/department-wise
// etc.) land in Phase 2 once PlacementStatistics/PlacementGrowth exist.
export const getDashboardSummary = async (req, res) => {
  try {
    const now = new Date();

    const [
      totalCompanies,
      totalJobDrives,
      studentsRegistered,
      placedAgg,
      upcomingDrives,
      recentPlacements,
      recentNotifications,
    ] = await Promise.all([
      HiringPartner.countDocuments({}),
      JobDrive.countDocuments({}),
      JobDriveRegistration.countDocuments({}),
      PlacedStudent.aggregate([
        {
          $group: {
            _id: null,
            totalPlaced: { $sum: 1 },
            highestPackage: { $max: "$package" },
            averagePackage: { $avg: "$package" },
          },
        },
      ]),
      JobDrive.countDocuments({ driveDate: { $gte: now }, status: { $in: ["upcoming", "ongoing"] } }),
      PlacedStudent.find({}).sort({ placementDate: -1 }).limit(5).select("studentName companyPlaced package placementDate photo"),
      PlacementNotification.find({}).sort({ createdAt: -1 }).limit(10),
    ]);

    const placedStats = placedAgg[0] || { totalPlaced: 0, highestPackage: 0, averagePackage: 0 };

    res.json({
      success: true,
      data: {
        totalCompanies,
        totalJobDrives,
        studentsRegistered,
        studentsPlaced: placedStats.totalPlaced,
        highestPackage: placedStats.highestPackage || 0,
        averagePackage: Math.round((placedStats.averagePackage || 0) * 100) / 100,
        upcomingDrives,
        recentPlacements,
        recentNotifications,
      },
    });
  } catch (err) {
    console.error("GET DASHBOARD SUMMARY ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching dashboard summary" });
  }
};

// ── GET /api/placement/dashboard/department-wise ────────────────
export const getDepartmentWisePlacements = async (req, res) => {
  try {
    const data = await PlacedStudent.aggregate([
      { $group: { _id: "$department", count: { $sum: 1 }, avgPackage: { $avg: "$package" } } },
      {
        $lookup: {
          from: "departments",
          localField: "_id",
          foreignField: "_id",
          as: "departmentInfo",
        },
      },
      {
        $project: {
          department: { $ifNull: [{ $arrayElemAt: ["$departmentInfo.name", 0] }, "Unassigned"] },
          count: 1,
          avgPackage: { $round: ["$avgPackage", 2] },
        },
      },
    ]);

    res.json({ success: true, data });
  } catch (err) {
    console.error("GET DEPARTMENT-WISE PLACEMENTS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching department-wise placements" });
  }
};

// ── GET /api/placement/dashboard/company-wise ───────────────────
export const getCompanyWisePlacements = async (req, res) => {
  try {
    const data = await PlacedStudent.aggregate([
      { $group: { _id: "$companyPlaced", count: { $sum: 1 }, avgPackage: { $avg: "$package" } } },
      { $sort: { count: -1 } },
      { $limit: 15 },
      { $project: { company: "$_id", count: 1, avgPackage: { $round: ["$avgPackage", 2] }, _id: 0 } },
    ]);

    res.json({ success: true, data });
  } catch (err) {
    console.error("GET COMPANY-WISE PLACEMENTS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching company-wise placements" });
  }
};

// ── GET /api/placement/dashboard/package-distribution ───────────
export const getPackageDistribution = async (req, res) => {
  try {
    const buckets = [
      { label: "< 4 LPA", min: 0, max: 4 },
      { label: "4-8 LPA", min: 4, max: 8 },
      { label: "8-12 LPA", min: 8, max: 12 },
      { label: "12-20 LPA", min: 12, max: 20 },
      { label: "20+ LPA", min: 20, max: Infinity },
    ];

    const students = await PlacedStudent.find({}).select("package");

    const data = buckets.map((b) => ({
      label: b.label,
      count: students.filter((s) => s.package >= b.min && s.package < b.max).length,
    }));

    res.json({ success: true, data });
  } catch (err) {
    console.error("GET PACKAGE DISTRIBUTION ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching package distribution" });
  }
};
