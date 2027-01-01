// Brings data written by earlier versions up to date. Safe to run again.
// Usage: npm run db:migrate              only reports
//        npm run db:migrate -- --apply   changes the data. Make a backup first.
require('dotenv').config();
const Booking = require('../models/booking-model');
const Trip = require('../models/trip-model');
const { connectDb, disconnectDb, safeDbMessage } = require('../utils/db');
const { readableCode, secretCode } = require('../utils/random-code');

// The raw collections are used, because the old values no longer fit the models.
const migrate = async (apply, log = console.log) => {
  const bookings = Booking.collection;
  const trips = Trip.collection;

  // "pending" bookings never got past the old booking step.
  const pending = await bookings.find({ status: 'pending' }).toArray();
  log(`${pending.length} unfinished booking(s) to close`);
  // Old bookings were confirmed without a payment, so they keep paidAmount 0 and get a ticket.
  const plain = await bookings.find({ reference: { $exists: false } }).toArray();
  log(`${plain.length} booking(s) to give a reference`);
  const old = await trips.find({ reservations: { $elemMatch: { user: { $exists: false } } } }).toArray();
  log(`${old.length} trip(s) whose seats need their owner added`);
  if (!apply) return;

  for (const { _id, trip } of pending) {
    await bookings.updateOne({ _id, status: 'pending' }, { $set: { status: 'failed' } });
    await trips.updateOne({ _id: trip }, { $pull: { reservations: { booking: _id } } });
  }
  for (const booking of plain) {
    const bus = await trips.findOne({ _id: booking.trip }, { projection: { bus: 1 } });
    await bookings.updateOne(
      { _id: booking._id, reference: { $exists: false } },
      {
        $set: {
          reference: readableCode('YT', 8),
          paidAmount: 0,
          ...(bus && { bus: bus.bus }),
          ...(booking.status === 'confirmed' && { ticketNumber: readableCode('TK', 10), ticketCode: secretCode() }),
        },
      },
    );
  }
  for (const trip of old) {
    for (const { booking } of trip.reservations.filter((reservation) => !reservation.user)) {
      const owner = await bookings.findOne({ _id: booking }, { projection: { user: 1 } });
      if (!owner) continue;
      await trips.updateOne(
        { _id: trip._id },
        { $set: { 'reservations.$[mine].user': owner.user } },
        { arrayFilters: [{ 'mine.booking': booking }] },
      );
    }
  }
  log('Done.');
};

const main = async () => {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set.');
  await connectDb(process.env.MONGODB_URI);
  const apply = process.argv.includes('--apply');
  await migrate(apply);
  if (!apply) console.log('Nothing was changed. Run again with --apply to update the data.');
};

if (require.main === module) {
  main()
    .catch((error) => {
      console.error(safeDbMessage(error));
      process.exitCode = 1;
    })
    .finally(disconnectDb);
}

module.exports = migrate;
