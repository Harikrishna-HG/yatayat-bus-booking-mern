require('dotenv').config();
const { getConfig } = require('./config/env');
const createApp = require('./app');
const { startSweeper, stopSweeper } = require('./jobs/sweeper');
const { connectDb, disconnectDb, safeDbMessage } = require('./utils/db');
const logger = require('./utils/logger');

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
    logger.warn('JWT_SECRET_KEY is shorter than 32 characters. Production will refuse to start with it.');
  }
  if (config.isProduction && config.payments.mode === 'sandbox') {
    logger.warn('PAYMENT_MODE is sandbox: test payments give out real tickets. Use this on a staging site only.');
  }

  try {
    await connectDb(config.mongoUri);
    logger.info('Connected to DB');
  } catch (error) {
    logger.error('Connection to DB failed', { reason: safeDbMessage(error) });
    process.exit(1);
  }

  const server = createApp().listen(config.port, () => {
    logger.info(`Server is running on port ${config.port}`);
  });
  // Slower than any proxy in front, so the proxy closes idle connections first.
  server.keepAliveTimeout = 65_000;
  server.requestTimeout = 30_000;
  startSweeper();

  let stopping = false;
  const shutdown = (reason, exitCode) => {
    if (stopping) return;
    stopping = true;
    logger.info(`Shutting down: ${reason}`);
    // Do not hang forever on a stuck connection.
    setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
    server.close(async () => {
      await stopSweeper();
      await disconnectDb().catch((error) => logger.warn('DB close failed', { reason: safeDbMessage(error) }));
      process.exit(exitCode);
    });
    server.closeIdleConnections();
  };

  server.on('error', (error) => {
    logger.error('Server error', { reason: error.message });
    process.exit(1);
  });
  process.on('SIGTERM', () => shutdown('SIGTERM', 0));
  process.on('SIGINT', () => shutdown('SIGINT', 0));
  // The process state is unknown after these, so stop and let the host restart it.
  process.on('unhandledRejection', (error) => {
    logger.error('Unhandled rejection', { error });
    shutdown('unhandledRejection', 1);
  });
  process.on('uncaughtException', (error) => {
    logger.error('Uncaught exception', { error });
    shutdown('uncaughtException', 1);
  });
};

start();
