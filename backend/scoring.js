// ============================================================
//  scoring.js — Lead scoring engine
// ============================================================

const { KEYWORDS, INTENT_WORDS } = require("./keywords");

/**
 * Scores a lead based on keyword and intent word matches.
 * +10 per keyword match, +5 per intent word match.
 *
 * @param {Object} lead
 * @param {string[]} searchKeywords — the keywords used during this fetch session
 * @returns {Object} scored lead with category, matched_keywords, detected_intent
 */
function scoreLead(lead, searchKeywords = []) {
  const content = (lead.post_content || "").toLowerCase();
  const matchedKeywords = [];
  const detectedIntent = [];
  let score = 0;

  // Score against ALL 100+ keywords
  for (const kw of KEYWORDS) {
    if (content.includes(kw.toLowerCase())) {
      score += 10;
      matchedKeywords.push(kw);
    }
  }

  // Extra score for intent words
  for (const iw of INTENT_WORDS) {
    if (content.includes(iw.toLowerCase())) {
      score += 5;
      detectedIntent.push(iw);
    }
  }

  // Bonus: if the lead matches one of the search keywords used
  for (const sk of searchKeywords) {
    if (content.includes(sk.toLowerCase()) && !matchedKeywords.includes(sk)) {
      score += 10;
      matchedKeywords.push(sk);
    }
  }

  // Deduplicate
  const uniqueKeywords = [...new Set(matchedKeywords)];
  const uniqueIntent = [...new Set(detectedIntent)];

  // Generate 1-line summary from post content
  const summary = generateSummary(lead.post_content);

  // Determine category
  let category;
  if (score > 20) category = "Hot";
  else if (score >= 10) category = "Warm";
  else category = "Cold";

  // Build reasoning
  const reasoning = buildReasoning(uniqueKeywords, uniqueIntent, category);

  return {
    ...lead,
    score,
    category,
    summary,
    matched_keywords: uniqueKeywords,
    detected_intent: uniqueIntent,
    reasoning,
  };
}

/**
 * Generates a short 1-line summary from post content.
 */
function generateSummary(content = "") {
  const clean = content.replace(/\s+/g, " ").trim();
  // Take the first sentence or first 120 chars
  const firstSentence = clean.split(/[.!?]/)[0];
  return firstSentence.length > 10
    ? firstSentence.slice(0, 120)
    : clean.slice(0, 120);
}

/**
 * Builds a human-readable reasoning string.
 */
function buildReasoning(keywords, intent, category) {
  const parts = [];

  if (keywords.length > 0) {
    parts.push(
      `Matched ${keywords.length} relevant keyword${keywords.length > 1 ? "s" : ""}: "${keywords.slice(0, 3).join('", "')}"`
    );
  }

  if (intent.length > 0) {
    parts.push(
      `Detected buying intent signals: "${intent.slice(0, 2).join('", "')}"`
    );
  }

  if (category === "Hot") {
    parts.push(
      "This lead is actively seeking a solution — high purchase intent detected."
    );
  } else if (category === "Warm") {
    parts.push(
      "This lead shows moderate interest and is exploring options."
    );
  } else {
    parts.push(
      "This lead has some relevance but limited intent signals."
    );
  }

  return parts.join(". ");
}

/**
 * Scores and sorts an array of leads.
 */
function scoreAndSortLeads(leads, searchKeywords = []) {
  return leads
    .map((lead) => scoreLead(lead, searchKeywords))
    .sort((a, b) => b.score - a.score);
}

module.exports = { scoreLead, scoreAndSortLeads };
