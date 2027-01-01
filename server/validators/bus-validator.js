const { z } = require('zod');
const { text, optionalText, number, list, id, search } = require('./common');
const { TEMPLATES } = require('../utils/seat-layout');

const seatNumber = z.number().int().min(1).max(200);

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
  name: optionalText('Name'),
  // Only admins can choose the company. For bus company staff it is always their own.
  operator: id('bus company').nullable().optional(),
  template: z.enum([...TEMPLATES, 'custom']).optional(),
  // Only for the custom template: rows of seat numbers, with null for a gap.
  decks: z
    .array(
      z.object({
        name: text('Deck name', 30),
        rows: z.array(z.array(seatNumber.nullable()).min(1).max(8)).min(1).max(40),
      }),
    )
    .min(1)
    .max(2)
    .optional(),
  disabledSeats: z.array(seatNumber).max(200).optional(),
  amenities: list('Amenity').optional(),
  images: z.array(z.url({ protocol: /^https$/, error: 'Image links must start with https://' }).max(500)).max(8).optional(),
  status: z.enum(['active', 'maintenance', 'retired']).optional(),
});

const busFilterSchema = z.object({ search });

module.exports = { busSchema, busFilterSchema };
