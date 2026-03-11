const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/chat-app');
    console.log(`[SUCCESS] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[ERROR] MongoDB Connection: ${error.message}`);
    if (error.message.includes('IP')) {
        console.log('[TIP] To solve this: Log in to MongoDB Atlas -> Network Access -> Add IP Address -> "Allow Access from Anywhere" (0.0.0.0/0).');
    }
  }
};

module.exports = connectDB;
