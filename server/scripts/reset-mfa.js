// Turns two-step login off for someone who lost their phone. Check who is asking first.
// Usage: npm run mfa:reset -- user@example.com
require('dotenv').config();
const User = require('../models/user-model');
const { connectDb, disconnectDb, safeDbMessage } = require('../utils/db');

const main = async () => {
  const email = process.argv[2];
  if (!email || !process.env.MONGODB_URI) throw new Error('Pass an email address and set MONGODB_URI.');

  await connectDb(process.env.MONGODB_URI);
  const user = await User.findByEmail(email);
  if (!user) throw new Error('No account uses that email.');
  await User.updateOne({ _id: user._id }, { $set: { mfaEnabled: false }, $unset: { mfaSecret: 1 } });
  console.log(`Two-step login is off for ${user.email}.`);
};

main()
  .catch((error) => {
    console.error(safeDbMessage(error));
    process.exitCode = 1;
  })
  .finally(disconnectDb);
