import crypto from "crypto";

// ─────────────────────────────────────────────────────────────
// generateAdmissionToken()
// Returns a cryptographically random, URL-safe token used to let
// an approved student access the (Phase 6) admission form without
// needing to log in first.
// ─────────────────────────────────────────────────────────────
export const generateAdmissionToken = () => crypto.randomBytes(32).toString("hex");

// Default validity window for an admission link (in days)
export const ADMISSION_TOKEN_VALID_DAYS = 7;

export const getAdmissionTokenExpiry = () =>
  new Date(Date.now() + ADMISSION_TOKEN_VALID_DAYS * 24 * 60 * 60 * 1000);
