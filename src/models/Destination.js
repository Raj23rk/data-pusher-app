const mongoose = require('mongoose');

const destinationSchema = new mongoose.Schema({
  accountId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Account',
    required: true,
  },
  url: {
    type: String,
    required: true,
    match: /^(https?:\/\/(?:www\.|(?!www))[a-zA-Z0-9][a-zA-Z0-9-]+[a-zA-Z0-9]\.[^\s]{2,}|www\.[a-zA-Z0-9][a-zA-Z0-9-]+[a-zA-Z0-9]\.[^\s]{2,}|https?:\/\/[a-zA-Z0-9]+\.[^\s]{2,}|[a-zA-Z0-9]+\.[^\s]{2,})$/i,
    trim: true,
  },
  httpMethod: {
    type: String,
    required: true,
    enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  },
  headers: {
    type: Map, // Stores key-value pairs
    of: String,
    default: {},
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
});

// Update `updatedAt` field on save
destinationSchema.pre('findOneAndUpdate', function() {
  this.set({ updatedAt: new Date() });
});
destinationSchema.pre('updateMany', function() {
  this.set({ updatedAt: new Date() });
});

// Cascade delete for logs
destinationSchema.pre('remove', async function(next) {
  await this.model('Log').deleteMany({ destinationId: this._id });
  next();
});

module.exports = mongoose.model('Destination', destinationSchema);