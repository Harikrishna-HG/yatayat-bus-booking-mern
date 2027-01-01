const Contact = require('../models/contact-model');
const sendPage = require('../utils/send-page');

const contactForm = async (req, res) => {
  await Contact.create(req.body);
  res.status(200).json({ message: 'Message sent successfully' });
};

// Newest first. The id holds the creation time, so older messages get a date too.
const listContacts = (req, res) =>
  sendPage(req, res, Contact, {}, {
    map: (contact) => ({ ...contact, createdAt: contact._id.getTimestamp() }),
  });

module.exports = { contactForm, listContacts };
