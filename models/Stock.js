const mongoose = require('mongoose');

const stockSchema = new mongoose.Schema({
  symbol: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true
  },
  currentPrice: {
    type: Number,
    required: true
  },
  change: {
    type: String,
    default: '+0.0%'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Stock', stockSchema);
