const { validationResult } = require('express-validator');
const Account = require('../models/account.model');
const Log = require('../models/log.model');
const dataProcessingQueue = require('../services/queue.service');
const { v4: uuidv4 } = require('uuid'); // To ensure unique eventId if not provided

exports.handleIncomingData = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Invalid Data', errors: errors.array() });
  }

  const appSecretToken = req.header('CL-X-TOKEN');
  const eventId = req.header('CL-X-EVENT-ID') || uuidv4(); // Generate if not provided
  const receivedData = req.body;

  if (!appSecretToken) {
    return res.status(401).json({ success: false, message: 'CL-X-TOKEN header is required.' });
  }
  
  if (!eventId) { // Should not happen with uuidv4 fallback but good for clarity
    return res.status(400).json({ success: false, message: 'CL-X-EVENT-ID header is required.' });
  }

  try {
    const account = await Account.findOne({ appSecretToken });
    if (!account) {
      return res.status(404).json({ success: false, message: 'Account not found for the provided token.' });
    }

    // Check for duplicate eventId for this account (optional, but good for idempotency)
    const existingLog = await Log.findOne({ eventId, accountId: account._id });
    if (existingLog) {
      console.warn(`Duplicate eventId ${eventId} received for account ${account._id}. Skipping processing.`);
      return res.status(200).json({ success: true, message: 'Data already received and processed/queued.' });
    }

    // Create a log entry marking the data as received
    const logEntry = new Log({
      eventId,
      accountId: account._id,
      receivedTimestamp: new Date(),
      receivedData,
      status: 'received',
    });
    await logEntry.save();

    // Add job to the queue for asynchronous processing
    // The job data should include enough info for the worker to process
    await dataProcessingQueue.add({
      logId: logEntry._id.toString(), // Convert ObjectId to string for queue
      accountId: account._id.toString(),
      eventId: logEntry.eventId,
      receivedData: logEntry.receivedData, // Pass the actual data
    }, {
      // Optional: delay, priority, etc.
    });

    // Update log status to queued
    logEntry.status = 'queued';
    await logEntry.save();

    res.status(202).json({ success: true, message: 'Data Received and Queued for Processing.' });

  } catch (error) {
    console.error('Error handling incoming data:', error);
    next(error); // Pass to error handling middleware
  }
};