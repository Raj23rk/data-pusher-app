const User = require('../models/User');
const Account = require('../models/Account');
const AccountMember = require('../models/AccountMember');
const Role = require('../models/Role');
const jwt = require('jsonwebtoken');
const config = require('../config/config');
const { generateAppSecretToken } = require('../utils/generateSecret');
const { validationResult } = require('express-validator');

exports.register = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Invalid Data', errors: errors.array() });
  }

  const { email, password, accountName, website } = req.body;
  
  try {
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ success: false, message: 'User with this email already exists.' });
    }

    user = new User({ email, password }); // Password hashing handled by pre-save hook
    await user.save();

    // Find the Admin role
    const adminRole = await Role.findOne({ name: 'Admin' });
    if (!adminRole) {
      // This should ideally be caught during app startup/seeding
      return res.status(500).json({ success: false, message: 'Admin role not found. Please seed roles.' });
    }

    // Create a new account for the user
    const account = new Account({
      name: accountName,
      appSecretToken: generateAppSecretToken(),
      website: website,
      createdBy: user._id,
      updatedBy: user._id,
    });
    await account.save();

    // Link user to the new account as an Admin
    const accountMember = new AccountMember({
      accountId: account._id,
      userId: user._id,
      roleId: adminRole._id,
    });
    await accountMember.save();

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id.toString(), email: user.email }, // Store _id as string
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    res.status(201).json({
      success: true,
      message: 'User registered and account created successfully.',
      token,
      user: {
        id: user._id.toString(),
        email: user.email,
      },
      account: {
        id: account._id.toString(),
        name: account.name,
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    next(error); // Pass to error handling middleware
  }
};

exports.login = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Invalid Data', errors: errors.array() });
  }

  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid credentials.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid credentials.' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id.toString(), email: user.email },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user: {
        id: user._id.toString(),
        email: user.email,
      },
    });

  } catch (error) {
    console.error('Login error:', error);
    next(error);
  }
};