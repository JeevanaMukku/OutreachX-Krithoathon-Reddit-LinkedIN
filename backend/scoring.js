// ============================================================
//  scoring.js — Lead scoring engine
// ============================================================

const { KEYWORDS, INTENT_WORDS, REJECTION_WORDS } = require("./keywords");

/**
 * Scores a lead based on keyword, intent, and rejection word matches.
 * +10 per keyword match, +5 per intent word match, -15 per rejection word match.
 *
 * @param {Object} lead
 * @param {string[]} searchKeywords — the keywords used during this fetch session
 * @returns {Object} scored lead with category, matched_keywords, detected_intent
 */
function scoreLead(lead, searchKeywords = []) {
  const content = (lead.post_content || "").toLowerCase();
  const matchedKeywords = [];
  const detectedIntent = [];
  const matchedRejections = [];
  let score = 0;

  // 1. Domain/System/Intent Keywords (+10 each)
  for (const kw of KEYWORDS) {
    if (content.includes(kw.toLowerCase())) {
      score += 10;
      matchedKeywords.push(kw);
    }
  }

  // 2. Intent Words (+5 each)
  for (const iw of INTENT_WORDS) {
    if (content.includes(iw.toLowerCase())) {
      score += 5;
      detectedIntent.push(iw);
    }
  }

  // 3. Rejection Words (-15 each)
  for (const rw of REJECTION_WORDS) {
    if (content.includes(rw.toLowerCase())) {
      score -= 15;
      matchedRejections.push(rw);
    }
  }

  // 4. Session Keyword Bonus (+10 each)
  for (const sk of searchKeywords) {
    if (content.includes(sk.toLowerCase()) && !matchedKeywords.includes(sk)) {
      score += 10;
      matchedKeywords.push(sk);
    }
  }

  // Deduplicate
  const uniqueKeywords = [...new Set(matchedKeywords)];
  const uniqueIntent = [...new Set(detectedIntent)];

  // Generate 1-line summary
  const summary = generateSummary(lead.post_content);

  // Determine category (Thresholds lowered slightly to ensure dashboard isn't empty)
  let category;
  if (score >= 20) category = "Hot";
  else if (score >= 5) category = "Warm";
  else category = "Cold";

  // Build reasoning
  const reasoning = buildReasoning(uniqueKeywords, uniqueIntent, matchedRejections, category);

  return {
    ...lead,
    score: Math.max(0, score), // Floor score at 0
    category,
    summary,
    matched_keywords: uniqueKeywords,
    detected_intent: uniqueIntent,
    reasoning,
  };
}

function generateSummary(content = "") {
  const clean = content.replace(/\s+/g, " ").trim();
  const firstSentence = clean.split(/[.!?]/)[0];
  return firstSentence.length > 10
    ? firstSentence.slice(0, 120)
    : clean.slice(0, 120);
}

function buildReasoning(keywords, intent, rejections, category) {
  const parts = [];

  if (keywords.length > 0) {
    parts.push(`Matched ${keywords.length} relevant keywords: "${keywords.slice(0, 3).join('", "')}"`);
  }

  if (intent.length > 0) {
    parts.push(`Detected intent signals: "${intent.slice(0, 2).join('", "')}"`);
  }

  if (rejections.length > 0) {
    parts.push(`Note: Detected non-business signals: "${rejections.slice(0, 2).join('", "')}"`);
  }

  if (category === "Hot") {
    parts.push("High relevance and intent detected.");
  } else if (category === "Warm") {
    parts.push("Shows moderate potential interest.");
  } else {
    parts.push("Limited business relevance detected.");
  }

  return parts.join(". ");
}

function scoreAndSortLeads(leads, searchKeywords = []) {
  return leads
    .map((lead) => scoreLead(lead, searchKeywords))
    .sort((a, b) => b.score - a.score);
}

module.exports = { scoreLead, scoreAndSortLeads };
