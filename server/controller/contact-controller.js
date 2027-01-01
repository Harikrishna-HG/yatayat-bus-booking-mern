const Contact = require('../models/contact-model');

const contactForm = async (req, res) => {
  await Contact.create(req.body);
  res.status(200).json({ message: 'Message sent successfully' });
};

module.exports = contactForm;
