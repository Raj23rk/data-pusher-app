const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid'); // Still useful for external, unique IDs if needed

const accountSchema = new mongoose.Schema({
  // Mongoose automatically adds an _id field (ObjectId)
  name: {
    type: String,
    required: true,
  },
  appSecretToken: {
    type: String,
    required: true,
    unique: true,
  },
  website: {
    type: String,
    match: /^(https?:\/\/(?:www\.|(?!www))[a-zA-Z0-9][a-zA-Z0-9-]+[a-zA-Z0-9]\.[^\s]{2,}|www\.[a-zA-Z0-9][a-zA-Z0-9-]+[a-zA-Z0-9]\.[^\s]{2,}|https?:\/\/[a-zA-Z0-9]+\.[^\s]{2,}|[a-zA-Z0-9]+\.[^\s]{2,})$/i,
    trim: true,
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
accountSchema.pre('findOneAndUpdate', function() {
  this.set({ updatedAt: new Date() });
});
accountSchema.pre('updateMany', function() {
  this.set({ updatedAt: new Date() });
});

// Cascade delete for destinations, account members, and logs
accountSchema.pre('remove', async function(next) {
  await this.model('Destination').deleteMany({ accountId: this._id });
  await this.model('AccountMember').deleteMany({ accountId: this._id });
  await this.model('Log').deleteMany({ accountId: this._id });
  next();
});

module.exports = mongoose.model('Account', accountSchema);