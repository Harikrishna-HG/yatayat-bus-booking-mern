const Contact = require('../models/contact-model');
const parsePage = require('../utils/paging');

const contactForm = async (req, res) => {
  await Contact.create(req.body);
  res.status(200).json({ message: 'Message sent successfully' });
};

// Newest first. The id holds the creation time, so older messages get a date too.
const listContacts = async (req, res) => {
  const { skip, limit } = parsePage(req.query);
  const [contacts, total] = await Promise.all([
    Contact.find({}).sort({ _id: -1 }).skip(skip).limit(limit).lean(),
    Contact.countDocuments(),
  ]);
  res
    .set('X-Total-Count', String(total))
    .json(contacts.map((contact) => ({ ...contact, createdAt: contact._id.getTimestamp() })));
};

module.exports = { contactForm, listContacts };
