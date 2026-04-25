// ============================================================
//  linkedin.js — Keyword-based LinkedIn lead discovery via Zenserp/SerpAPI
// ============================================================

const fetch = require('node-fetch');

/**
 * Perform keyword-based LinkedIn lead discovery using Zenserp (or SerpAPI).
 * Based on the API key format, we detect which service to use.
 */
async function discoverLinkedInLeads(keywords) {
  const apiKey = process.env.SERPAPI_API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing from environment variables.");
  }

  // 1. KEYWORD-BASED SEARCH GENERATION
  const query = `site:linkedin.com/in OR site:linkedin.com/company "${keywords}"`;
  
  console.log(`[LinkedIn] Searching for: ${query}`);

  // 2. DETECTION & EXECUTION
  // Zenserp keys are usually UUIDs (like the one provided), SerpAPI are hex strings.
  let url;
  const isZenserp = apiKey.includes("-"); // Basic UUID detection
  
  if (isZenserp) {
    console.log("[LinkedIn] Using Zenserp Engine...");
    url = `https://app.zenserp.com/api/v2/search?q=${encodeURIComponent(query)}&apikey=${apiKey}&device=desktop&location=United%20States`;
  } else {
    console.log("[LinkedIn] Using SerpAPI Engine...");
    url = `https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(query)}&api_key=${apiKey}`;
  }

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
      throw new Error(`Search Error: ${data.error}`);
    }

    // Organic results are usually in 'organic' for Zenserp and 'organic_results' for SerpAPI
    const rawResults = data.organic || data.organic_results || [];
    
    // 3. RESULT FILTERING LOGIC
    let filteredCount = 0;
    let rejectedCount = 0;

    const leads = rawResults
      .filter(item => {
        const link = item.url || item.link || "";
        const isLinkedIn = link.includes("linkedin.com/in/") || link.includes("linkedin.com/company/");
        const isJob = link.includes("/jobs/") || (item.title && item.title.toLowerCase().includes("job"));
        
        if (isLinkedIn && !isJob) {
          filteredCount++;
          return true;
        }
        rejectedCount++;
        return false;
      })
      .map(item => {
        // 4. RELEVANCE SCORING SYSTEM
        const score = calculateRelevanceScore(item, keywords);
        const link = item.url || item.link;
        
        // Extract basic info
        const nameAndRole = extractNameAndRole(item.title);

        return {
          id: link,
          lead_name: nameAndRole.name,
          role: nameAndRole.role,
          company: extractCompany(item.description || item.snippet || "", item.title),
          linkedin_url: link,
          post_content: item.description || item.snippet || "",
          score: score,
          platform: "LinkedIn",
          status: "new",
          date: new Date().toISOString()
        };
      })
      .sort((a, b) => b.score - a.score);

    return {
      leads: leads.slice(0, 10),
      meta: {
        total_results: rawResults.length,
        filtered_results: filteredCount,
        rejected_results: rejectedCount
      }
    };

  } catch (err) {
    console.error("[LinkedIn] Discovery failed:", err.message);
    throw err;
  }
}

function calculateRelevanceScore(item, keywords) {
  let score = 0;
  const text = (item.title + " " + (item.description || item.snippet || "")).toLowerCase();
  const kwString = Array.isArray(keywords) ? keywords.join(" ") : keywords;
  const lowerKeywords = kwString.toLowerCase();

  if (text.includes(lowerKeywords)) score += 30;

  const roles = ["founder", "ceo", "director", "head", "president", "principal"];
  if (roles.some(r => text.includes(r))) score += 20;

  const industries = ["fintech", "saas", "ai", "tech", "software", "marketing", "education", "edtech"];
  if (industries.some(ind => lowerKeywords.includes(ind) && text.includes(ind))) score += 20;

  const locations = ["india", "hyderabad", "bangalore", "mumbai", "delhi", "usa", "uk"];
  if (locations.some(loc => lowerKeywords.includes(loc) && text.includes(loc))) score += 10;

  if (lowerKeywords.includes("fintech") && text.includes("construction")) score -= 30;
  
  const link = item.url || item.link || "";
  if (link.includes("/jobs/") || text.includes("hiring")) score -= 50;

  return Math.min(Math.max(score, 0), 100);
}

function extractNameAndRole(title) {
  if (!title) return { name: "Unknown", role: "Professional" };
  const parts = title.split(/[|\-]/).map(p => p.trim());
  return {
    name: parts[0] || "Unknown",
    role: parts[1] || "Professional"
  };
}

function extractCompany(snippet, title) {
  const parts = title.split(/[|\-]/).map(p => p.trim());
  return parts[2] || "LinkedIn Profile";
}

module.exports = { discoverLinkedInLeads };
