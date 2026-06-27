import crypto from "crypto";

// ─────────────────────────────────────────────────────────────
// generateTempPassword()
// Produces a readable-but-random temporary password for newly
// created student accounts, e.g. "Xk7p-Qm2v-Rt9w".
// Avoids ambiguous characters (0/O, 1/l/I) to reduce login typos
// when a student copies it from an email by hand.
// ─────────────────────────────────────────────────────────────
const SAFE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";

export const generateTempPassword = (groups = 3, groupLength = 4) => {
  const randomGroup = () =>
    Array.from({ length: groupLength }, () => {
      const idx = crypto.randomInt(0, SAFE_CHARS.length);
      return SAFE_CHARS[idx];
    }).join("");

  return Array.from({ length: groups }, randomGroup).join("-");
};
