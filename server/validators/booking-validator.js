const { z } = require('zod');
const { MAX_SEATS_PER_TRIP } = require('../config/booking');
const { STATUSES } = require('../models/booking-model');
const { text, optionalText, number, optionalNumber, list, id, date, phone, search } = require('./common');

const routeSchema = z
  .object({
    from: text('Starting place'),
    to: text('Destination'),
    stops: list('Stop').optional(),
    boardingPoints: list('Boarding point').optional(),
    distanceKm: optionalNumber('Distance', 1, 5000),
    durationMinutes: optionalNumber('Travel time', 1, 5 * 24 * 60),
    status: z.enum(['active', 'inactive']).optional(),
  })
  .refine((route) => route.from.toLowerCase() !== route.to.toLowerCase(), 'The two places must be different');

const tripTimes = {
  date,
  time: z.string({ error: 'Enter a valid time' }).regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter a valid time'),
  price: number('Price').pipe(z.number().min(0, 'Price cannot be negative').max(1_000_000, 'Price is too high')),
  durationMinutes: optionalNumber('Travel time', 1, 5 * 24 * 60),
  boardingPoints: list('Boarding point').optional(),
};

const tripSchema = z.object({
  busId: id('bus'),
  routeId: id('route'),
  ...tripTimes,
  repeat: z
    .object({
      until: date,
      days: z.array(z.number().int().min(0).max(6)).min(1, 'Choose at least one day').max(7),
    })
    .optional(),
});

const tripUpdateSchema = z.object(tripTimes);

const tripFilterSchema = z.object({
  view: z.enum(['upcoming', 'past', 'cancelled']).optional(),
  date: date.optional(),
  search,
});

const tripSearchSchema = z.object({
  from: text('Starting place'),
  to: text('Destination'),
  date,
  passengers: optionalNumber('Passengers', 1, MAX_SEATS_PER_TRIP),
});

const bookingSchema = z.object({
  tripId: id('trip'),
  seats: z
    .array(z.number().int().min(1), { error: 'Choose at least one seat' })
    .min(1, 'Choose at least one seat')
    .max(MAX_SEATS_PER_TRIP, `You can book at most ${MAX_SEATS_PER_TRIP} seats on a trip`)
    .refine((seats) => new Set(seats).size === seats.length, 'Choose each seat only once'),
  passengerName: text('Passenger name'),
  phone,
  boardingPoint: optionalText('Boarding point'),
  // A random id made by the browser. Sending the same one again returns the same booking.
  requestId: z.uuid('Invalid request id').optional(),
});

const bookingFilterSchema = z.object({
  // `unpaid` and `lapsed` stand for two statuses each. See listAllBookings.
  status: z.enum([...STATUSES, 'unpaid', 'lapsed']).optional(),
  search,
  date: date.optional(), // day of travel
});

const myBookingsSchema = z.object({ view: z.enum(['upcoming', 'past', 'cancelled']).optional() });

const reviewSchema = z.object({
  rating: z.number({ error: 'Choose a rating' }).int().min(1, 'Choose a rating').max(5),
  comment: z.string().trim().max(1000, 'The comment must be at most 1000 characters long').default(''),
});

module.exports = {
  routeSchema, tripSchema, tripUpdateSchema, tripFilterSchema, tripSearchSchema, bookingSchema,
  bookingFilterSchema, myBookingsSchema, reviewSchema,
};
