require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  apiPrefix: process.env.API_PREFIX || '/api/v1',
  jwt: {
    secret: process.env.JWT_SECRET || 'your_jwt_secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  rateLimit: {
    incomingData: {
      windowMs: 1 * 1000, // 1 second
      max: 5, // 5 requests per second
      message: 'Too many requests from this account, please try again after a second.',
    },
  },
  database: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/data_pusher_db',
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
  },
};