const mongoose = require('mongoose');

const connectDB = async (uri = process.env.MONGODB_URI) => {
  await mongoose.connect(uri);
  return mongoose.connection;
};

module.exports = connectDB;
