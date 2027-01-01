// Usage: npm run db:indexes              only reports
//        npm run db:indexes -- --apply   creates the indexes
require('dotenv').config();
const User = require('../models/user-model');
const Booking = require('../models/booking-model');
const Route = require('../models/route-model');
const Trip = require('../models/trip-model');
const { connectDb, disconnectDb, safeDbMessage } = require('../utils/db');

const main = async () => {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set.');
  await connectDb(process.env.MONGODB_URI);

  const duplicates = await User.aggregate([
    { $group: { _id: { $toLower: '$email' }, ids: { $push: '$_id' } } },
    { $match: { 'ids.1': { $exists: true } } },
  ]);
  if (duplicates.length > 0) {
    console.error(`${duplicates.length} email(s) are used by more than one account. Resolve these user ids first:`);
    duplicates.forEach(({ ids }) => console.error(`  ${ids.join(', ')}`));
    process.exitCode = 1;
    return;
  }

  if (!process.argv.includes('--apply')) {
    console.log('No duplicate emails. Run again with --apply to create the indexes.');
    return;
  }
  for (const model of [User, Route, Trip, Booking]) await model.createIndexes();
  console.log('All indexes are in place.');
};

main()
  .catch((error) => {
    console.error(safeDbMessage(error));
    process.exitCode = 1;
  })
  .finally(disconnectDb);
