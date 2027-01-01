// Usage: npm run admin:grant -- user@example.com
//        npm run admin:revoke -- user@example.com
require('dotenv').config();
const User = require('../models/user-model');
const { connectDb, disconnectDb, safeDbMessage } = require('../utils/db');

const main = async () => {
  const revoke = process.argv.includes('--revoke');
  const email = process.argv.slice(2).find((arg) => !arg.startsWith('--'));
  if (!email || !process.env.MONGODB_URI) {
    throw new Error('Pass an email address and set MONGODB_URI.');
  }

  await connectDb(process.env.MONGODB_URI);
  const user = await User.findByEmail(email);
  if (!user) throw new Error('No account uses that email. Sign up first.');

  user.isAdmin = !revoke;
  await user.save();
  console.log(`${user.email} is ${revoke ? 'no longer' : 'now'} an admin.`);
};

main()
  .catch((error) => {
    console.error(safeDbMessage(error));
    process.exitCode = 1;
  })
  .finally(disconnectDb);
