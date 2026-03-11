const express = require('express');
const cors = require('cors');
require('dotenv').config();

const chatRoutes = require('./routes/chatRoutes');
const connectDB = require('./config/db.js');
const User = require('./models/User');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to Database
connectDB();

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'http://localhost:3003',
    'https://chatai-frontend-vt7p.vercel.app',
    'https://chatai-frontend-tkfx.vercel.app',
    /\.vercel\.app$/,
  ],
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/chat', chatRoutes);

// Auth Sync Route - Syncs Firebase user with MongoDB
app.post('/auth/sync', async (req, res) => {
  try {
    const { email, displayName, photoURL, uid } = req.body;

    if (!uid || !email) {
      return res.status(400).json({ error: 'UID and Email are required' });
    }

    // If MongoDB is disconnected, just skip sync and return success
    if (User.db.readyState !== 1) {
      console.log('[WARN] MongoDB not connected. Skipping user sync for:', email);
      return res.json({ message: 'User sync skipped (Offline Mode)', user: { email, displayName, photoURL, firebaseUid: uid } });
    }

    // Find user or create/update
    const user = await User.findOneAndUpdate(
      { firebaseUid: uid },
      {
        email,
        displayName,
        photoURL,
        lastLogin: new Date()
      },
      { upsert: true, new: true }
    );

    res.json({ message: 'User synced successfully', user });
  } catch (error) {
    console.error('Auth sync error:', error);
    res.status(500).json({ error: 'Failed to sync user' });
  }
});

app.get('/', (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  const hasValidKey = apiKey && apiKey.length > 20;
  res.json({
    status: 'running',
    message: 'NexusAI Chat API is running',
    mode: hasValidKey ? 'Google Gemini 1.5 Flash' : 'Smart Offline Mode',
    hasApiKey: hasValidKey,
    timestamp: new Date().toISOString(),
  });
});

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  const hasValidKey = apiKey && apiKey.length > 20;

  console.log('');
  console.log('--- ═══════════════════════════════════════');
  console.log(`   NexusAI Backend Server (Gemini)`);
  console.log('═══════════════════════════════════════════');
  console.log(`[SUCCESS] Server running on   : http://localhost:${PORT}`);
  console.log(`[API] Chat endpoint       : http://localhost:${PORT}/chat`);
  console.log(`[KEY] Gemini API Key      : ${hasValidKey ? 'Detected — using Gemini 2.5 Flash' : 'Not found — using offline mode'}`);
  console.log('═══════════════════════════════════════════');
  console.log('');

  if (!hasValidKey) {
    console.log('[INFO] To enable real AI responses:');
    console.log('   1. Open backend/.env');
    console.log('   2. Set: GEMINI_API_KEY=your-gemini-api-key');
    console.log('   3. Restart the backend server');
    console.log('');
  }
});

module.exports = app;

// ─── Process Error Handlers ──────────────────────────────────────────────────
process.on('uncaughtException', (err) => {
  console.error('CRITICAL ERROR: Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('CRITICAL ERROR: Unhandled Rejection at:', promise, 'reason:', reason);
});
