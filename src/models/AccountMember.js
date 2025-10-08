const mongoose = require('mongoose');

const accountMemberSchema = new mongoose.Schema({
  accountId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Account',
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  roleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Ensure unique combination of accountId and userId
accountMemberSchema.index({ accountId: 1, userId: 1 }, { unique: true });

// Update `updatedAt` field on save
accountMemberSchema.pre('findOneAndUpdate', function() {
  this.set({ updatedAt: new Date() });
});
accountMemberSchema.pre('updateMany', function() {
  this.set({ updatedAt: new Date() });
});

module.exports = mongoose.model('AccountMember', accountMemberSchema);