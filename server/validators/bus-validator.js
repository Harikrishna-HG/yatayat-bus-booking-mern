const { z } = require('zod');

const text = (label) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(100, `${label} must be at most 100 characters long`);

// HTML forms send numbers as strings. An empty string must not become 0.
const number = (label) =>
  z.preprocess(
    (value) => (typeof value === 'string' ? (value.trim() === '' ? undefined : Number(value)) : value),
    z.number({ error: `${label} must be a number` }),
  );

const busSchema = z.object({
  busnumber: text('Bus number'),
  bustype: text('Bus type'),
  category: text('Category'),
  price: number('Price').pipe(z.number().min(0, 'Price cannot be negative').max(1_000_000, 'Price is too high')),
  contact: number('Contact').pipe(
    z.number().int('Enter a valid contact number').min(100_000, 'Enter a valid contact number').max(999_999_999_999_999, 'Enter a valid contact number'),
  ),
  seats: number('Seats').pipe(
    z.number().int('Seats must be a whole number').min(0, 'Seats cannot be negative').max(200, 'Seats is too high'),
  ),
});

const busListSchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(100),
});

module.exports = { busSchema, busListSchema };
