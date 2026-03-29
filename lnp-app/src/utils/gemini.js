// Legacy — kept as fallback. Primary AI is now ai.js (Grok)
// API key moved to .env (EXPO_PUBLIC_GEMINI_API_KEY)
const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || '';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`;

let conversationHistory = [];

export function resetConversation() {
  conversationHistory = [];
}

export function setBird() {}

export async function chatWithPingu(userMessage) {
  conversationHistory.push({ role: 'user', parts: [{ text: userMessage }] });
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: conversationHistory,
        generationConfig: { temperature: 1.0, maxOutputTokens: 100 },
      }),
    });
    const data = await res.json();
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Bird brain moment. Hold on.";
    conversationHistory.push({ role: 'model', parts: [{ text: reply }] });
    return reply;
  } catch (e) {
    return "Network hiccup. Still here though.";
  }
}

export async function getPinguGreeting(hr) {
  resetConversation();
  return chatWithPingu(`Heart rate: ${hr} BPM. Say something.`);
}
