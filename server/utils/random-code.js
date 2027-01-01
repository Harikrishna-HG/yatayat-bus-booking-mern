const crypto = require('crypto');

// No 0/O or 1/I/L, so a code can be read out over the phone.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

const readableCode = (prefix, length) =>
  `${prefix}-${Array.from({ length }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('')}`;

// Long enough that it cannot be guessed.
const secretCode = () => crypto.randomBytes(24).toString('base64url');

const hashCode = (code) => crypto.createHash('sha256').update(code).digest('hex');

module.exports = { readableCode, secretCode, hashCode };
