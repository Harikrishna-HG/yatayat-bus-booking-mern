require('dotenv').config();
const { getConfig } = require('./config/env');
const createApp = require('./app');
const { connectDb, disconnectDb, safeDbMessage } = require('./utils/db');

const SHUTDOWN_TIMEOUT_MS = 10000;

const start = async () => {
  let config;
  try {
    config = getConfig();
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
  if (config.hasWeakSecret) {
    console.warn('JWT_SECRET_KEY is shorter than 32 characters. Production will refuse to start with it.');
  }

  try {
    await connectDb(config.mongoUri);
    console.log('Connected to DB');
  } catch (error) {
    console.error('Connection to DB failed:', safeDbMessage(error));
    process.exit(1);
  }

  const server = createApp().listen(config.port, () => {
    console.log(`Server is running on port ${config.port}`);
  });

  let stopping = false;
  const shutdown = (reason, exitCode) => {
    if (stopping) return;
    stopping = true;
    console.log(`Shutting down: ${reason}`);
    // Do not hang forever on a stuck connection.
    setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
    server.close(async () => {
      await disconnectDb().catch(() => {});
      process.exit(exitCode);
    });
  };

  server.on('error', (error) => {
    console.error('Server error:', error.message);
    process.exit(1);
  });
  process.on('SIGTERM', () => shutdown('SIGTERM', 0));
  process.on('SIGINT', () => shutdown('SIGINT', 0));
  // The process state is unknown after these, so stop and let the host restart it.
  process.on('unhandledRejection', (error) => {
    console.error('Unhandled rejection:', error);
    shutdown('unhandledRejection', 1);
  });
  process.on('uncaughtException', (error) => {
    console.error('Uncaught exception:', error);
    shutdown('uncaughtException', 1);
  });
};

start();
