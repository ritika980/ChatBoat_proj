const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  displayName: {
    type: String,
    trim: true,
  },
  photoURL: {
    type: String,
    trim: true,
  },
  firebaseUid: {
    type: String,
    required: true,
    unique: true,
  },
  lastLogin: {
    type: Date,
    default: Date.now,
  }
}, {
  timestamps: true
});

const User = mongoose.model('User', userSchema);

module.exports = User;
