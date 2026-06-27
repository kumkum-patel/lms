// ─────────────────────────────────────────────────────────────
// Standard percentage → letter grade mapping, used on report cards.
// Adjust thresholds here if your institution uses a different scale.
// ─────────────────────────────────────────────────────────────
export const calculateGrade = (percentage) => {
  if (percentage >= 90) return "A+";
  if (percentage >= 80) return "A";
  if (percentage >= 70) return "B+";
  if (percentage >= 60) return "B";
  if (percentage >= 50) return "C";
  if (percentage >= 40) return "D";
  return "F";
};

// Simple 10-point SGPA approximation from overall percentage.
// (Institutions vary widely here — this is a reasonable default,
// easy to swap out for a real grade-point table later.)
export const calculateSGPA = (percentage) => {
  if (percentage >= 90) return 10;
  if (percentage >= 80) return 9;
  if (percentage >= 70) return 8;
  if (percentage >= 60) return 7;
  if (percentage >= 50) return 6;
  if (percentage >= 40) return 5;
  return 0;
};
