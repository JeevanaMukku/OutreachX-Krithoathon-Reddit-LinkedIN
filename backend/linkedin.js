// ============================================================
//  linkedin.js — LinkedIn Lead Fetcher
//  Priority: LinkdAPI / RapidAPI → Puppeteer → Mock Data
// ============================================================

const fetch = require("node-fetch");
const puppeteer = require("puppeteer");

// ── Step 1: LinkdAPI / RapidAPI ─────────────────────────────
async function fetchFromLinkdAPI(keywords) {
  const apiKey = process.env.LINKEDIN_API_KEY;
  if (!apiKey || apiKey === "your_linkedin_api_key_here") {
    console.log("[LinkedIn - API] No API key found — skipping");
    return null;
  }

  const query = encodeURIComponent(keywords.slice(0, 2).join(" "));
  // Using a placeholder LinkdAPI/RapidAPI endpoint
  const url = `https://linkedin-api-provider.p.rapidapi.com/search/posts?query=${query}&limit=5`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(url, {
      headers: {
        "x-rapidapi-key": apiKey,
        "x-rapidapi-host": "linkedin-api-provider.p.rapidapi.com"
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) throw new Error(`LinkedIn API response ${response.status}`);
    const data = await response.json();

    if (!data || !data.posts || data.posts.length === 0) return null;

    const leads = data.posts.map((item, idx) => ({
      id: `li_api_${item.id || idx}`,
      lead_name: item.author?.name || "linkedin_user",
      platform: "LinkedIn (API)",
      post_content: item.text || item.content || "",
      date: item.postedAt || new Date().toISOString(),
    })).filter((l) => l.post_content.length > 10);

    return leads.length > 0 ? { source: "linkedin-api", leads } : null;
  } catch (err) {
    console.warn("[LinkedIn - API] Failed:", err.message);
    return null;
  }
}

// ── Step 2: Puppeteer LinkedIn Scraper ──────────────────────
async function fetchFromPuppeteerLinkedIn(keywords) {
  let browser;
  try {
    // Note: LinkedIn aggressively blocks unauthenticated scraping and headless browsers.
    // This is a best-effort public search or requires providing session cookies in Puppeteer.
    const query = encodeURIComponent(keywords.slice(0, 2).join(" "));
    const url = `https://www.linkedin.com/search/results/content/?keywords=${query}`;

    console.log("[LinkedIn - Puppeteer] Launching headless browser...");
    
    browser = await puppeteer.launch({
      headless: "new",
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280x800'],
    });

    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36');
    
    // If you have a real cookie, you would inject it here:
    // await page.setCookie({ name: 'li_at', value: process.env.LINKEDIN_COOKIE, domain: '.linkedin.com' });

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 10000 });
    await new Promise(resolve => setTimeout(resolve, 3000));

    const leads = await page.evaluate(() => {
      const results = [];
      // This selector depends heavily on whether you are logged in or on public search
      const posts = document.querySelectorAll('.feed-shared-update-v2');
      const max = Math.min(posts.length, 5);
      
      for (let i = 0; i < max; i++) {
        const post = posts[i];
        const textEl = post.querySelector('.feed-shared-update-v2__description');
        const userEl = post.querySelector('.update-components-actor__title');
        
        if (textEl && userEl) {
          results.push({
            id: `li_puppeteer_${Date.now()}_${i}`,
            lead_name: userEl.innerText.trim().split('\\n')[0],
            platform: "LinkedIn (Puppeteer)",
            post_content: textEl.innerText.slice(0, 400),
            date: new Date().toISOString(),
          });
        }
      }
      return results;
    });

    await browser.close();
    return leads && leads.length > 0 ? { source: "linkedin-puppeteer", leads } : null;

  } catch (err) {
    console.warn("[LinkedIn - Puppeteer] Failed:", err.message);
    if (browser) await browser.close().catch(()=>{});
    return null;
  }
}

// ── Step 3: Mock Data ───────────────────────────────────────
function getMockLinkedInLeads() {
  return [
    {
      id: "li_mock_1",
      lead_name: "Jane Smith, Dean of Students",
      platform: "LinkedIn",
      post_content: "We are currently evaluating new learning management platforms for the upcoming fall semester. We need robust student analytics and AI integrations. What are top universities adopting?",
      date: new Date().toISOString(),
    },
    {
      id: "li_mock_2",
      lead_name: "Michael Johnson, IT Director",
      platform: "LinkedIn",
      post_content: "The amount of time our faculty spends on manual grading is unsustainable. Exploring AI tools for automatic grading that integrate seamlessly with Canvas.",
      date: new Date().toISOString(),
    }
  ];
}

// ── Main LinkedIn Fetcher ───────────────────────────────────
async function getLinkedInLeads(keywords) {
  console.log("[LinkedIn] Trying LinkdAPI / RapidAPI...");
  const apiResult = await fetchFromLinkdAPI(keywords);
  if (apiResult) return apiResult;

  console.log("[LinkedIn] Trying Puppeteer...");
  const puppeteerResult = await fetchFromPuppeteerLinkedIn(keywords);
  if (puppeteerResult) return puppeteerResult;

  console.log("[LinkedIn] Using Mock Data...");
  return { source: "linkedin-mock", leads: getMockLinkedInLeads() };
}

module.exports = { getLinkedInLeads };
