const nodemailer = require('nodemailer');
const { getConfig } = require('../config/env');
const logger = require('../utils/logger');

let transport;

const isMailReady = () => Boolean(getConfig().mail.smtpUrl);

// Never throws: a broken mail server must not undo a booking. Returns whether the mail was sent.
const sendMail = async ({ to, subject, text }) => {
  const { mail, nodeEnv } = getConfig();
  if (!mail.smtpUrl) {
    // Development has no mail server, so show the message in the terminal instead.
    if (nodeEnv === 'development') console.info(`[email not sent: SMTP_URL is empty]\n${subject}\n${text}\n`);
    else logger.warn('Email not sent: SMTP_URL is not set', { subject });
    return false;
  }
  try {
    transport ??= nodemailer.createTransport(mail.smtpUrl, { connectionTimeout: 10_000, socketTimeout: 20_000 });
    await transport.sendMail({ from: mail.from, to, subject, text });
    return true;
  } catch (error) {
    logger.error('Email failed', { subject, reason: error.code || error.name });
    return false;
  }
};

module.exports = { sendMail, isMailReady };
