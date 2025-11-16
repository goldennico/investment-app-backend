const express = require('express');
const router = express.Router();
const Stock = require('../models/Stock');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const auth = require('../middleware/auth');

// Initialize sample stocks
const initializeStocks = async () => {
  try {
    const stocks = [
      { symbol: 'AAPL', name: 'Apple Inc.', currentPrice: 182.63, change: '+1.2%' },
      { symbol: 'GOOGL', name: 'Alphabet Inc.', currentPrice: 138.21, change: '-0.8%' },
      { symbol: 'MSFT', name: 'Microsoft Corp.', currentPrice: 407.51, change: '+2.1%' },
      { symbol: 'AMZN', name: 'Amazon.com Inc.', currentPrice: 174.99, change: '+0.5%' },
      { symbol: 'TSLA', name: 'Tesla Inc.', currentPrice: 234.56, change: '-1.3%' },
      { symbol: 'META', name: 'Meta Platforms', currentPrice: 468.32, change: '+3.2%' },
      { symbol: 'NVDA', name: 'NVIDIA Corp.', currentPrice: 118.11, change: '+5.1%' },
      { symbol: 'NFLX', name: 'Netflix Inc.', currentPrice: 585.41, change: '-0.2%' }
    ];

    for (let stockData of stocks) {
      await Stock.findOneAndUpdate(
        { symbol: stockData.symbol },
        stockData,
        { upsert: true, new: true }
      );
    }
    console.log('✅ Sample stocks initialized');
  } catch (error) {
    console.error('Error initializing stocks:', error);
  }
};

// Get all stocks
router.get('/', async (req, res) => {
  try {
    const stocks = await Stock.find().select('symbol name currentPrice change');

    // Initialize stocks if empty
    if (stocks.length === 0) {
      await initializeStocks();
      const updatedStocks = await Stock.find().select('symbol name currentPrice change');
      return res.json(updatedStocks);
    }

    res.json(stocks);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching stocks', error: error.message });
  }
});

// Execute trade
router.post('/trade', auth, async (req, res) => {
  try {
    const { symbol, action, quantity } = req.body;
    const userId = req.user.id;

    // Validate input
    if (!symbol || !action || !quantity) {
      return res.status(400).json({ message: 'Symbol, action, and quantity are required' });
    }

    if (action !== 'buy' && action !== 'sell') {
      return res.status(400).json({ message: 'Action must be either "buy" or "sell"' });
    }

    if (quantity < 1) {
      return res.status(400).json({ message: 'Quantity must be at least 1' });
    }

    // Get stock
    const stock = await Stock.findOne({ symbol: symbol.toUpperCase() });
    if (!stock) {
      return res.status(404).json({ message: 'Stock not found' });
    }

    // Get user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const totalAmount = stock.currentPrice * quantity;

    // Check funds for buy
    if (action === 'buy' && user.balance < totalAmount) {
      return res.status(400).json({
        message: `Insufficient funds. Need $${totalAmount.toFixed(2)}, but only have $${user.balance.toFixed(2)}`
      });
    }

    // Check shares for sell
    if (action === 'sell') {
      const userTransactions = await Transaction.aggregate([
        { $match: { userId: user._id, stockSymbol: symbol } },
        {
          $group: {
            _id: '$stockSymbol',
            totalShares: {
              $sum: {
                $cond: [{ $eq: ['$action', 'buy'] }, '$quantity', { $multiply: ['$quantity', -1] }]
              }
            }
          }
        }
      ]);

      const currentShares = userTransactions.length > 0 ? userTransactions[0].totalShares : 0;
      if (currentShares < quantity) {
        return res.status(400).json({
          message: `Insufficient shares. You only have ${currentShares} shares of ${symbol}`
        });
      }
    }

    // Update balance
    const newBalance = action === 'buy'
      ? user.balance - totalAmount
      : user.balance + totalAmount;

    await User.findByIdAndUpdate(userId, { balance: newBalance });

    // Create transaction
    const transaction = new Transaction({
      userId,
      stockSymbol: symbol,
      action,
      quantity,
      price: stock.currentPrice,
      totalAmount
    });

    await transaction.save();

    res.json({
      message: `${action === 'buy' ? 'Buy' : 'Sell'} order executed successfully`,
      transaction: transaction,
      newBalance: newBalance
    });

  } catch (error) {
    console.error('Trade execution error:', error);
    res.status(500).json({ message: 'Trade execution failed', error: error.message });
  }
});

// Get user transactions
router.get('/transactions/me', auth, async (req, res) => {
  try {
    const transactions = await Transaction.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching transactions', error: error.message });
  }
});

// Calculate portfolio totals
const calculatePortfolioTotals = (holdings) => {
  return holdings.reduce((totals, holding) => {
    totals.totalInvested += holding.totalInvested;
    totals.currentValue += holding.currentValue;
    totals.totalProfitLoss += holding.profitLoss;
    return totals;
  }, { totalInvested: 0, currentValue: 0, totalProfitLoss: 0 });
};

// Get user portfolio
router.get('/portfolio/me', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    const portfolio = await Transaction.aggregate([
      { $match: { userId: userId, status: 'completed' } },
      {
        $group: {
          _id: '$stockSymbol',
          totalShares: {
            $sum: {
              $cond: [{ $eq: ['$action', 'buy'] }, '$quantity', { $multiply: ['$quantity', -1] }]
            }
          },
          totalInvested: {
            $sum: {
              $cond: [{ $eq: ['$action', 'buy'] }, '$totalAmount', { $multiply: ['$totalAmount', -1] }]
            }
          }
        }
      },
      { $match: { totalShares: { $gt: 0 } } }
    ]);

    // Get current prices and calculate values
    const holdings = await Promise.all(
      portfolio.map(async (item) => {
        const stock = await Stock.findOne({ symbol: item._id });
        const currentPrice = stock ? stock.currentPrice : 0;
        const currentValue = item.totalShares * currentPrice;
        const profitLoss = currentValue - item.totalInvested;
        const profitLossPercent = item.totalInvested > 0 ? (profitLoss / item.totalInvested) * 100 : 0;

        return {
          symbol: item._id,
          shares: item.totalShares,
          averagePrice: item.totalInvested / item.totalShares,
          currentPrice: currentPrice,
          totalInvested: item.totalInvested,
          currentValue: currentValue,
          profitLoss: profitLoss,
          profitLossPercent: profitLossPercent
        };
      })
    );

    // Calculate totals
    const totals = calculatePortfolioTotals(holdings);

    res.json({
      success: true,
      data: {
        holdings: holdings,
        totals: totals
      }
    });
  } catch (error) {
    console.error('Get portfolio error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching portfolio',
      error: error.message
    });
  }
});

module.exports = router;
