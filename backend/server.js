// ============================================================
//  server.js — OutreachX Express Backend
// ============================================================

require("dotenv").config();
const express = require("express");
const cors = require("cors");

const { getRandomKeywords } = require("./keywords");
const { getLeads, queries: redditQueries } = require("./reddit");
const { scoreAndSortLeads } = require("./scoring");
const { generateMessage } = require("./gemini");
const { discoverLinkedInLeads } = require("./linkedin");
const db = require("./db");

const app = express();
const PORT = process.env.PORT || 3001;

console.log("API KEY:", process.env.GEMINI_API_KEY ? "FOUND" : "MISSING");

app.use(cors());
app.use(express.json());

// ── Health Check ─────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "OutreachX backend running" });
});

// ── GET /api/leads ────────────────────────────────────────────
// Fetches leads from Reddit, scores, sorts, stores
app.get("/api/leads", async (req, res) => {
  try {
    const keywords = getRandomKeywords(6);
    console.log(`[Leads] Searching with keywords: ${keywords.join(", ")}`);

    // 1. Fetch from Reddit
    const redditData = await getLeads();
    const redditLeads = redditData?.leads || [];

    // 2. Fetch from LinkedIn
    let linkedInLeads = [];
    try {
      const linkedInResult = await discoverLinkedInLeads(keywords.join(", "));
      linkedInLeads = linkedInResult.leads || [];
    } catch (lErr) {
      console.error("[LinkedIn] Unified fetch failed:", lErr.message);
    }

    const rawLeads = [...redditLeads, ...linkedInLeads];
    const scoredLeads = scoreAndSortLeads(rawLeads, keywords);

    db.setLeads(scoredLeads);
    db.setSearchMeta(keywords, "unified");

    const board = db.getBoardState();
    const sessionKeywords = keywords;

    res.json({
      success: true,
      source: "unified",
      keywords: keywords,
      board,
    });
  } catch (err) {
    console.error("[/api/leads] Error:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── LinkedIn Discovery ───────────────────────────────────────
app.post("/api/discover/linkedin", async (req, res) => {
  const { keywords } = req.body;
  if (!keywords) {
    return res.status(400).json({ error: "Keywords are required" });
  }

  try {
    const discoveryResult = await discoverLinkedInLeads(keywords);
    
    // Store in CRM DB
    db.setLeads(discoveryResult.leads);
    
    res.json({
      success: true,
      ...discoveryResult
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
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
    post_content,
    instruction,
    existing_message
  } = req.body;

  if (!lead_name || !post_content) {
    return res
      .status(400)
      .json({ success: false, error: "lead_name and post_content required" });
  }

  console.log("Generating/Refining email for:", lead_name);

  try {
    const result = await generateMessage({
      lead_name,
      post_content,
      instruction,
      existing_message
    });

    if (result.message.startsWith("AI ERROR:")) {
      return res.status(500).json({ 
        success: false, 
        error: result.message,
        message: result.message 
      });
    }

    res.json({
      success: true,
      message: result.message
    });
  } catch (err) {
    console.error("[/api/generate] Error:", err.message);
    res.status(500).json({ 
      success: false, 
      error: err.message,
      message: "API ERROR: " + err.message 
    });
  }
});

// ── POST /api/draft/:id ───────────────────────────────────────
// Moves a lead to Drafts
app.post("/api/draft/:id", (req, res) => {
  const { id } = req.params;
  const { message } = req.body;

  if (!message) {
    return res.status(400).json({
      success: false,
      error: "Message is required"
    });
  }

  console.log("Drafting message for:", id);

  const moved = db.moveToDraft(id, message);

  if (!moved) {
    return res.status(404).json({
      success: false,
      error: "Lead not found"
    });
  }

  res.json({
    success: true,
    message: "Saved to drafts",
    board: db.getBoardState()
  });
});

// ── POST /api/send/:id ────────────────────────────────────────
// Simulates sending — moves lead to Contacted
app.post("/api/send/:id", (req, res) => {
  const { id } = req.params;
  const { message } = req.body;

  if (!message) {
    return res.status(400).json({
      success: false,
      error: "Message is required to send"
    });
  }

  console.log("Sending message for:", id);

  const moved = db.moveToContacted(id, message);

  if (!moved) {
    return res.status(404).json({
      success: false,
      error: "Lead not found"
    });
  }

  res.json({
    success: true,
    message: "Message sent successfully",
    board: db.getBoardState()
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
