import PlacementNotification from "../models/PlacementNotification.js";
import Student from "../models/Student.js";

export const pushPlacementNotification = async ({ type, title, message, linkTo, audience = "all", department, createdBy }) => {
  return PlacementNotification.create({ type, title, message, linkTo, audience, department, createdBy });
};

const buildAudienceFilter = async (user) => {
  if (["tpo", "admin", "super_admin"].includes(user.role)) {
    return {};
  }

  const audiences = ["all"];
  let departmentId = null;

  if (user.role === "student") {
    const studentProfile = await Student.findOne({ userId: user.id }).select("isAtss departmentRef");
    if (studentProfile?.isAtss) audiences.push("atss");
    departmentId = studentProfile?.departmentRef || null;
  }

  const or = [{ audience: { $in: audiences } }];
  if (departmentId) {
    or.push({ audience: "department", department: departmentId });
  }
  return { $or: or };
};

export const getPlacementNotifications = async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    const audienceFilter = await buildAudienceFilter(req.user);

    const notifications = await PlacementNotification.find(audienceFilter)
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    const withReadState = notifications.map((n) => ({
      ...n.toObject(),
      isRead: n.readBy.some((id) => id.toString() === req.user.id),
    }));

    res.json({ success: true, count: withReadState.length, data: withReadState });
  } catch (err) {
    console.error("GET PLACEMENT NOTIFICATIONS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching notifications" });
  }
};

export const getUnreadCount = async (req, res) => {
  try {
    const audienceFilter = await buildAudienceFilter(req.user);
    const count = await PlacementNotification.countDocuments({
      ...audienceFilter,
      readBy: { $ne: req.user.id },
    });
    res.json({ success: true, count });
  } catch (err) {
    console.error("GET UNREAD COUNT ERROR:", err);
    res.status(500).json({ success: false, message: "Server error fetching unread count" });
  }
};

export const markNotificationRead = async (req, res) => {
  try {
    const notification = await PlacementNotification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }
    if (!notification.readBy.some((id) => id.toString() === req.user.id)) {
      notification.readBy.push(req.user.id);
      await notification.save();
    }
    res.json({ success: true, message: "Marked as read" });
  } catch (err) {
    console.error("MARK NOTIFICATION READ ERROR:", err);
    res.status(500).json({ success: false, message: "Server error marking notification read" });
  }
};

export const markAllRead = async (req, res) => {
  try {
    const audienceFilter = await buildAudienceFilter(req.user);
    await PlacementNotification.updateMany(
      { ...audienceFilter, readBy: { $ne: req.user.id } },
      { $push: { readBy: req.user.id } }
    );
    res.json({ success: true, message: "All notifications marked as read" });
  } catch (err) {
    console.error("MARK ALL READ ERROR:", err);
    res.status(500).json({ success: false, message: "Server error marking all as read" });
  }
};
