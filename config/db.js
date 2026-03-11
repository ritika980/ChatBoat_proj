const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/chat-app');
    console.log(`[SUCCESS] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.log('[INFO] MongoDB disconnected. App will use temporary in-memory storage for now.');
    console.log('[DEBUG] Connection error:', error.message.substring(0, 60) + '...');
  }
};

module.exports = connectDB;
