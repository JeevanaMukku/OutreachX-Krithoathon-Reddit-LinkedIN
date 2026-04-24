// ============================================================
//  twitter.js — Twitter Lead Fetcher
//  Priority: Apify Twitter Scraper → Puppeteer → Mock Data
// ============================================================

const fetch = require("node-fetch");
const puppeteer = require("puppeteer");

// ── Step 1: Apify Twitter Scraper ───────────────────────────
async function fetchFromApifyTwitter(keywords) {
  const apiKey = process.env.APIFY_API_KEY;
  if (!apiKey || apiKey === "your_apify_api_key_here") {
    console.log("[Twitter - Apify] No API key found — skipping");
    return null;
  }

  const searchQuery = keywords.slice(0, 3).join(" OR ");
  // Using a standard Apify Twitter scraper actor (e.g., quacker/twitter-scraper)
  const actorId = "quacker~twitter-scraper";
  const url = `https://api.apify.com/v2/acts/${actorId}/run-sync-get-dataset-items?token=${apiKey}&timeout=15`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        searchTerms: [searchQuery],
        tweetsDesired: 5,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) throw new Error(`Apify response ${response.status}`);
    const items = await response.json();

    if (!Array.isArray(items) || items.length === 0) return null;

    const leads = items.map((item, idx) => ({
      id: `tw_apify_${item.id || idx}`,
      lead_name: item.user?.screen_name || item.author || "twitter_user",
      platform: "Twitter (Apify)",
      post_content: item.full_text || item.text || "",
      date: item.created_at || new Date().toISOString(),
    })).filter((l) => l.post_content.length > 10);

    return leads.length > 0 ? { source: "twitter-apify", leads } : null;
  } catch (err) {
    console.warn("[Twitter - Apify] Failed:", err.message);
    return null;
  }
}

// ── Step 2: Puppeteer Twitter Scraper ───────────────────────
async function fetchFromPuppeteerTwitter(keywords) {
  let browser;
  try {
    const query = encodeURIComponent(keywords.slice(0, 2).join(" "));
    const url = `https://twitter.com/search?q=${query}&src=typed_query&f=live`;

    console.log("[Twitter - Puppeteer] Launching headless browser...");
    
    browser = await puppeteer.launch({
      headless: "new",
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280x800'],
    });

    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36');
    
    // Attempt to load search page (Note: Twitter often blocks non-logged-in users from search now)
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 10000 });
    await new Promise(resolve => setTimeout(resolve, 3000));

    const leads = await page.evaluate(() => {
      const results = [];
      const tweets = document.querySelectorAll('article[data-testid="tweet"]');
      const max = Math.min(tweets.length, 5);
      
      for (let i = 0; i < max; i++) {
        const tweet = tweets[i];
        const textEl = tweet.querySelector('div[data-testid="tweetText"]');
        const userEl = tweet.querySelector('div[data-testid="User-Name"]');
        
        if (textEl && userEl) {
          const text = textEl.innerText;
          const userMatch = userEl.innerText.match(/@([\w_]+)/);
          const user = userMatch ? userMatch[1] : `tw_user_${i}`;
          
          results.push({
            id: `tw_puppeteer_${Date.now()}_${i}`,
            lead_name: user,
            platform: "Twitter (Puppeteer)",
            post_content: text.slice(0, 400),
            date: new Date().toISOString(),
          });
        }
      }
      return results;
    });

    await browser.close();
    return leads && leads.length > 0 ? { source: "twitter-puppeteer", leads } : null;

  } catch (err) {
    console.warn("[Twitter - Puppeteer] Failed:", err.message);
    if (browser) await browser.close().catch(()=>{});
    return null;
  }
}

// ── Step 3: Mock Data ───────────────────────────────────────
function getMockTwitterLeads() {
  return [
    {
      id: "tw_mock_1",
      lead_name: "edtech_steve",
      platform: "Twitter",
      post_content: "Does anyone have a good recommendation for an LMS that actually has decent predictive analytics? We are drowning in data but can't act on it.",
      date: new Date().toISOString(),
    },
    {
      id: "tw_mock_2",
      lead_name: "dr_sarah_edu",
      platform: "Twitter",
      post_content: "Grading 200 papers this weekend. There has to be a better way to automate exam evaluation with AI without losing the personal touch.",
      date: new Date().toISOString(),
    }
  ];
}

// ── Main Twitter Fetcher ────────────────────────────────────
async function getTwitterLeads(keywords) {
  console.log("[Twitter] Trying Apify...");
  const apifyResult = await fetchFromApifyTwitter(keywords);
  if (apifyResult) return apifyResult;

  console.log("[Twitter] Trying Puppeteer...");
  const puppeteerResult = await fetchFromPuppeteerTwitter(keywords);
  if (puppeteerResult) return puppeteerResult;

  console.log("[Twitter] Using Mock Data...");
  return { source: "twitter-mock", leads: getMockTwitterLeads() };
}

module.exports = { getTwitterLeads };
