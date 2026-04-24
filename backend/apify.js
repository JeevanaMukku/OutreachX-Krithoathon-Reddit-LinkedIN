// ============================================================
//  apify.js — Apify secondary lead source
// ============================================================

const fetch = require("node-fetch");

/**
 * Attempts to fetch leads using Apify.
 * Skips safely if APIFY_API_KEY is not set.
 *
 * Uses the Apify Reddit Scraper actor to search for posts.
 * Falls back gracefully on any error.
 */
async function fetchFromApify(keywords) {
  const apiKey = process.env.APIFY_API_KEY;

  if (!apiKey || apiKey === "your_apify_api_key_here") {
    console.log("[Apify] No API key found — skipping");
    return null;
  }

  const searchQuery = keywords.slice(0, 3).join(" OR ");
  // Using Apify's Reddit Search Scraper actor
  const actorId = "trudax~reddit-scraper-lite";
  const url = `https://api.apify.com/v2/acts/${actorId}/run-sync-get-dataset-items?token=${apiKey}&timeout=15`;

  console.log(`[Apify] Fetching leads with query: "${searchQuery}"`);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        searches: [searchQuery],
        type: "posts",
        sort: "relevance",
        maxItems: 6,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Apify response ${response.status}`);
    }

    const items = await response.json();

    if (!Array.isArray(items) || items.length === 0) {
      console.warn("[Apify] No results returned");
      return null;
    }

    const leads = items.slice(0, 6).map((item, idx) => ({
      id: `apify_${item.id || idx}`,
      lead_name: item.author || item.username || "reddit_user",
      platform: "Reddit (Apify)",
      post_content: `${item.title || ""}. ${item.body || item.text || ""}`.trim().slice(0, 800),
      date: item.createdAt || new Date().toISOString(),
      subreddit: item.subreddit || "unknown",
    }));

    const valid = leads.filter((l) => l.post_content.length > 20);
    return valid.length > 0 ? { source: "apify", leads: valid } : null;
  } catch (err) {
    console.warn("[Apify] Failed:", err.message);
    return null;
  }
}

module.exports = { fetchFromApify };
