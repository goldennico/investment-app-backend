const express = require('express');
const router = express.Router();
const mpesaConfig = require('../config/mpesaConfig');
const axios = require('axios');

async function generateAccessToken() {
  try {
    const auth = Buffer.from(`${mpesaConfig.consumerKey}:${mpesaConfig.consumerSecret}`).toString('base64');
    
    const response = await axios.get(`${mpesaConfig.baseURL}${mpesaConfig.endpoints.auth}`, {
      headers: {
        'Authorization': `Basic ${auth}`
      }
    });
    
    return response.data.access_token;
  } catch (error) {
    console.error('❌ M-Pesa token error:', error.response?.data || error.message);
    throw error;
  }
}

router.post('/stk-push', async (req, res) => {
  try {
    const { phone, amount, accountReference } = req.body;
    
    if (!mpesaConfig.validate()) {
      return res.status(500).json({ 
        error: 'M-Pesa configuration incomplete' 
      });
    }
    
    const accessToken = await generateAccessToken();
    
    const timestamp = new Date()
      .toISOString()
      .replace(/[^0-9]/g, '')
      .slice(0, -3);
    
    const password = Buffer.from(
      `${mpesaConfig.shortcode}${mpesaConfig.passkey}${timestamp}`
    ).toString('base64');
    
    const stkPayload = {
      BusinessShortCode: mpesaConfig.shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: mpesaConfig.transactionType,
      Amount: amount,
      PartyA: phone,
      PartyB: mpesaConfig.shortcode,
      PhoneNumber: phone,
      CallBackURL: mpesaConfig.callbackURL,
      AccountReference: accountReference,
      TransactionDesc: mpesaConfig.transactionDesc
    };
    
    const response = await axios.post(
      `${mpesaConfig.baseURL}${mpesaConfig.endpoints.stkPush}`,
      stkPayload,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('✅ STK Push initiated:', response.data);
    res.json(response.data);
    
  } catch (error) {
    console.error('❌ STK Push error:', error.response?.data || error.message);
    res.status(500).json({ 
      error: 'Failed to initiate STK Push',
      details: error.response?.data || error.message
    });
  }
});

router.post('/callback', (req, res) => {
  console.log('📞 M-Pesa Callback received:', JSON.stringify(req.body, null, 2));
  const callbackData = req.body;
  
  if (callbackData.Body.stkCallback.ResultCode === 0) {
    console.log('✅ Payment successful');
  } else {
    console.log('❌ Payment failed:', callbackData.Body.stkCallback.ResultDesc);
  }
  
  res.status(200).send('Callback received');
});

router.get('/test', async (req, res) => {
  try {
    if (!mpesaConfig.validate()) {
      return res.status(500).json({ 
        error: 'M-Pesa configuration incomplete' 
      });
    }
    
    const token = await generateAccessToken();
    
    res.json({
      status: 'success',
      environment: process.env.MPESA_ENVIRONMENT,
      baseURL: mpesaConfig.baseURL,
      tokenAvailable: !!token,
      message: 'M-Pesa configuration is working'
    });
    
  } catch (error) {
    res.status(500).json({
      status: 'error',
      error: error.response?.data || error.message
    });
  }
});

module.exports = router;
