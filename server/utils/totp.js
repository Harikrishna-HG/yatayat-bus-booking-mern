const crypto = require('crypto');
const { getConfig } = require('../config/env');

// Time-based one-time codes (RFC 6238), as used by authenticator apps.
const STEP_SECONDS = 30;
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

const toBase32 = (buffer) => {
  const bits = [...buffer].map((byte) => byte.toString(2).padStart(8, '0')).join('');
  return bits.match(/.{1,5}/g).map((chunk) => BASE32[parseInt(chunk.padEnd(5, '0'), 2)]).join('');
};

const fromBase32 = (text) => {
  const bits = [...text].map((letter) => BASE32.indexOf(letter).toString(2).padStart(5, '0')).join('');
  return Buffer.from(bits.match(/.{8}/g).map((byte) => parseInt(byte, 2)));
};

const codeAt = (secret, step) => {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hash = crypto.createHmac('sha1', fromBase32(secret)).update(counter).digest();
  const offset = hash[hash.length - 1] & 15;
  return String((hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
};

const currentStep = () => Math.floor(Date.now() / 1000 / STEP_SECONDS);

// Returns the time step the code belongs to, or null. One step either side allows for clock drift.
const findStep = (secret, code) => {
  const now = currentStep();
  return (
    [now, now - 1, now + 1].find((step) =>
      crypto.timingSafeEqual(Buffer.from(codeAt(secret, step)), Buffer.from(String(code).padStart(6, '0').slice(0, 6))),
    ) ?? null
  );
};

const createSecret = () => toBase32(crypto.randomBytes(20));

// Secrets are encrypted in the database, so a leaked backup does not reveal them.
const key = () => Buffer.from(crypto.hkdfSync('sha256', getConfig().jwtSecret, '', 'yatayat-mfa', 32));

const encrypt = (text) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64');
};

const decrypt = (text) => {
  const data = Buffer.from(text, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key(), data.subarray(0, 12));
  decipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8');
};

module.exports = { createSecret, codeAt, currentStep, findStep, encrypt, decrypt };
