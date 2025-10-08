const jwt = require('jsonwebtoken');
const config = require('../config/config');
const User = require('../models/user.model'); // Mongoose Model
const AccountMember = require('../models/accountMember.model'); // Mongoose Model
const Role = require('../models/role.model'); // Mongoose Model

const verifyToken = async (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    
    const user = await User.findById(decoded.userId).select('-password'); // Exclude password

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid token: User not found.' });
    }

    // Fetch account members for this user and populate role details
    const accountMembers = await AccountMember.find({ userId: user._id })
      .populate('role', 'name') // Populate the role details, only 'name' field
      .select('accountId userId roleId');

    req.user = {
      id: user._id.toString(), // Convert ObjectId to string for consistency
      email: user.email,
      roles: accountMembers.map(am => ({
        accountId: am.accountId.toString(),
        roleName: am.role ? am.role.name : 'Unknown', // Handle case where role might be missing
        roleId: am.role ? am.role._id.toString() : null,
      })),
    };
    next();
  } catch (error) {
    console.error('JWT verification error:', error.message);
    res.status(401).json({ success: false, message: 'Invalid token.' });
  }
};

module.exports = verifyToken;