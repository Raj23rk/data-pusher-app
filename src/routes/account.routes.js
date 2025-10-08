// routes/destination.routes.js
const express = require('express');
const { body, param } = require('express-validator');
const destinationController = require('../controllers/destination.controller');
const { authRequired } = require('../middleware/auth.middleware'); // your auth middleware

const router = express.Router({ mergeParams: true }); // mergeParams so we can access accountId from parent route

// Create Destination
router.post(
  '/:accountId',
  authRequired,
  [
    param('accountId').isMongoId().withMessage('Invalid account ID'),
    body('url').isURL().withMessage('Invalid URL'),
    body('httpMethod').isIn(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']).withMessage('Invalid HTTP method'),
    body('headers').optional().isObject().withMessage('Headers must be an object'),
  ],
  destinationController.createDestination
);

// Get all Destinations for an Account
router.get(
  '/:accountId',
  authRequired,
  [param('accountId').isMongoId().withMessage('Invalid account ID')],
  destinationController.getDestinationsByAccount
);

// Get a single Destination
router.get(
  '/:accountId/:destinationId',
  authRequired,
  [
    param('accountId').isMongoId().withMessage('Invalid account ID'),
    param('destinationId').isMongoId().withMessage('Invalid destination ID'),
  ],
  destinationController.getDestination
);

// Update Destination
router.put(
  '/:accountId/:destinationId',
  authRequired,
  [
    param('accountId').isMongoId().withMessage('Invalid account ID'),
    param('destinationId').isMongoId().withMessage('Invalid destination ID'),
    body('url').optional().isURL().withMessage('Invalid URL'),
    body('httpMethod').optional().isIn(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']).withMessage('Invalid HTTP method'),
    body('headers').optional().isObject().withMessage('Headers must be an object'),
  ],
  destinationController.updateDestination
);

// Delete Destination
router.delete(
  '/:accountId/:destinationId',
  authRequired,
  [
    param('accountId').isMongoId().withMessage('Invalid account ID'),
    param('destinationId').isMongoId().withMessage('Invalid destination ID'),
  ],
  destinationController.deleteDestination
);

module.exports = router;
