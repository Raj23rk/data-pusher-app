const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const config = require('./config/config');
const errorHandler = require('./middleware/error.middleware');
const routes = require('./routes');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./docs/swagger');

const app = express();

// Security Middleware
app.use(helmet());

// Enable CORS for all origins
app.use(cors());

// Parse JSON request body
app.use(express.json());

// API routes
app.use(config.apiPrefix, routes);

// Swagger Docs
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Custom error handling middleware
app.use(errorHandler);

module.exports = app;