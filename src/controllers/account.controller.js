const Account = require('../models/account.model');
const AccountMember = require('../models/accountMember.model');
const Role = require('../models/role.model');
const { generateAppSecretToken } = require('../utils/generateSecret');
const { validationResult } = require('express-validator');
const redisClient = require('../config/redis');
const config = require('../config/config');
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

// Cache key helper
const getAccountCacheKey = (accountId) => `account:${accountId}`;

// Create Account
exports.createAccount = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Invalid Data', errors: errors.array() });
  }

  const { name, website } = req.body;
  const userId = req.user.id;

  try {
    const appSecretToken = generateAppSecretToken();
    const newAccount = new Account({
      name,
      appSecretToken,
      website,
      createdBy: userId,
      updatedBy: userId,
    });
    await newAccount.save();

    const adminRole = await Role.findOne({ name: 'Admin' });
    if (!adminRole) throw new Error('Admin role not found during account creation.');

    const newAccountMember = new AccountMember({
      accountId: newAccount._id,
      userId,
      roleId: adminRole._id,
    });
    await newAccountMember.save();

    res.status(201).json({ success: true, message: 'Account created successfully.', data: formatDoc(newAccount) });
  } catch (error) {
    next(error);
  }
};

// Get All Accounts (Admin only)
exports.getAccounts = async (req, res, next) => {
  try {
    const { search, limit = 10, page = 1 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const query = search ? { name: { $regex: search, $options: 'i' } } : {};

    const accounts = await Account.find(query).limit(parseInt(limit)).skip(skip).sort({ createdAt: -1 });
    const total = await Account.countDocuments(query);

    res.status(200).json({
      success: true,
      data: accounts.map(formatDoc),
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get Single Account
exports.getAccount = async (req, res, next) => {
  const { accountId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(accountId)) {
    return res.status(400).json({ success: false, message: 'Invalid Account ID format.' });
  }

  const cacheKey = getAccountCacheKey(accountId);

  try {
    let account;

    if (config.cachingEnabled) {
      const cachedAccount = await redisClient.get(cacheKey);
      if (cachedAccount) return res.status(200).json({ success: true, data: JSON.parse(cachedAccount) });
    }

    account = await Account.findById(accountId);
    if (!account) return res.status(404).json({ success: false, message: 'Account not found.' });

    const formattedAccount = formatDoc(account);

    if (config.cachingEnabled) {
      await redisClient.setEx(cacheKey, config.cacheTTL, JSON.stringify(formattedAccount));
    }

    res.status(200).json({ success: true, data: formattedAccount });
  } catch (error) {
    next(error);
  }
};

// Update Account
exports.updateAccount = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Invalid Data', errors: errors.array() });
  }

  const { accountId } = req.params;
  const { name, website } = req.body;
  const userId = req.user.id;

  if (!mongoose.Types.ObjectId.isValid(accountId)) {
    return res.status(400).json({ success: false, message: 'Invalid Account ID format.' });
  }

  try {
    const updatedAccount = await Account.findOneAndUpdate(
      { _id: accountId },
      { name, website, updatedBy: userId, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    if (!updatedAccount) return res.status(404).json({ success: false, message: 'Account not found.' });

    if (config.cachingEnabled) await redisClient.del(getAccountCacheKey(accountId));

    res.status(200).json({ success: true, message: 'Account updated successfully.', data: formatDoc(updatedAccount) });
  } catch (error) {
    next(error);
  }
};

// Delete Account
exports.deleteAccount = async (req, res, next) => {
  const { accountId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(accountId)) {
    return res.status(400).json({ success: false, message: 'Invalid Account ID format.' });
  }

  try {
    const account = await Account.findById(accountId);
    if (!account) return res.status(404).json({ success: false, message: 'Account not found.' });

    await account.deleteOne(); // Assumes cascading delete handled in model hooks

    if (config.cachingEnabled) await redisClient.del(getAccountCacheKey(accountId));

    res.status(200).json({ success: true, message: 'Account deleted successfully.' });
  } catch (error) {
    next(error);
  }
};
