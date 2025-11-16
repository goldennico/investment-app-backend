const mpesaConfig = {
  baseURL: process.env.MPESA_ENVIRONMENT === 'production' 
    ? 'https://api.safaricom.co.ke' 
    : 'https://sandbox.safaricom.co.ke',
  consumerKey: process.env.MPESA_CONSUMER_KEY,
  consumerSecret: process.env.MPESA_CONSUMER_SECRET,
  shortcode: process.env.MPESA_SHORTCODE,
  passkey: process.env.MPESA_PASSKEY,
  callbackURL: process.env.MPESA_CALLBACK_URL,
  endpoints: {
    auth: '/oauth/v1/generate',
    stkPush: '/mpesa/stkpush/v1/processrequest',
    registerURL: '/mpesa/c2b/v1/registerurl'
  },
  transactionType: 'CustomerPayBillOnline',
  accountReference: 'Investment App',
  transactionDesc: 'Investment Payment'
};

mpesaConfig.validate = function() {
  const required = ['consumerKey', 'consumerSecret', 'shortcode', 'passkey'];
  const missing = required.filter(field => !this[field]);
  
  if (missing.length > 0) {
    console.log('❌ Missing M-Pesa configuration:', missing.join(', '));
    return false;
  }
  
  console.log('✅ M-Pesa configuration loaded for:', this.baseURL);
  return true;
};

module.exports = mpesaConfig;
