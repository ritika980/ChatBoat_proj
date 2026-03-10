const axios = require('axios');

// ─── Smart offline responses (fallback) ───────────────────────────────────────
const getSmartMockReply = (message) => {
  const msg = message.toLowerCase().trim();

  if (msg.match(/^(hi|hello|hey|howdy|greetings)/))
    return "Hello! I'm NexusAI, powered by Google Gemini. How can I help you today?";

  if (msg.includes('how are you'))
    return "I'm doing great, thanks for asking! I'm connected and ready to help. What's on your mind?";

  if (msg.includes('your name') || msg.includes('who are you'))
    return "I'm **NexusAI** -- an intelligent assistant powered by Google's Gemini AI! I can help with coding, writing, math, and much more.";

  if (msg.includes('joke')) {
    const jokes = [
      "Why do programmers prefer dark mode? Because light attracts bugs!",
      "Why was the JavaScript developer sad? Because he didn't know how to Express himself!",
      "What's a computer's favorite snack? Microchips!",
      "How many programmers does it take to change a light bulb? None -- that's a hardware problem!",
    ];
    return jokes[Math.floor(Math.random() * jokes.length)];
  }

  const defaults = [
    `That's an interesting question! I'm currently running in offline mode. To unlock full Gemini-powered answers, make sure your Gemini API key is valid in \`backend/.env\`.\n\nIn the meantime, feel free to chat!`,
    `Great question! I'm operating in offline mode right now.`,
  ];
  return defaults[Math.floor(Math.random() * defaults.length)];
};

// ─── Main Gemini API Function ──────────────────────────────────────────────────
const getChatReply = async (message) => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey.length < 20) {
    console.log('[Gemini] No valid API key detected — using smart mock responses.');
    return getSmartMockReply(message);
  }

  try {
    console.log(`[Gemini] Preparing request for model: gemini-1.5-flash`);

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        contents: [
          {
            parts: [{ text: message }]
          }
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1024,
        }
      },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 20000, // Reduced timeout to 20s
      }
    );

    console.log('[Gemini] Request completed.');

    // Extracting text from Gemini response
    const reply = response.data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!reply) {
      console.error('[Gemini] Empty response format:', JSON.stringify(response.data));
      return "I received an empty response from Gemini. Please try again.";
    }

    console.log('[Gemini] Successfully retrieved reply.');
    return reply.trim();
  } catch (error) {
    const status = error.response?.status;
    const errData = error.response?.data;

    console.error('[Gemini] Error:', JSON.stringify(errData) || error.message);

    if (status === 404) {
      return "[Error 404] The Gemini model was not found at this endpoint. This usually happens if the API key is invalid or for a different project. Please get a NEW key at https://aistudio.google.com/ and update your .env file.";
    }

    if (status === 400) {
      return "[Error] The request was invalid. Please try a different message.";
    }

    if (status === 401 || status === 403) {
      if (errData?.error?.message?.includes('leaked')) {
        return "[Security Error] Your Gemini API key has been reported as leaked and disabled by Google. Please generate a NEW key at https://aistudio.google.com/ and update your .env file.";
      }
      return getSmartMockReply(message) + '\n\n[Warning] Your Gemini API key is invalid or unauthorized.';
    }

    if (status === 429) {
      return "[Wait] Rate limit exceeded for Gemini API. Please try again in a moment.";
    }

    if (status >= 500) {
      return "[System Error] Gemini AI is experiencing temporary issues. Please try again later.";
    }

    // Generic fallback
    return getSmartMockReply(message) + `\n\n[Note] *Gemini request failed (${error.message}). Running in offline mode.*`;
  }
};

module.exports = { getChatReply };