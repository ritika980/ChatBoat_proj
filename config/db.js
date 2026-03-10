const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/chat-app');
    console.log(`[SUCCESS] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[ERROR] Connecting to MongoDB: ${error.message}`);
    // Don't exit immediately, let the server try to run or handle it
  }
};

module.exports = connectDB;
