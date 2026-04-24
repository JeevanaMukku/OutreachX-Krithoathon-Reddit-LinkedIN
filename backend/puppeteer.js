// ============================================================
//  puppeteer.js — Puppeteer fallback scraper (Keyless)
// ============================================================

const puppeteer = require("puppeteer");

const SCRAPE_TIMEOUT = 10000;

async function fetchFromPuppeteer(keywords) {
  let browser;
  try {
    const query = encodeURIComponent(keywords.slice(0, 2).join(" "));
    const url = `https://www.reddit.com/search/?q=${query}&sort=new`;

    console.log("[Puppeteer] Launching headless browser...");
    
    browser = await puppeteer.launch({
      headless: "new",
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        '--window-size=1280x800'
      ],
    });

    const page = await browser.newPage();
    
    // Set user agent to avoid basic blocks
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36');
    
    // Block images/css for speed
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      if (req.resourceType() === 'image' || req.resourceType() === 'stylesheet' || req.resourceType() === 'font') {
        req.abort();
      } else {
        req.continue();
      }
    });

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: SCRAPE_TIMEOUT });
    
    // Wait a brief moment for dynamic content
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Extract data from the page
    const leads = await page.evaluate(() => {
      const results = [];
      // Reddit uses different custom elements depending on the UI version
      const posts = document.querySelectorAll('div[data-testid="post-container"], shreddit-post, article');
      
      const max = Math.min(posts.length, 5);
      
      for (let i = 0; i < max; i++) {
        const post = posts[i];
        
        let title = '';
        const titleEl = post.querySelector('h3, h1, [slot="title"]');
        if (titleEl) title = titleEl.innerText;

        let author = `reddit_user_${i}`;
        const authorEl = post.querySelector('[data-author], faceplate-tracker[noun="author"]');
        if (authorEl) {
           author = authorEl.getAttribute('data-author') || authorEl.innerText || author;
        }

        if (title.length > 5) {
          results.push({
            id: `puppeteer_${Date.now()}_${i}`,
            lead_name: author.replace(/^u\//, ''),
            platform: "Reddit (Puppeteer)",
            post_content: title.slice(0, 600),
            date: new Date().toISOString(),
            subreddit: "Reddit",
          });
        }
      }
      return results;
    });

    await browser.close();

    if (leads && leads.length > 0) {
      console.log(`[Puppeteer] Scraped ${leads.length} posts`);
      return { source: "puppeteer", leads };
    }
    return null;

  } catch (err) {
    console.warn("[Puppeteer] Failed:", err.message);
    if (browser) await browser.close().catch(()=>{});
    return null;
  }
}

module.exports = { fetchFromPuppeteer };
