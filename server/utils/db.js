const mongoose = require('mongoose');

// Reject query operators that arrive inside filter values.
mongoose.set('sanitizeFilter', true);

const connectDb = async (uri) => {
  await mongoose.connect(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
    // Starting never changes the database. MongoDB creates a collection on its first insert,
    // and indexes are created on purpose with `npm run db:indexes`.
    autoCreate: false,
    autoIndex: false,
  });
};

const disconnectDb = () => mongoose.disconnect();

const isDbReady = () => mongoose.connection.readyState === 1;

// Driver messages can contain the connection string, so strip any credentials.
const safeDbMessage = (error) => String(error.message).replace(/\/\/[^@\s]*@/g, '//<hidden>@');

module.exports = { connectDb, disconnectDb, isDbReady, safeDbMessage };
