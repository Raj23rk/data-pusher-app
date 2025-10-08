// services/queue.service.js
import Queue from 'bull';
import dotenv from 'dotenv';
import Destination from '../models/destination.model.js';
import Log from '../models/log.model.js';
import axios from 'axios';

dotenv.config();

// Create Bull queue
export const dataQueue = new Queue('dataQueue', {
  redis: { host: process.env.REDIS_HOST, port: process.env.REDIS_PORT },
});

// Add job to queue
export const enqueueData = async ({ event_id, account_id, received_data }) => {
  await dataQueue.add('forwardData', { event_id, account_id, received_data });
};

// Worker processor
dataQueue.process('forwardData', async (job) => {
  const { event_id, account_id, received_data } = job.data;
  const destinations = await Destination.find({ account_id });

  for (const dest of destinations) {
    const startTime = new Date();
    try {
      // Prepare headers
      const headers = {};
      if (dest.headers) {
        for (const [k, v] of Object.entries(Object.fromEntries(dest.headers))) {
          headers[k] = v;
        }
      }

      await axios({
        method: dest.method || 'POST',
        url: dest.url,
        data: received_data,
        headers,
      });

      await Log.create({
        event_id,
        account_id,
        destination_id: dest._id,
        received_timestamp: startTime,
        processed_timestamp: new Date(),
        received_data,
        status: 'success',
      });
    } catch (err) {
      console.error(`Error sending to ${dest.url}:`, err.message || err);
      await Log.create({
        event_id,
        account_id,
        destination_id: dest._id,
        received_timestamp: startTime,
        processed_timestamp: new Date(),
        received_data,
        status: 'failed',
      });
    }
  }
});

dataQueue.on('completed', (job) => {
  console.log(`Job ${job.id} completed`);
});

dataQueue.on('failed', (job, err) => {
  console.error(`Job ${job.id} failed:`, err.message || err);
});
