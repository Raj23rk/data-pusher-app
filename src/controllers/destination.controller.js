const Destination = require('../models/destination.model');
const Account = require('../models/account.model');
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');

// Helper to format Mongoose document for response
const formatDoc = (doc) => {
  if (!doc) return null;
  const obj = doc.toObject({ getters: true });
  obj.id = obj._id.toString();
  delete obj._id;
  delete obj.__v;
  return obj;
};

// Create Destination for an Account
exports.createDestination = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Invalid Data', errors: errors.array() });
  }

  const { accountId } = req.params;
  const { url, httpMethod, headers } = req.body;
  const userId = req.user.id;

  if (!mongoose.Types.ObjectId.isValid(accountId)) {
    return res.status(400).json({ success: false, message: 'Invalid Account ID format.' });
  }

  try {
    const account = await Account.findById(accountId);
    if (!account) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }

    const newDestination = new Destination({
      accountId,
      url,
      httpMethod,
      headers: headers || {},
      createdBy: userId,
      updatedBy: userId,
    });
    await newDestination.save();

    res.status(201).json({ success: true, message: 'Destination created successfully.', data: formatDoc(newDestination) });
  } catch (error) {
    console.error('Error creating destination:', error);
    next(error);
  }
};

// Get All Destinations for an Account
exports.getDestinationsByAccount = async (req, res, next) => {
  const { accountId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(accountId)) {
    return res.status(400).json({ success: false, message: 'Invalid Account ID format.' });
  }

  try {
    const destinations = await Destination.find({ accountId }).sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: destinations.map(formatDoc) });
  } catch (error) {
    console.error(`Error fetching destinations for account ${accountId}:`, error);
    next(error);
  }
};

// Get a Single Destination
exports.getDestination = async (req, res, next) => {
  const { accountId, destinationId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(accountId) || !mongoose.Types.ObjectId.isValid(destinationId)) {
    return res.status(400).json({ success: false, message: 'Invalid ID format.' });
  }

  try {
    const destination = await Destination.findOne({ _id: destinationId, accountId });

    if (!destination) {
      return res.status(404).json({ success: false, message: 'Destination not found for this account.' });
    }

    res.status(200).json({ success: true, data: formatDoc(destination) });
  } catch (error) {
    console.error(`Error fetching destination ${destinationId}:`, error);
    next(error);
  }
};

// Update a Destination
exports.updateDestination = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Invalid Data', errors: errors.array() });
  }

  const { accountId, destinationId } = req.params;
  const { url, httpMethod, headers } = req.body;
  const userId = req.user.id;

  if (!mongoose.Types.ObjectId.isValid(accountId) || !mongoose.Types.ObjectId.isValid(destinationId)) {
    return res.status(400).json({ success: false, message: 'Invalid ID format.' });
  }

  try {
    const updatedDestination = await Destination.findOneAndUpdate(
      { _id: destinationId, accountId },
      { url, httpMethod, headers, updatedBy: userId, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    if (!updatedDestination) {
      return res.status(404).json({ success: false, message: 'Destination not found for this account.' });
    }

    res.status(200).json({ success: true, message: 'Destination updated successfully.', data: formatDoc(updatedDestination) });
  } catch (error) {
    console.error(`Error updating destination ${destinationId}:`, error);
    next(error);
  }
};

// Delete a Destination
exports.deleteDestination = async (req, res, next) => {
  const { accountId, destinationId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(accountId) || !mongoose.Types.ObjectId.isValid(destinationId)) {
    return res.status(400).json({ success: false, message: 'Invalid ID format.' });
  }

  try {
    const destination = await Destination.findOne({ _id: destinationId, accountId });
    if (!destination) {
      return res.status(404).json({ success: false, message: 'Destination not found for this account.' });
    }

    // Mongoose pre('deleteOne') hook handles cascading deletes for Logs
    await destination.deleteOne();

    res.status(200).json({ success: true, message: 'Destination deleted successfully.' });
  } catch (error) {
    console.error(`Error deleting destination ${destinationId}:`, error);
    next(error);
  }
};