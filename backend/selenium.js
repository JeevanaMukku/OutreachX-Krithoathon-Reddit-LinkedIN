// ============================================================
//  selenium.js — Lightweight Selenium fallback scraper
// ============================================================
//
//  Uses selenium-webdriver (headless Chrome) as a last-resort
//  fallback to scrape Reddit search results.
//
//  Constraints:
//   - No login required
//   - No scroll loops
//   - Max 3 posts
//   - Fails silently if Chrome/ChromeDriver not available
//
// ============================================================

let webdriver;
let By, until;

try {
  webdriver = require("selenium-webdriver");
  By = webdriver.By;
  until = webdriver.until;
} catch (_) {
  // selenium-webdriver not installed — skip gracefully
}

const SELENIUM_TIMEOUT = 8000;

/**
 * Attempts to scrape Reddit using a headless browser.
 * Returns null if Selenium is unavailable or scraping fails.
 */
async function fetchFromSelenium(keywords) {
  if (!webdriver) {
    console.log("[Selenium] selenium-webdriver not installed — skipping");
    return null;
  }

  const query = encodeURIComponent(keywords.slice(0, 2).join(" "));
  const url = `https://www.reddit.com/search/?q=${query}&sort=new`;

  console.log("[Selenium] Launching headless browser...");

  let driver;
  try {
    const chrome = require("selenium-webdriver/chrome");
    const options = new chrome.Options();
    options.addArguments(
      "--headless",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
      "--window-size=1280,800",
      "--user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36"
    );

    driver = await new webdriver.Builder()
      .forBrowser("chrome")
      .setChromeOptions(options)
      .build();

    await driver.manage().setTimeouts({ implicit: SELENIUM_TIMEOUT });

    await driver.get(url);

    // Wait for posts to load
    await driver.sleep(2500);

    // Find post elements — Reddit uses article or shreddit-post
    const postElements = await driver.findElements(
      By.css('div[data-testid="post-container"], shreddit-post, article')
    );

    const leads = [];
    const maxPosts = Math.min(postElements.length, 3);

    for (let i = 0; i < maxPosts; i++) {
      try {
        const el = postElements[i];
        const titleEl = await el.findElements(By.css("h3, h1, [slot='title']"));
        const title = titleEl.length > 0 ? await titleEl[0].getText() : "";

        const authorEl = await el.findElements(By.css("[data-author], faceplate-tracker[noun='author']"));
        const author = authorEl.length > 0
          ? (await authorEl[0].getAttribute("data-author") || await authorEl[0].getText() || `reddit_user_${i}`)
          : `reddit_user_${i}`;

        if (title.length > 5) {
          leads.push({
            id: `selenium_${Date.now()}_${i}`,
            lead_name: author.replace(/^u\//, ""),
            platform: "Reddit (Selenium)",
            post_content: title.slice(0, 600),
            date: new Date().toISOString(),
            subreddit: "Reddit",
          });
        }
      } catch (_) {
        // Skip this post silently
      }
    }

    await driver.quit();

    if (leads.length > 0) {
      console.log(`[Selenium] Scraped ${leads.length} posts`);
      return { source: "selenium", leads };
    }
    return null;
  } catch (err) {
    console.warn("[Selenium] Failed:", err.message);
    if (driver) {
      try { await driver.quit(); } catch (_) {}
    }
    return null;
  }
}

module.exports = { fetchFromSelenium };
