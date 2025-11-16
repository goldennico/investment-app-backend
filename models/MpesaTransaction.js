const mongoose = require('mongoose');

const MpesaTransactionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['deposit', 'withdrawal'],
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  phoneNumber: {
    type: String,
    required: true
  },
  transactionRef: {
    type: String,
    required: true,
    unique: true
  },
  merchantRequestID: String,
  checkoutRequestID: String,
  mpesaReceiptNumber: String,
  resultCode: Number,
  resultDesc: String,
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'cancelled'],
    default: 'pending'
  },
  callbackData: mongoose.Schema.Types.Mixed
}, {
  timestamps: true
});

// Index for better query performance
MpesaTransactionSchema.index({ userId: 1, createdAt: -1 });
MpesaTransactionSchema.index({ transactionRef: 1 });
MpesaTransactionSchema.index({ checkoutRequestID: 1 });

module.exports = mongoose.model('MpesaTransaction', MpesaTransactionSchema);
