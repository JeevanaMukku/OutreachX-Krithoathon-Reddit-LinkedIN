// ============================================================
//  gemini.js — Google Gemini API integration (RECOVERED)
// ============================================================

const { GoogleGenerativeAI } = require("@google/generative-ai");

/**
 * Generates an outreach message using the Gemini API.
 * Updated to use gemini-2.0-flash (v1 stable) for environment compatibility.
 */
async function generateMessage({ lead_name, post_content, instruction, existing_message }) {
  console.log(`[AI] Mode: ${existing_message ? 'Refinement' : 'Initial'} | Instruction: ${instruction}`);
  
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  
  try {
    const model = genAI.getGenerativeModel(
      { model: "gemini-2.0-flash" },
      { apiVersion: "v1" }
    );

    let prompt;

    // Use refinement if we have an existing message OR a non-default instruction
    const isDefault = !instruction || instruction === 'Write a professional outreach message';
    
    if (existing_message && !isDefault) {
      // ── REFINEMENT MODE ──────────────────────────────────────
      console.log(`[AI] Refining existing message of length ${existing_message.length}`);
      prompt = `
You are a professional email editor.

EXISTING EMAIL:
"""
${existing_message}
"""

INSTRUCTION:
"${instruction}"

RULES:
- Modify the existing email EXACTLY according to the instruction.
- If instruction is "shorten" → reduce length significantly.
- If "make it formal" → use a professional, polished tone.
- If "make it casual" → use a friendly, conversational tone.
- If "make it persuasive" → add urgency and highlight benefits.
- Ensure the email still starts with "Hi ${lead_name}" and ends with "Outreach AI Team".
- Return ONLY the modified email.
`;
    } else {
      // ── INITIAL GENERATION MODE ─────────────────────────────
      prompt = `
Write a unique outreach email based on this Reddit post:

"${post_content}"

TEMPLATE:
Hi ${lead_name}

[Your personalized content addressing the specific problems mentioned in the post]

Outreach AI Team

RULES:
- Start with "Hi ${lead_name}"
- Identify and mention the SPECIFIC operational issues in the post
- Keep it human and natural
- End with "Outreach AI Team"
- Return ONLY the email text.
`;
    }

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    if (!text) {
      throw new Error("AI returned an empty response.");
    }

    console.log("✅ AI OUTPUT (Recovered):", text.slice(0, 50) + "...");

    return { message: text.trim() };

  } catch (err) {
    console.error("❌ GEMINI ERROR:", err.message);

    // ── SMART FALLBACK ──
    if (err.message.includes("429") || err.message.includes("quota")) {
      console.log("⚠️ Using Smart Fallback due to Quota Limit...");
      const fallback = generateFallbackMessage(lead_name, post_content, instruction, existing_message);
      return { 
        message: fallback,
        isFallback: true,
        error: "Quota exceeded. Using personalized fallback."
      };
    }

    return {
      message: "AI ERROR: " + err.message
    };
  }
}

/**
 * Generates a non-AI fallback message based on post content context.
 */
function generateFallbackMessage(name, content, instruction = '', existing = '') {
  if (existing && instruction) {
    let modified = existing;
    const lowerInst = instruction.toLowerCase();
    
    if (lowerInst.includes('shorten')) {
      // Basic shortening: take first 2 sentences and add signature
      const sentences = existing.split(/[.!?]/);
      modified = sentences.slice(0, 2).join('.') + ".\n\nOutreach AI Team";
    } else if (lowerInst.includes('formal')) {
      modified = existing.replace(/Hi|Hey/g, "Dear").replace(/wanted to/g, "am writing to").replace(/quick chat/g, "brief discussion");
    } else if (lowerInst.includes('casual')) {
      modified = existing.replace(/Hi|Dear/g, "Hey").replace(/wanted to/g, "just thought I'd").replace(/chat/g, "sync");
    } else if (lowerInst.includes('persuasive')) {
      modified = existing + "\n\nThis could significantly streamline your workflow starting next week.";
    }
    return modified;
  }

  const clean = content.toLowerCase();
  let focus = "your recent post";
  
  if (clean.includes("grading")) focus = "your points about grading workload";
  else if (clean.includes("attendance")) focus = "your struggle with attendance tracking";
  else if (clean.includes("student")) focus = "the student management issues you mentioned";
  else if (clean.includes("software") || clean.includes("system")) focus = "the system limitations you're facing";

  return `Hi ${name}

I read ${focus} and wanted to reach out. It sounds like a frustrating challenge to deal with manually.

We've been working on a solution specifically designed to automate these kinds of educational administrative tasks so you can focus back on teaching.

I'd love to share how we handle this differently if you're open to a quick chat?

Outreach AI Team`;
}

module.exports = { generateMessage };