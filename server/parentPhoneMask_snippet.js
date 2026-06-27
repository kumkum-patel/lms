// ─────────────────────────────────────────────────────────────
// ADD THIS HELPER to server/routes/studentRoutes.js
// or server/controllers/studentController.js
//
// Purpose: When a student fetches their own profile, mask the
// parent phone number so they cannot see the full number.
// Admin role always gets the full number.
// ─────────────────────────────────────────────────────────────

// Helper — masks a phone number: 9876543210 → xxxxxx3210
const maskPhone = (phone) => {
  if (!phone || phone.length < 4) return "xxxxxxxxxx";
  return "xxxxxx" + phone.slice(-4);
};

// ── Example: GET /api/students/:id  (student fetching own profile) ──
// In your existing student profile route, add this before sending response:

/*
  // After fetching the student document:
  const studentData = student.toObject();

  // If the requester is a student (not admin), mask parent phone
  if (req.user.role === "student") {
    if (studentData.parent?.contact) {
      studentData.parent.contact = maskPhone(studentData.parent.contact);
    }
  }

  return res.json({ success: true, student: studentData });
*/

// ── Also update authController.js → getMe() ──
// In the getMe function, apply the same masking when role === "student":

/*
  const profile = await getProfile(user.role, user._id);

  if (user.role === "student" && profile) {
    const profileData = profile.toObject();
    if (profileData.parent?.contact) {
      profileData.parent.contact = maskPhone(profileData.parent.contact);
    }
    return res.status(200).json({ success: true, user, profile: profileData });
  }

  return res.status(200).json({ success: true, user, profile });
*/

export { maskPhone };