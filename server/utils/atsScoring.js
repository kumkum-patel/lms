// ─────────────────────────────────────────────────────────────
// ATS SCORE (heuristic, transparent)
// Not a machine-learned model — a rule-based checklist that mirrors
// what real ATS parsers actually check for: section completeness,
// quantifiable content, keyword/skill presence, and length. Each
// rule contributes points and, if failed, produces a suggestion so
// the student knows exactly what to fix.
// ─────────────────────────────────────────────────────────────

const ACTION_VERBS = [
  "built", "developed", "designed", "implemented", "led", "managed", "created",
  "improved", "optimized", "reduced", "increased", "launched", "automated",
  "analyzed", "deployed", "architected", "collaborated", "mentored",
];

export const computeAtsScore = (resume) => {
  let score = 0;
  const maxScore = 100;
  const suggestions = [];

  // Contact info (10 pts)
  if (resume.fullName && resume.email && resume.phone) {
    score += 10;
  } else {
    suggestions.push("Add your full name, email, and phone number so recruiters can contact you.");
  }

  // Objective (10 pts)
  if (resume.objective && resume.objective.length >= 40) {
    score += 10;
  } else {
    suggestions.push("Write a clear career objective (at least 40 characters) summarizing your goals.");
  }

  // Education (10 pts)
  if (resume.education?.length > 0) {
    score += 10;
  } else {
    suggestions.push("Add at least one education entry.");
  }

  // Skills (15 pts) — ATS parsers weight keyword-matchable skills heavily
  const skillCount = resume.skills?.length || 0;
  if (skillCount >= 6) {
    score += 15;
  } else if (skillCount > 0) {
    score += 8;
    suggestions.push("List at least 6 relevant skills — ATS systems match against skill keywords.");
  } else {
    suggestions.push("Add a skills section — this is one of the most heavily weighted ATS fields.");
  }

  // Projects (15 pts)
  if (resume.projects?.length >= 2) {
    score += 15;
  } else if (resume.projects?.length === 1) {
    score += 8;
    suggestions.push("Add at least 2 projects to demonstrate applied experience.");
  } else {
    suggestions.push("Add at least 1-2 projects with a tech stack and outcome.");
  }

  // Experience or internships (15 pts)
  const hasWorkHistory = (resume.experience?.length || 0) + (resume.internships?.length || 0) > 0;
  if (hasWorkHistory) {
    score += 15;
  } else {
    suggestions.push("Add internships or work experience if you have any — even short ones count.");
  }

  // Certifications / achievements (10 pts)
  if ((resume.certifications?.length || 0) + (resume.achievements?.length || 0) > 0) {
    score += 10;
  } else {
    suggestions.push("Add certifications or achievements to stand out.");
  }

  // Action verbs in descriptions (15 pts) — ATS + recruiters favor active language
  const descriptionText = [
    ...(resume.projects || []).map((p) => p.description),
    ...(resume.internships || []).map((i) => i.description),
    ...(resume.experience || []).map((e) => e.description),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const verbHits = ACTION_VERBS.filter((v) => descriptionText.includes(v)).length;
  if (verbHits >= 3) {
    score += 15;
  } else if (verbHits > 0) {
    score += 7;
    suggestions.push('Use more action verbs (e.g. "built", "led", "optimized") in your project/experience descriptions.');
  } else {
    suggestions.push('Start descriptions with strong action verbs instead of passive phrasing.');
  }

  return {
    score: Math.min(score, maxScore),
    maxScore,
    suggestions,
  };
};
