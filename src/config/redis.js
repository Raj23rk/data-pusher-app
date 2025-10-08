const Redis = require('redis');
const config = require('./config');

const redisClient = Redis.createClient({
  host: config.redis.host,
  port: config.redis.port,
});

redisClient.on('connect', () => console.log('Redis client connected'));
redisClient.on('error', (err) => console.error('Redis client error:', err));

// Connect to Redis when the module is imported
(async () => {
  await redisClient.connect();
})();

module.exports = redisClient;