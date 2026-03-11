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

  // List of possible endpoints and models to try
  const configs = [
    { version: 'v1beta', model: 'gemini-2.0-flash' },    // Try latest 2.0
    { version: 'v1beta', model: 'gemini-1.5-flash' },  // Try original flash
    { version: 'v1', model: 'gemini-1.5-flash' },      // Try stable v1
    { version: 'v1beta', model: 'gemini-pro' },        // Try legacy pro
  ];

  let lastError = null;

  for (const config of configs) {
    try {
      console.log(`[Gemini] Attempting ${config.model} (${config.version})...`);
      
      const url = `https://generativelanguage.googleapis.com/${config.version}/models/${config.model}:generateContent?key=${apiKey}`;
      
      const response = await axios.post(url, {
        contents: [{ parts: [{ text: message }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1024,
        }
      }, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 15000,
      });

      const reply = response.data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (reply) {
        console.log(`[Gemini] Success using ${config.model} (${config.version})`);
        return reply.trim();
      }
    } catch (error) {
      lastError = error;
      const status = error.response?.status;
      const data = error.response?.data;
      
      console.error(`[Gemini] Error with ${config.model} (${config.version}): Status ${status}`);
      
      // If the key is specifically reported as LEAKED or unauthorized, stop trying others
      if (status === 403 && JSON.stringify(data).includes('leaked')) {
        return "[Security Error] Your Google AI API key was reported as leaked and has been DISABLED for your protection. You must regenerate a NEW key at https://aistudio.google.com/ and update your .env file.";
      }
      
      // Continue to next config if it's a 404 or other temporary error
      continue;
    }
  }

  // If we reach here, all attempts failed
  const status = lastError?.response?.status;
  const errData = lastError?.response?.data;

  if (status === 404) {
    console.error('[Gemini] All endpoints 404. Full response:', JSON.stringify(errData));
    return "[Error 404] The Gemini API endpoints are currently not responding to your key. This usually means the key is invalid, for a different project, or has no permissions for Generative AI. Please try a NEW key from https://aistudio.google.com/";
  }

  if (status === 429) {
    return "[Wait] Rate limit exceeded. Please wait a moment.";
  }

  return getSmartMockReply(message) + `\n\n[Note] Gemini request failed (${lastError?.message}). Check your .env key.`;
};

module.exports = { getChatReply };