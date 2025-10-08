require('dotenv').config();
const connectDB = require('../config/database'); // Mongoose connect
const Role = require('../models/role.model'); // Mongoose model

async function seedRoles() {
  try {
    await connectDB(); // Connect to MongoDB

    const [adminRole, adminCreated] = await Role.findOneAndUpdate(
      { name: 'Admin' },
      { name: 'Admin', createdAt: new Date(), updatedAt: new Date() },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    if (adminCreated) { // `upsert` returns a doc, `new` means return the updated/created one
      console.log('Admin role created:', adminRole.toJSON());
    } else {
      console.log('Admin role already exists.');
    }

    const [normalUserRole, normalUserCreated] = await Role.findOneAndUpdate(
      { name: 'Normal User' },
      { name: 'Normal User', createdAt: new Date(), updatedAt: new Date() },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    if (normalUserCreated) {
      console.log('Normal User role created:', normalUserRole.toJSON());
    } else {
      console.log('Normal User role already exists.');
    }

  } catch (error) {
    console.error('Error seeding roles:', error);
  } finally {
    // Mongoose connection should persist for the app, no need to close here
    // If running as a standalone script, you might close it: mongoose.disconnect();
  }
}

seedRoles();