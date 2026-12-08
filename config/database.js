
const mongoose = require('mongoose');
require('dotenv').config();

async function connect() {
  try {
    await mongoose.connect(process.env.MONGODB_URL);

    console.log('Connect successfully');
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    throw error;
  }
}

module.exports = { connect };
