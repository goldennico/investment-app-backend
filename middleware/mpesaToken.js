const axios = require('axios');

const generateMpesaToken = async (req, res, next) => {
  try {
    const consumerKey = process.env.MPESA_CONSUMER_KEY;
    const consumerSecret = process.env.MPESA_CONSUMER_SECRET;
    
    if (!consumerKey || !consumerSecret) {
      return res.status(500).json({
        success: false,
        message: 'M-Pesa credentials not configured'
      });
    }

    const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
    
    const response = await axios.get(
      'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
      {
        headers: {
          Authorization: `Basic ${auth}`,
        },
      }
    );

    req.mpesaAccessToken = response.data.access_token;
    next();
  } catch (error) {
    console.error('M-Pesa token generation error:', error.response?.data || error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate M-Pesa access token'
    });
  }
};

module.exports = generateMpesaToken;
