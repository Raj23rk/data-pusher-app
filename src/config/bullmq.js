const { Queue, Worker } = require('bullmq');
const config = require('./index');
const redisClient = require('./redis'); // Using the ioredis client directly

const connection = {
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password,
};

// Queue for sending data to destinations
const dataForwardingQueue = new Queue('dataForwardingQueue', { connection });

console.log('BullMQ Queue initialized for dataForwardingQueue');

module.exports = { dataForwardingQueue, connection };