// ============================================================
//  reddit.js — Lead fetcher with 4-source fallback chain
//  Priority: Reddit API → Apify → Selenium → Mock Data
// ============================================================

const fetch = require("node-fetch");
const { fetchFromApify } = require("./apify");
const { fetchFromSelenium } = require("./selenium");
const { fetchFromRSS } = require("./rss");
const { fetchFromPuppeteer } = require("./puppeteer");

const REDDIT_BASE = "https://www.reddit.com/search.json";
const TIMEOUT_MS = 3000;

// ── Mock Data ────────────────────────────────────────────────

function getMockLeads() {
  return [
    {
      id: "mock_001",
      lead_name: "techteacher42",
      platform: "Reddit",
      post_content:
        "I'm a high school teacher and we've been struggling with our current grading system. It's completely manual and takes hours every week. Looking for a better way to manage student grades and performance — any suggestions? We have about 600 students across multiple classes.",
      date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      subreddit: "Teachers",
    },
    {
      id: "mock_002",
      lead_name: "principalMike_edu",
      platform: "Reddit",
      post_content:
        "Our school is going through digital transformation and I need a school management system that can handle attendance, timetables, and exam management. We've tried a few SaaS tools but nothing sticks. Any recommendations for cloud-based school software that's easy for teachers to use?",
      date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      subreddit: "Education",
    },
    {
      id: "mock_003",
      lead_name: "collegeIT_admin",
      platform: "Reddit",
      post_content:
        "We're a mid-size university looking to upgrade from our legacy college ERP system. The current system doesn't support analytics — we can't track student performance trends or predict dropout risks. Has anyone implemented an AI-powered university management system? How was the rollout?",
      date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      subreddit: "HigherEducation",
    },
    {
      id: "mock_004",
      lead_name: "edtech_startup_founder",
      platform: "Reddit",
      post_content:
        "Building an edtech platform and looking for the best LMS to integrate with. Need something with good student analytics, adaptive learning features, and an API I can build on top of. Anyone using intelligent tutoring system solutions that work at scale?",
      date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
      subreddit: "EdTech",
    },
    {
      id: "mock_005",
      lead_name: "frustrated_dean_2024",
      platform: "Reddit",
      post_content:
        "Facing issues with our current academic management system — it's slow, the student portal is broken half the time, and teachers are complaining about the timetable software. We're a college of 2000 students. How do other institutions handle this? Looking for alternative to our current vendor.",
      date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      subreddit: "AcademicAdministration",
    },
    {
      id: "mock_006",
      lead_name: "smartschool_advocate",
      platform: "Reddit",
      post_content:
        "Has anyone tried AI tutors for personalized learning? We're piloting AI in education at our district and seeing good early results with adaptive learning for math. Looking for AI education tools that can scale across 10 schools. Any suggestions on how to improve student performance with AI?",
      date: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
      subreddit: "K12Educators",
    },
    {
      id: "mock_007",
      lead_name: "exam_coordinator_99",
      platform: "Reddit",
      post_content:
        "Struggling with exam automation in our university. We do 50,000 answer sheets per semester and correction is entirely manual. We need automatic grading software that can handle subjective answers, not just MCQs. Is AI grading reliable enough for official exams? Need to reduce teacher workload significantly.",
      date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      subreddit: "UniversityAdmin",
    },
    {
      id: "mock_008",
      lead_name: "remote_learning_director",
      platform: "Reddit",
      post_content:
        "Our hybrid learning system isn't working well post-pandemic. Students are disengaged, attendance is down in virtual classrooms, and we have no real student engagement tools. Looking for a learning platform that handles both in-person and remote students seamlessly. Budget is flexible for the right solution.",
      date: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
      subreddit: "RemoteEducation",
    },
    {
      id: "mock_009",
      lead_name: "data_driven_principal",
      platform: "Reddit",
      post_content:
        "How are other schools doing student analytics? We collect tons of data but have no way to make sense of it. Need a performance dashboard for students that teachers can actually use — not just raw data dumps. Interested in predictive student performance tools. Any recommendations?",
      date: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(),
      subreddit: "SchoolLeadership",
    },
    {
      id: "mock_010",
      lead_name: "campus_tech_coordinator",
      platform: "Reddit",
      post_content:
        "Our campus management software is 10 years old and it's showing. Crashes during exam season, no mobile support, and zero integration with our new digital classroom tools. We need campus automation that covers everything from faculty management to academic portal. What are schools using in 2024?",
      date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
      subreddit: "CampusTech",
    },
  ];
}

