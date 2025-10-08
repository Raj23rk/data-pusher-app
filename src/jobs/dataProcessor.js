const axios = require('axios');
const dataProcessingQueue = require('../services/queue.service');
const Account = require('../models/account.model');
const Destination = require('../models/destination.model');
const Log = require('../models/log.model');
const mongoose = require('mongoose'); // For converting string IDs back to ObjectId

// This worker processes jobs from the 'dataProcessing' queue
dataProcessingQueue.process(async (job) => {
  const { logId, accountId, eventId, receivedData } = job.data;
  console.log(`Processing job ${job.id} for event ${eventId} (Initial Log ID: ${logId})`);

  let initialLog; // This is the original log entry for incoming data

  try {
    // 1. Fetch the initial log entry and update its status
    initialLog = await Log.findById(logId);
    if (!initialLog) {
      throw new Error(`Initial Log entry with ID ${logId} not found.`);
    }

    initialLog.status = 'processing';
    initialLog.processedTimestamp = new Date(); // Start processing timestamp
    await initialLog.save();

    // 2. Fetch all destinations for the account
    const destinations = await Destination.find({ accountId: new mongoose.Types.ObjectId(accountId) });

    if (destinations.length === 0) {
      console.warn(`No destinations found for account ${accountId}. Log ${logId} will not be forwarded.`);
      initialLog.status = 'success'; // Or 'no_destinations' if you add that enum value
      initialLog.errorMessage = 'No destinations configured for this account.';
      await initialLog.save();
      return; // No destinations to send data to
    }

    let allDispatchesSuccessful = true;
    const dispatchResults = []; // To store results for each destination

    // 3. Loop through each destination and send data
    for (const destination of destinations) {
      let dispatchLogEntry;
      try {
        // Create a new log entry for THIS specific dispatch
        dispatchLogEntry = new Log({
          eventId: initialLog.eventId, // Link to the original event
          accountId: initialLog.accountId,
          destinationId: destination._id, // This log is specifically for this destination
          receivedTimestamp: initialLog.receivedTimestamp, // Same as initial reception
          processedTimestamp: new Date(), // This specific dispatch's processing time
          receivedData: initialLog.receivedData, // Original data
          status: 'processing',
        });
        await dispatchLogEntry.save();

        console.log(`Dispatching event ${eventId} to destination ${destination._id} (${destination.url})...`);

        const axiosConfig = {
          method: destination.httpMethod,
          url: destination.url,
          headers: destination.headers.toObject(), // Convert Mongoose Map to plain object
          data: receivedData,
          timeout: 10000, // 10 second timeout for external webhook
        };

        const response = await axios(axiosConfig);

        dispatchLogEntry.status = 'success';
        dispatchLogEntry.response = {
          status: response.status,
          headers: response.headers,
          data: response.data,
        };
        console.log(`Successfully dispatched to ${destination.url} for event ${eventId}`);
        dispatchResults.push({ destinationId: destination._id, status: 'success' });

      } catch (dispatchError) {
        allDispatchesSuccessful = false;
        dispatchLogEntry.status = 'failed';
        dispatchLogEntry.errorMessage = dispatchError.message || 'Unknown dispatch error';
        if (dispatchError.response) {
          dispatchLogEntry.response = {
            status: dispatchError.response.status,
            headers: dispatchError.response.headers,
            data: dispatchError.response.data,
          };
        }
        console.error(`Failed to dispatch to ${destination.url} for event ${eventId}:`, dispatchError.message);
        dispatchResults.push({ destinationId: destination._id, status: 'failed', error: dispatchError.message });
      } finally {
        if (dispatchLogEntry) {
          await dispatchLogEntry.save(); // Save the dispatch log status
        }
      }
    }

    // 4. Update the initial log entry based on overall dispatch success/failure
    initialLog.status = allDispatchesSuccessful ? 'success' : 'failed';
    initialLog.processedTimestamp = new Date(); // Final processing timestamp
    initialLog.response = dispatchResults; // Optionally store overall results of dispatches
    await initialLog.save();
    
    console.log(`Job ${job.id} (Event ${eventId}) completed. All dispatches: ${allDispatchesSuccessful ? 'Successful' : 'Mixed/Failed'}`);

  } catch (error) {
    console.error(`Error processing job ${job.id} for event ${eventId}:`, error);
    if (initialLog) {
      initialLog.status = 'failed';
      initialLog.errorMessage = error.message;
      initialLog.processedTimestamp = new Date();
      await initialLog.save();
    }
    // Bull.js will handle retries based on defaultJobOptions
    throw error; // Re-throw to mark job as failed for Bull.js
  }
});

console.log('Bull.js data processor worker started...');