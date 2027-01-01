const Bus = require('../models/bus-model');
const Contact = require('../models/contact-model');
const User = require('../models/user-model');

const getStats = async (req, res) => {
  const [buses, contacts, users] = await Promise.all([
    Bus.countDocuments(),
    Contact.countDocuments(),
    User.countDocuments(),
  ]);
  res.json({ buses, contacts, users });
};

module.exports = { getStats };
