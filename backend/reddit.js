// ============================================================
//  reddit.js — Robust & Fast Reddit Lead Fetcher
// ============================================================

const puppeteer = require("puppeteer");

const subreddits = [
  "Teachers",
  "education",
  "EdTech",
  "Professors",
  "AskAcademia"
];

const queries = [
  "student management problem",
  "grading takes too long",
  "attendance tracking issue",
  "teacher workload overwhelmed",
  "manual school processes",
  "organizing student data difficult"
];

let isScraping = false;

async function getLeads() {
  if (isScraping) {
    console.log("⏳ Scrape already in progress, skipping...");
    return { leads: [], source: "reddit-locked" };
  }

  isScraping = true;
  console.log("🚀 Starting Optimized Robust Scraper...");
  
  let browser;
  let allPosts = [];

  try {
    browser = await puppeteer.launch({
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"]
    });

    const page = await browser.newPage();
    
    // Optimize: Block images, CSS, fonts
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const type = req.resourceType();
      if (['image', 'stylesheet', 'font', 'media'].includes(type)) {
        req.abort();
      } else {
        req.continue();
      }
    });

    await page.setUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36");

    for (const sub of subreddits.slice(0, 3)) {
      try {
        const url = `https://www.reddit.com/r/${sub}/new.json?limit=15`;
        console.log(`📡 Fetching: r/${sub}`);

        await page.goto(url, { waitUntil: "domcontentloaded", timeout: 8000 });
        
        const jsonText = await page.evaluate(() => document.body.innerText);
        
        // Validate JSON before parsing
        if (jsonText && jsonText.trim().startsWith('{')) {
          const data = JSON.parse(jsonText);
          if (data?.data?.children) {
            const posts = data.data.children.map((c, i) => ({
              id: c.data.id || `gen-${sub}-${i}-${Date.now()}`,
              lead_name: c.data.author || "Unknown",
              platform: "Reddit",
              subreddit: sub,
              post_content: (c.data.title || "") + " " + (c.data.selftext || ""),
              date: new Date(c.data.created_utc * 1000).toISOString()
            }));
            
            console.log(`✅ Captured ${posts.length} from r/${sub}`);
            allPosts.push(...posts);
          }
        } else {
          console.log(`⚠️ Skip r/${sub}: Invalid JSON response (likely blocked)`);
        }
      } catch (err) {
        console.log(`⚠️ Skip r/${sub}: ${err.message}`);
      }
    }

  } catch (err) {
    console.error("❌ GLOBAL SCRAPER ERROR:", err.message);
  } finally {
    if (browser) await browser.close();
    isScraping = false;
  }

  const unique = Array.from(
    new Map(allPosts.map(p => [p.post_content, p])).values()
  );

  console.log("🔥 FINAL REAL REDDIT POSTS:", unique.length);

  return {
    leads: unique,
    source: "reddit-live-optimized"
  };
}

module.exports = { getLeads, queries };
