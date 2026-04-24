// ============================================================
//  rss.js — Reddit RSS API fetcher (Keyless)
// ============================================================

const fetch = require("node-fetch");
const xml2js = require("xml2js");

const TIMEOUT_MS = 5000;

async function fetchFromRSS(keywords) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  const allPosts = [];
  const seenIds = new Set();

  try {
    const searchKeywords = keywords.slice(0, 2);

    for (const keyword of searchKeywords) {
      const url = `https://www.reddit.com/search.rss?q=${encodeURIComponent(keyword)}&sort=new`;

      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        },
      });

      if (!response.ok) {
        throw new Error(`RSS fetch failed: ${response.status}`);
      }

      const xmlText = await response.text();
      
      const parser = new xml2js.Parser({ explicitArray: false });
      const result = await parser.parseStringPromise(xmlText);

      const entries = result.feed?.entry || [];
      const items = Array.isArray(entries) ? entries : [entries];

      for (const item of items) {
        if (!item || !item.id) continue;
        
        const id = item.id;
        if (!seenIds.has(id)) {
          seenIds.add(id);
          
          let author = "reddit_user";
          if (item.author && item.author.name) {
            author = item.author.name.replace("/u/", "");
          }

          let content = item.title || "";
          if (item.content && item.content._) {
             // Strip basic HTML tags for a clean preview
             const cleanBody = item.content._.replace(/<[^>]+>/g, ' ').trim();
             content += ". " + cleanBody;
          }

          allPosts.push({
            id: id,
            lead_name: author,
            platform: "Reddit (RSS)",
            post_content: content.slice(0, 800),
            date: item.updated || new Date().toISOString(),
            subreddit: "Reddit",
          });
        }
      }
    }

    clearTimeout(timeoutId);

    const result = allPosts.slice(0, 8);
    return result.length > 0 ? { source: "reddit-rss", leads: result } : null;
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn("[RSS] Fetch failed:", err.message);
    return null;
  }
}

module.exports = { fetchFromRSS };
