const mongoose = require('mongoose');

const logSchema = new mongoose.Schema({
  eventId: {
    type: String,
    required: true,
    unique: true, // CL-X-EVENT-ID must be unique
  },
  accountId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Account',
    required: true,
  },
  destinationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Destination',
    // allowNull: true equivalent in Mongoose is simply not setting required
  },
  receivedTimestamp: {
    type: Date,
    default: Date.now,
    required: true,
  },
  processedTimestamp: {
    type: Date,
  },
  receivedData: {
    type: mongoose.Schema.Types.Mixed, // Stores any JSON data
    required: true,
  },
  status: {
    type: String,
    enum: ['received', 'queued', 'processing', 'success', 'failed'],
    default: 'received',
    required: true,
  },
  response: {
    type: mongoose.Schema.Types.Mixed,
  },
  errorMessage: {
    type: String,
  },
});

module.exports = mongoose.model('Log', logSchema);