// ── Reddit API Fetcher ───────────────────────────────────────

async function fetchFromReddit(keywords) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  const allPosts = [];
  const seenIds = new Set();

  try {
    // Fetch for each keyword (max 2 keywords to keep response fast)
    const searchKeywords = keywords.slice(0, 2);

    for (const keyword of searchKeywords) {
      const url = `${REDDIT_BASE}?q=${encodeURIComponent(keyword)}&limit=5&sort=new&type=link`;

      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": "OutreachX/1.0 (lead generation research tool)",
        },
      });

      if (!response.ok) {
        throw new Error(`Reddit API error: ${response.status}`);
      }

      const data = await response.json();
      const posts = data?.data?.children || [];

      for (const post of posts) {
        const p = post.data;
        if (!seenIds.has(p.id) && p.author !== "[deleted]") {
          seenIds.add(p.id);
          allPosts.push({
            id: p.id,
            lead_name: p.author,
            platform: "Reddit",
            post_content: `${p.title}. ${p.selftext || ""}`.trim().slice(0, 800),
            date: new Date(p.created_utc * 1000).toISOString(),
            subreddit: p.subreddit,
          });
        }
      }
    }

    clearTimeout(timeoutId);

    // Return 5–8 posts max
    const result = allPosts.slice(0, 8);
    return result.length > 0 ? { source: "reddit", leads: result } : null;
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn("[Reddit] Fetch failed, using mock data:", err.message);
    return null;
  }
}

// ── Main export ──────────────────────────────────────────────

async function getLeads(keywords) {
  // ── Step 1: Reddit API (JSON) ───────────────────────────
  console.log("[Source 1] Trying Reddit API (JSON)...");
  const redditResult = await fetchFromReddit(keywords);
  if (redditResult && redditResult.leads.length > 0) {
    console.log(`[Source 1] ✅ Reddit JSON returned ${redditResult.leads.length} leads`);
    return { source: "reddit", leads: redditResult.leads };
  }

  // ── Step 2: Reddit RSS ──────────────────────────────────
  console.log("[Source 2] Trying Reddit RSS...");
  const rssResult = await fetchFromRSS(keywords);
  if (rssResult && rssResult.leads.length > 0) {
    console.log(`[Source 2] ✅ Reddit RSS returned ${rssResult.leads.length} leads`);
    return { source: "reddit-rss", leads: rssResult.leads };
  }

  // ── Step 3: Puppeteer ───────────────────────────────────
  console.log("[Source 3] Trying Puppeteer scraper...");
  const puppeteerResult = await fetchFromPuppeteer(keywords);
  if (puppeteerResult && puppeteerResult.leads.length > 0) {
    console.log(`[Source 3] ✅ Puppeteer returned ${puppeteerResult.leads.length} leads`);
    return { source: "puppeteer", leads: puppeteerResult.leads };
  }

  // ── Step 4: Apify ───────────────────────────────────────
  console.log("[Source 4] Trying Apify...");
  const apifyResult = await fetchFromApify(keywords);
  if (apifyResult && apifyResult.leads.length > 0) {
    console.log(`[Source 4] ✅ Apify returned ${apifyResult.leads.length} leads`);
    return { source: "apify", leads: apifyResult.leads };
  }

  // ── Step 5: Selenium ────────────────────────────────────
  console.log("[Source 5] Trying Selenium scraper...");
  const seleniumResult = await fetchFromSelenium(keywords);
  if (seleniumResult && seleniumResult.leads.length > 0) {
    console.log(`[Source 5] ✅ Selenium returned ${seleniumResult.leads.length} leads`);
    return { source: "selenium", leads: seleniumResult.leads };
  }

  // ── Step 6: Mock Data ───────────────────────────────────
  console.log("[Source 6] ✅ Using mock data (all other sources failed)");
  return { source: "mock", leads: getMockLeads() };
}

module.exports = { getLeads, getMockLeads };
