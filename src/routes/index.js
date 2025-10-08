const express = require('express');
const authRoutes = require('./auth.routes');
const accountRoutes = require('./account.routes');
const destinationRoutes = require('./destination.routes');
const dataHandlerRoutes = require('./dataHandler.routes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/accounts', accountRoutes);
router.use('/destinations', destinationRoutes); // Could be nested under accounts later if preferred
router.use('/server', dataHandlerRoutes);

module.exports = router;