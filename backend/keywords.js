// ============================================================
//  keywords.js — 100+ keyword constant list for OutreachX
// ============================================================

// ── 10 Groups × 10 Keywords each = 100 keywords ─────────────

const KEYWORD_GROUPS = {
  education_systems: [
    "school software",
    "school management system",
    "college management system",
    "campus management",
    "education platform",
    "learning platform",
    "LMS",
    "learning management system",
    "digital classroom",
    "online education system",
  ],
  ai_in_education: [
    "AI tutor",
    "AI teaching assistant",
    "AI in education",
    "smart learning system",
    "adaptive learning",
    "personalized learning",
    "intelligent tutoring system",
    "AI classroom",
    "AI for students",
    "AI education tools",
  ],
  student_analytics: [
    "student performance tracking",
    "student analytics",
    "academic analytics",
    "learning analytics",
    "student progress tracking",
    "performance dashboard students",
    "predictive student performance",
    "student insights",
    "education analytics",
    "student data analysis",
  ],
  exams_grading: [
    "grading system",
    "exam automation",
    "automatic grading",
    "AI grading",
    "exam evaluation software",
    "answer sheet correction",
    "online exam system",
    "digital exams",
    "exam management system",
    "grading automation",
  ],
  high_intent: [
    "need school software",
    "looking for LMS",
    "help with grading system",
    "better way to manage students",
    "automate exam evaluation",
    "reduce teacher workload",
    "manage student data",
    "improve student performance",
    "school system recommendation",
    "education software suggestions",
  ],
  general_saas: [
    "software recommendation",
    "best tools for school",
    "system for managing students",
    "automation tools for education",
    "SaaS for schools",
    "digital transformation school",
    "workflow automation education",
    "productivity tools education",
    "cloud-based school software",
    "management tools",
  ],
  intent_words: [
    "looking for",
    "need help",
    "any suggestions",
    "recommend",
    "struggling with",
    "facing issues",
    "problem with",
    "how to improve",
    "better way to",
    "alternative to",
  ],
  teachers_admin: [
    "teacher tools",
    "admin dashboard school",
    "principal software",
    "school admin tools",
    "classroom management system",
    "teacher productivity tools",
    "faculty management",
    "academic management",
    "attendance system",
    "timetable software",
  ],
  college_university: [
    "university management system",
    "college ERP",
    "campus software",
    "student portal",
    "academic portal",
    "university analytics",
    "campus automation",
    "higher education software",
    "college tools",
    "university LMS",
  ],
  edtech: [
    "edtech platform",
    "online learning tools",
    "remote education tools",
    "hybrid learning system",
    "digital education",
    "virtual classroom",
    "student engagement tools",
    "learning apps",
    "edtech solutions",
    "education technology tools",
  ],
};

// Flat list of all keywords
const KEYWORDS = Object.values(KEYWORD_GROUPS).flat();

// Intent words for +5 score bonus
const INTENT_WORDS = KEYWORD_GROUPS.intent_words;

/**
 * Returns a random subset of keywords (default 6).
 * Picks 1 from each group to ensure diversity.
 */
function getRandomKeywords(count = 6) {
  const groups = Object.values(KEYWORD_GROUPS);
  const selected = [];

  // Shuffle groups
  const shuffled = [...groups].sort(() => Math.random() - 0.5);

  for (let i = 0; i < Math.min(count, shuffled.length); i++) {
    const group = shuffled[i];
    const word = group[Math.floor(Math.random() * group.length)];
    selected.push(word);
  }

  return selected;
}

module.exports = { KEYWORDS, KEYWORD_GROUPS, INTENT_WORDS, getRandomKeywords };
