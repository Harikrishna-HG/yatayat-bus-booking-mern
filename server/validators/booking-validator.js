const { z } = require('zod');
const { MAX_SEATS_PER_TRIP } = require('../config/booking');

const place = (label) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(100, `${label} must be at most 100 characters long`);

const id = (label) => z.string({ error: `Choose a ${label}` }).regex(/^[a-f\d]{24}$/i, `Choose a ${label}`);

const date = z.iso.date('Enter a valid date');

const routeSchema = z
  .object({ from: place('Starting place'), to: place('Destination') })
  .refine((route) => route.from.toLowerCase() !== route.to.toLowerCase(), 'The two places must be different');

const tripSchema = z.object({
  busId: id('bus'),
  routeId: id('route'),
  date,
  time: z.string({ error: 'Enter a valid time' }).regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter a valid time'),
  price: z.preprocess(
    (value) => (typeof value === 'string' ? (value.trim() === '' ? undefined : Number(value)) : value),
    z.number({ error: 'Price must be a number' }).min(0, 'Price cannot be negative').max(1_000_000, 'Price is too high'),
  ),
});

const tripSearchSchema = z.object({ from: place('Starting place'), to: place('Destination'), date });

const bookingSchema = z.object({
  tripId: id('trip'),
  seats: z
    .array(z.number().int().min(1), { error: 'Choose at least one seat' })
    .min(1, 'Choose at least one seat')
    .max(MAX_SEATS_PER_TRIP, `You can book at most ${MAX_SEATS_PER_TRIP} seats on a trip`)
    .refine((seats) => new Set(seats).size === seats.length, 'Choose each seat only once'),
  passengerName: z
    .string({ error: 'Passenger name is required' })
    .trim()
    .min(1, 'Passenger name is required')
    .max(100, 'Passenger name must be at most 100 characters long'),
  phone: z
    .string({ error: 'Phone is required' })
    .trim()
    .min(10, 'Phone must be at least 10 characters long')
    .max(20, 'Phone must be at most 20 characters long')
    .regex(/^\+?[\d\s()-]+$/, 'Enter a valid phone number'),
});

const bookingFilterSchema = z.object({ status: z.enum(['pending', 'confirmed', 'cancelled']).optional() });

module.exports = { routeSchema, tripSchema, tripSearchSchema, bookingSchema, bookingFilterSchema };
