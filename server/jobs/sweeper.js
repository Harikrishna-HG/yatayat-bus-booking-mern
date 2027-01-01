const logger = require('../utils/logger');
const { sweepBookings } = require('../services/booking-service');
const { settleBooking, sweepPayments } = require('../services/payment-service');

// Ends holds that ran out and settles payments whose customer never came back.
// Seats do not wait for this: a hold stops counting the moment its time is up.
// Every step is safe to repeat, so several servers can run it at once.
const INTERVAL_MS = 30_000;

let timer;
let running = null;
let lastRunAt = null;

const sweep = async () => {
  await sweepPayments();
  await sweepBookings(settleBooking);
  lastRunAt = new Date();
};

const tick = () => {
  if (running) return;
  running = sweep()
    .catch((error) => logger.error('Sweeper failed', { error }))
    .finally(() => {
      running = null;
    });
};

const startSweeper = () => {
  tick();
  timer = setInterval(tick, INTERVAL_MS);
};

// Waits for the run in progress, so the database is not closed underneath it.
const stopSweeper = async () => {
  clearInterval(timer);
  await running;
};

module.exports = { sweep, startSweeper, stopSweeper, lastSweepAt: () => lastRunAt };
