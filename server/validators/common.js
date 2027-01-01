const { z } = require('zod');

const text = (label, max = 100) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters long`);

const optionalText = (label, max = 100) =>
  z.string().trim().max(max, `${label} must be at most ${max} characters long`).optional();

// HTML forms send numbers as strings. An empty string must not become 0.
const toNumber = (value) => (typeof value === 'string' ? (value.trim() === '' ? undefined : Number(value)) : value);

const number = (label) => z.preprocess(toNumber, z.number({ error: `${label} must be a number` }));

const optionalNumber = (label, min, max) =>
  z.preprocess(
    toNumber,
    z
      .number({ error: `${label} must be a number` })
      .int(`${label} must be a whole number`)
      .min(min, `${label} must be at least ${min}`)
      .max(max, `${label} must be at most ${max}`)
      .optional(),
  );

const list = (label, max = 20) => z.array(text(label)).max(max, `At most ${max} values for ${label.toLowerCase()}`);

const id = (label) => z.string({ error: `Choose a ${label}` }).regex(/^[a-f\d]{24}$/i, `Choose a ${label}`);

const date = z.iso.date('Enter a valid date');

const phone = z
  .string({ error: 'Phone is required' })
  .trim()
  .min(10, 'Phone must be at least 10 characters long')
  .max(20, 'Phone must be at most 20 characters long')
  .regex(/^\+?[\d\s()-]+$/, 'Enter a valid phone number');

const email = z
  .string({ error: 'Email is required' })
  .trim()
  .max(255, 'Email must be at most 255 characters long')
  .pipe(z.email('Enter a valid email address'));

const search = z.string().trim().max(100).optional();

module.exports = { text, optionalText, number, optionalNumber, list, id, date, phone, email, search };
