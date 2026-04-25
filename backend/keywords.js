// ============================================================
//  keywords.js — Keyword definitions for OutreachX
// ============================================================

const KEYWORD_GROUPS = {
  domain_words: [
    "school", "college", "student", "students", "class", 
    "teacher", "education", "university", "classroom", "academy"
  ],
  system_words: [
    "manage", "tracking", "track", "system", "software", 
    "data", "records", "attendance", "grading", "performance", 
    "database", "organize"
  ],
  rejection_words: [
    "feel", "feeling", "burnout", "tired", "hate", "love", 
    "emotion", "mental", "depressed", "sad", "happy", 
    "motivation", "passion", "life", "career", "respect"
  ],
  intent_words: [
    "problem", "issue", "struggle", "difficult", "manual", 
    "slow", "inefficient", "overwhelmed", "organize", "tracking"
  ]
};

// For scoring, we combine domain, system, and intent words
const KEYWORDS = [
  ...KEYWORD_GROUPS.domain_words,
  ...KEYWORD_GROUPS.system_words,
  ...KEYWORD_GROUPS.intent_words
];

const INTENT_WORDS = KEYWORD_GROUPS.intent_words;
const REJECTION_WORDS = KEYWORD_GROUPS.rejection_words;

/**
 * Returns a random subset of keywords for search session context.
 */
function getRandomKeywords(count = 6) {
  const all = [...KEYWORD_GROUPS.domain_words, ...KEYWORD_GROUPS.system_words];
  return all.sort(() => 0.5 - Math.random()).slice(0, count);
}

module.exports = { 
  KEYWORDS, 
  KEYWORD_GROUPS, 
  INTENT_WORDS, 
  REJECTION_WORDS,
  getRandomKeywords 
};
