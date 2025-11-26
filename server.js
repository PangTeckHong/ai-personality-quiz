import "dotenv/config";
import express from "express";
import cors from "cors";
import { GoogleGenAI } from "@google/genai";   // correct import

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public")); // serve index.html

// --- Gemini client (new SDK) ---
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("❌ GEMINI_API_KEY is missing in .env");
  process.exit(1);
}
const ai = new GoogleGenAI({ apiKey });

function safeParseJson(text) {
  let cleaned = text.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  }
  return JSON.parse(cleaned);
}

app.post("/api/personality-eval", async (req, res) => {
  try {
    const { answers } = req.body;

    const prompt = `
You are a friendly personality coach.
Based on the user's quiz answers, generate a short personality profile.

Return ONLY valid JSON with this exact structure, no extra text:

{
  "title": "short personality label, e.g. 'Creative Explorer'",
  "description": "2-3 sentence explanation of their personality in a friendly tone.",
  "strengths": ["bullet strength 1", "strength 2", "strength 3"],
  "suggestions": ["practical suggestion 1", "suggestion 2", "suggestion 3"]
}

User answers:
${JSON.stringify(answers, null, 2)}
`;

    // --- Generate content using Gemini 2.0 Flash ---
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: prompt,
    });

    const text = response.text;     // plain text from model
    const json = safeParseJson(text);  // convert into real JSON

    res.json(json);

  } catch (err) {
    console.error("Gemini error:", err?.response || err?.message || err);
    res.status(500).json({ error: "Error talking to AI" });
  }
});

const PORT = 4000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
