const crypto = require('crypto');

// Generate timestamp in YYYYMMDDHHMMSS format
exports.getTimestamp = () => {
  const date = new Date();
  return (
    date.getFullYear() +
    ("0" + (date.getMonth() + 1)).slice(-2) +
    ("0" + date.getDate()).slice(-2) +
    ("0" + date.getHours()).slice(-2) +
    ("0" + date.getMinutes()).slice(-2) +
    ("0" + date.getSeconds()).slice(-2)
  );
};

// Generate M-Pesa password
exports.generatePassword = (shortCode, passKey, timestamp) => {
  return Buffer.from(shortCode + passKey + timestamp).toString('base64');
};

// Format phone number to 2547...
exports.formatPhoneNumber = (phone) => {
  let formatted = phone.toString().trim();
  
  if (formatted.startsWith('0')) {
    formatted = '254' + formatted.substring(1);
  } else if (formatted.startsWith('+254')) {
    formatted = formatted.substring(1);
  } else if (formatted.startsWith('254') === false) {
    formatted = '254' + formatted;
  }
  
  return formatted;
};

// Generate transaction reference
exports.generateTransactionRef = () => {
  return 'INV' + Date.now() + Math.random().toString(36).substring(2, 8).toUpperCase();
};
