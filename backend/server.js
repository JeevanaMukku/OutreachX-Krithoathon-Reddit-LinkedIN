// ============================================================
//  server.js — OutreachX Express Backend
// ============================================================

require("dotenv").config();
const express = require("express");
const cors = require("cors");

const { getRandomKeywords } = require("./keywords");
const { getLeads } = require("./reddit");
const { getTwitterLeads } = require("./twitter");
const { getLinkedInLeads } = require("./linkedin");
const { scoreAndSortLeads } = require("./scoring");
const { generateMessage } = require("./gemini");
const db = require("./db");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// ── Health Check ─────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "OutreachX backend running" });
});

// ── GET /api/leads ────────────────────────────────────────────
// Fetches leads from Reddit (or mock), scores, sorts, stores
app.get("/api/leads", async (req, res) => {
  try {
    const keywords = getRandomKeywords(6);
    console.log(`[Leads] Searching with keywords: ${keywords.join(", ")}`);

    // Fetch from all platforms concurrently
    const [redditData, twitterData, linkedinData] = await Promise.all([
      getLeads(keywords),
      getTwitterLeads(keywords),
      getLinkedInLeads(keywords)
    ]);

    // Combine all leads
    const rawLeads = [
       ...(redditData?.leads || []),
       ...(twitterData?.leads || []),
       ...(linkedinData?.leads || [])
    ];
    
    // Combine source string
    const source = [
       redditData?.source || "reddit-none", 
       twitterData?.source || "twitter-none",
       linkedinData?.source || "linkedin-none"
    ].join(" | ");

    const scoredLeads = scoreAndSortLeads(rawLeads, keywords);

    db.setLeads(scoredLeads);
    db.setSearchMeta(keywords, source);

    const board = db.getBoardState();

    res.json({
      success: true,
      source,
      keywords,
      board,
    });
  } catch (err) {
    console.error("[/api/leads] Error:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── GET /api/board ────────────────────────────────────────────
// Returns current board state without re-fetching
app.get("/api/board", (req, res) => {
  const board = db.getBoardState();
  const meta = db.getSearchMeta();
  res.json({ success: true, board, ...meta });
});

// ── POST /api/generate ────────────────────────────────────────
// Calls Gemini to generate or refine a message
app.post("/api/generate", async (req, res) => {
  const {
    lead_name,
    platform,
    post_content,
    keywords,
    instruction,
    existing_message,
  } = req.body;

  if (!lead_name || !post_content) {
    return res
      .status(400)
      .json({ success: false, error: "lead_name and post_content required" });
  }

  try {
    const result = await generateMessage({
      lead_name,
      platform: platform || "Reddit",
      post_content,
      keywords: keywords || [],
      instruction: instruction || "Write a professional outreach message",
      existing_message: existing_message || "",
    });

    res.json({ success: true, ...result });
  } catch (err) {
    console.error("[/api/generate] Error:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── POST /api/draft/:id ───────────────────────────────────────
// Moves a lead to Drafts
app.post("/api/draft/:id", (req, res) => {
  const { id } = req.params;
  const { message } = req.body;
  
  const moved = db.moveToDraft(id, message);

  if (!moved) {
    return res
      .status(404)
      .json({ success: false, error: "Lead not found or already moved" });
  }

  res.json({
    success: true,
    message: "Lead moved to Drafts",
    board: db.getBoardState(),
  });
});

// ── POST /api/send/:id ────────────────────────────────────────
// Simulates sending — moves lead to Contacted
app.post("/api/send/:id", (req, res) => {
  const { id } = req.params;
  const { message, approach } = req.body;
  
  if (!message) {
    return res.status(400).json({ success: false, error: "Cannot send an empty message" });
  }

  const moved = db.moveToContacted(id, message, approach);

  if (!moved) {
    return res
      .status(404)
      .json({ success: false, error: "Lead not found or already contacted" });
  }

  res.json({
    success: true,
    message: "Message sent successfully (simulated)",
    board: db.getBoardState(),
  });
});

// ── POST /api/dissolve/:id ────────────────────────────────────
// Permanently deletes a lead from all columns
app.post("/api/dissolve/:id", (req, res) => {
  const { id } = req.params;
  const deleted = db.deleteLead(id);

  if (!deleted) {
    return res
      .status(404)
      .json({ success: false, error: "Lead not found" });
  }

  res.json({
    success: true,
    message: "Lead dissolved successfully",
    board: db.getBoardState(),
  });
});

// ── GET /api/profile ──────────────────────────────────────────
// Returns user profile + analytics
app.get("/api/profile", (req, res) => {
  const stats = db.getStats();
  res.json({
    success: true,
    profile: {
      username: "Demo User",
      userId: "UX123",
      avatar: "DU",
    },
    stats,
  });
});

// ── Start ─────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 OutreachX backend running on http://localhost:${PORT}`);
  console.log(`   Gemini API key: ${process.env.GEMINI_API_KEY ? "✅ Set" : "⚠️  Not set (mock mode)"}\n`);
});
