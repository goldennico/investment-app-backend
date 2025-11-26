const express = require('express');
const mpesaConfig = require('./config/mpesaConfig');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true
}));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.get('/', (req, res) => {
  res.json({ 
    message: 'Investment App Backend is running!',
    version: '2.0',
    status: 'OK',
    features: ['Real-time stocks', 'Socket.io', 'M-Pesa integration']
  });
});
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/investment-app', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/stocks', require('./routes/stocks'));
app.use('/api/video-posts', require('./routes/videoPosts'));
app.use('/api/activities', require('./routes/activities'));
app.use('/api/mpesa', require('./routes/mpesa'));

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-user', (userId) => {
    socket.join(`user_${userId}`);
    console.log(`User ${userId} joined their room`);
  });

  socket.on('subscribe-stocks', (stockSymbols) => {
    stockSymbols.forEach(symbol => {
      socket.join(`stock_${symbol}`);
    });
  });

  socket.on('join-video', (videoId) => {
    socket.join(`video_${videoId}`);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const broadcastStockPrices = () => {
  const priceUpdates = [
    { symbol: 'AAPL', price: 182.63 + (Math.random() - 0.5) * 2, change: '+1.2%' },
    { symbol: 'GOOGL', price: 138.21 + (Math.random() - 0.5) * 2, change: '-0.8%' },
    { symbol: 'MSFT', price: 407.51 + (Math.random() - 0.5) * 2, change: '+2.1%' },
    { symbol: 'AMZN', price: 174.99 + (Math.random() - 0.5) * 2, change: '+0.5%' },
    { symbol: 'TSLA', price: 234.56 + (Math.random() - 0.5) * 2, change: '-1.3%' }
  ];

  priceUpdates.forEach(stock => {
    io.to(`stock_${stock.symbol}`).emit('stock-price-update', stock);
  });
};

setInterval(broadcastStockPrices, 5000);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Investment App Backend v2.0`);
  console.log(`🔗 Socket.io enabled for real-time features`);
console.log('🔧  M-Pesa disabled for now');
//if (!mpesaConfig.validate()) {
  //console.log('⚠️  M-Pesa credentials missing or invalid');
//} else {
  //console.log('✅ M-Pesa configuration ready');
//}
});

