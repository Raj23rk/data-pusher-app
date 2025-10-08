const express = require('express');
const dataHandlerController = require('../controllers/dataHandler.controller');
const { incomingDataRateLimiter } = require('../middleware/rateLimit.middleware');
const { body } = require('express-validator');

const router = express.Router();

router.post(
  '/incoming_data',
  incomingDataRateLimiter, // Apply rate limiting
  [
    // Validate headers are present (express-validator can't directly check req.headers well,
    // so this is often done manually in the controller or a custom middleware)
    // We'll rely on controller to check CL-X-TOKEN and CL-X-EVENT-ID
    body().isObject().withMessage('Request body must be a JSON object.'), // Ensure it's JSON
  ],
  dataHandlerController.handleIncomingData
);

module.exports = router;