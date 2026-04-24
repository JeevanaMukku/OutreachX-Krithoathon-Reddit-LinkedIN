// ============================================================
//  gemini.js — Google Gemini API integration
// ============================================================

const fetch = require("node-fetch");

const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

/**
 * Generates an outreach message using the Gemini API.
 *
 * @param {Object} params
 * @param {string} params.lead_name
 * @param {string} params.platform
 * @param {string} params.post_content
 * @param {string[]} params.keywords
 * @param {string} params.instruction — e.g. "Make it more formal"
 * @param {string} params.existing_message — for refinement
 * @returns {Object} { message, why_this_lead, approach }
 */
async function generateMessage({
  lead_name,
  platform,
  post_content,
  keywords,
  instruction = "Write a professional outreach message",
  existing_message = "",
}) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    console.warn("[Gemini] No API key found — returning mock response");
    return getMockGeneratedMessage(lead_name, instruction);
  }

  const refinementContext = existing_message
    ? `\n\nExisting message to refine:\n"${existing_message}"\n\nInstruction: ${instruction}`
    : `\n\nInstruction: ${instruction}`;

  const prompt = `You are an AI sales assistant for Campus Cortex AI.

Campus Cortex AI is an intelligent education platform with the following features:
- AI Brain: Deep learning analysis of student performance patterns
- Voice AI Tutor: 24/7 personalized voice-based tutoring for students
- Predictive Analytics: Early warning system for student dropout and performance dips

Your task is to write a personalized outreach message to a potential lead found on ${platform}.

Lead Name: ${lead_name}
Platform: ${platform}
Post Content: ${post_content}
Matched Keywords: ${keywords.join(", ")}
${refinementContext}

Respond ONLY with valid JSON in this exact format:
{
  "message": "Your personalized outreach message here (2-4 paragraphs, friendly yet professional)",
  "why_this_lead": [
    "Reason 1 why this is a good lead",
    "Reason 2 why this is a good lead",
    "Reason 3 why this is a good lead"
  ],
  "approach": {
    "pain_point": "The specific pain point this lead is experiencing",
    "pitch": "How Campus Cortex AI solves this specific pain point",
    "tone": "The recommended tone for this outreach (e.g., empathetic, professional, enthusiastic)"
  }
}

Do not include any text outside the JSON object.`;

  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1024,
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API error ${response.status}: ${errText}`);
    }

    const data = await response.json();
    const rawText =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

    // Strip markdown code fences if present
    const cleaned = rawText
      .replace(/```json\s*/gi, "")
      .replace(/```\s*/g, "")
      .trim();

    const parsed = JSON.parse(cleaned);
    return parsed;
  } catch (err) {
    console.error("[Gemini] Error:", err.message);
    return getMockGeneratedMessage(lead_name, instruction);
  }
}

// ── Mock fallback when no API key ───────────────────────────

function getMockGeneratedMessage(leadName, instruction = "") {
  const toneMap = {
    "Make it more formal": "formal",
    "Make it more casual": "casual",
    "Shorten message": "concise",
    "Make it more persuasive": "persuasive",
    "Simplify language": "simple",
  };

  const tone = toneMap[instruction] || "professional";

  const messages = {
    formal: `Dear ${leadName},\n\nI hope this message finds you well. I am reaching out on behalf of Campus Cortex AI, an intelligent education platform designed to address the challenges modern educational institutions face.\n\nHaving reviewed your recent post, it is evident that your institution could significantly benefit from our AI Brain, which provides deep learning analysis of student performance, our Voice AI Tutor offering 24/7 personalized support, and our Predictive Analytics system for early intervention.\n\nI would welcome the opportunity to schedule a brief demonstration at your earliest convenience.\n\nBest regards,\nCampus Cortex AI Team`,

    casual: `Hey ${leadName}! 👋\n\nSaw your post and thought Campus Cortex AI might be exactly what you're looking for. We help schools and colleges with AI-powered tools — think AI tutoring, smart grade analytics, and predicting which students need help before it's too late.\n\nHappy to give you a quick demo — no strings attached! What do you think?\n\nCheers,\nCampus Cortex AI`,

    concise: `Hi ${leadName},\n\nCampus Cortex AI can solve your challenge with AI Brain analytics, a Voice AI Tutor, and Predictive Analytics to catch struggling students early.\n\nInterested in a 15-min demo?\n\nBest,\nCampus Cortex AI Team`,

    persuasive: `Hi ${leadName},\n\nWhat if you could reduce teacher workload by 40% while simultaneously improving student outcomes? Campus Cortex AI is already helping institutions like yours do exactly that.\n\nOur AI Brain analyzes student performance patterns in real time, our Voice AI Tutor provides 24/7 personalized support, and our Predictive Analytics system flags at-risk students before they fall behind.\n\nInstitutions using Campus Cortex AI have seen a 35% improvement in student performance within the first semester. Can we show you how?\n\nLet's connect — this could transform your institution.\n\nBest,\nCampus Cortex AI Team`,

    simple: `Hi ${leadName},\n\nI saw your post and wanted to share something that might help. Campus Cortex AI is a tool for schools and colleges that:\n• Tracks how students are doing with AI\n• Gives students a voice tutor anytime\n• Warns teachers when a student is struggling\n\nWould love to show you how it works. Can we chat?\n\nThanks,\nCampus Cortex AI Team`,

    professional: `Hi ${leadName},\n\nI came across your post and wanted to reach out — it sounds like you're dealing with challenges that Campus Cortex AI was built to solve.\n\nWe're an AI-powered education platform offering three core capabilities: our AI Brain for deep student performance analysis, a Voice AI Tutor that gives students 24/7 personalized learning support, and Predictive Analytics that identifies struggling students before they fall too far behind.\n\nMany institutions similar to yours have seen meaningful improvements in both teacher efficiency and student outcomes within the first few months.\n\nWould you be open to a quick 20-minute demo to see if it's a good fit?\n\nBest regards,\nCampus Cortex AI Team`,
  };

  return {
    message: messages[tone] || messages.professional,
    why_this_lead: [
      "Post indicates active search for an education management solution",
      "Expressed pain points align directly with Campus Cortex AI's core features",
      "High engagement with the topic suggests genuine decision-making authority",
    ],
    approach: {
      pain_point:
        "Manual, time-consuming processes that reduce teacher effectiveness and student outcomes",
      pitch:
        "Campus Cortex AI automates grading, tracking, and tutoring — freeing teachers and improving student performance with AI",
      tone: tone.charAt(0).toUpperCase() + tone.slice(1),
    },
  };
}

module.exports = { generateMessage };
