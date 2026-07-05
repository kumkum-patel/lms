import User from "../models/User.js";
import Issue from "../models/LibraryIssue.js";

// ─────────────────────────────────────────────────────────────
// GET /api/library/members/search?query=   (Admin / Librarian)
// Typeahead for the Issue Book form — searches students and
// faculty by name/email and reports how many books they currently
// have out, so the librarian can see at a glance if someone's
// near their limit before even opening the issue dialog.
// ─────────────────────────────────────────────────────────────
export const searchMembers = async (req, res) => {
  try {
    const { query = "" } = req.query;
    const term = query.trim();

    const filter = { role: { $in: ["student", "faculty"] } };
    if (term) {
      filter.$or = [
        { name: { $regex: term, $options: "i" } },
        { email: { $regex: term, $options: "i" } },
      ];
    }

    const members = await User.find(filter).select("name email role").limit(15);

    const activeCounts = await Issue.aggregate([
      { $match: { user: { $in: members.map((m) => m._id) }, status: "Issued" } },
      { $group: { _id: "$user", count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(activeCounts.map((c) => [c._id.toString(), c.count]));

    const results = members.map((m) => ({
      _id: m._id,
      name: m.name,
      email: m.email,
      role: m.role,
      activeIssues: countMap[m._id.toString()] || 0,
    }));

    return res.json({ success: true, members: results });
  } catch (err) {
    console.error("SEARCH MEMBERS ERROR:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};
