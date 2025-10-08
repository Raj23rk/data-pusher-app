    const rateLimit = require('express-rate-limit');
const config = require('../config/config');
const Account = require('../models/account.model'); // Mongoose Model

const incomingDataRateLimiter = rateLimit({
  windowMs: config.rateLimit.incomingData.windowMs,
  max: config.rateLimit.incomingData.max,
  message: {
    success: false,
    message: config.rateLimit.incomingData.message,
  },
  keyGenerator: async (req, res) => {
    const appSecretToken = req.header('CL-X-TOKEN');
    if (appSecretToken) {
      const account = await Account.findOne({ appSecretToken });
      if (account) {
        return account._id.toString(); // Rate limit per account ID
      }
    }
    return req.ip; // Fallback to IP if token is missing or invalid
  },
  handler: (req, res, next) => {
    res.status(429).json(incomingDataRateLimiter.message);
  },
});

module.exports = {
  incomingDataRateLimiter,
};