const mongoose = require('mongoose');

const ActivitySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: [
      'trade_buy', 
      'trade_sell', 
      'video_upload', 
      'video_like', 
      'comment', 
      'login', 
      'logout',
      'watchlist_add',
      'profile_update'
    ],
    required: true
  },
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  metadata: {
    symbol: String,
    quantity: Number,
    price: Number,
    videoId: mongoose.Schema.Types.ObjectId,
    postTitle: String
  },
  ipAddress: String,
  userAgent: String
}, {
  timestamps: true
});

ActivitySchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Activity', ActivitySchema);
