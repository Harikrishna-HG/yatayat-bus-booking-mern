const { z } = require('zod');
const admin = require('../validators/admin-validator');
const auth = require('../validators/auth-validator');
const booking = require('../validators/booking-validator');
const { busSchema, busFilterSchema } = require('../validators/bus-validator');
const { contactSchema } = require('../validators/contact-validator');
const payment = require('../validators/payment-validator');

// Every route: method, path, who may call it, what it does, and its input.
// test/openapi.test.js fails when a route is missing here or no longer exists.
const PAGED = z.object({ page: z.number().int().min(1).optional(), limit: z.number().int().min(1).max(100).optional() });

const ROUTES = [
  ['get', '/openapi.json', 'public', 'This description'],
  ['get', '/settings', 'public', 'Booking and cancellation rules'],

  ['get', '/auth', 'public', 'Welcome text'],
  ['get', '/auth/me', 'public', 'The signed-in user, or null'],
  ['post', '/auth/register', 'public', 'Create an account', { body: auth.signupSchema }],
  ['post', '/auth/login', 'public', 'Log in. Answers 401 with extraDetails MFA_REQUIRED when a code is needed', { body: auth.loginSchema }],
  ['post', '/auth/logout', 'public', 'Log out on this device'],
  ['post', '/auth/forgot-password', 'public', 'Email a reset link', { body: auth.forgotSchema }],
  ['post', '/auth/reset-password', 'public', 'Set a new password with the emailed code', { body: auth.resetSchema }],
  ['post', '/auth/verify-email', 'public', 'Confirm an email address', { body: auth.verifyEmailSchema }],
  ['post', '/auth/verify-email/send', 'user', 'Send the confirmation email again'],
  ['put', '/auth/profile', 'user', 'Change name and phone', { body: auth.profileSchema }],
  ['post', '/auth/password', 'user', 'Change the password and sign out other devices', { body: auth.passwordSchema }],
  ['post', '/auth/logout-all', 'user', 'Log out on every device'],
  ['post', '/auth/mfa/start', 'user', 'Get a secret for an authenticator app', { body: auth.mfaStartSchema }],
  ['post', '/auth/mfa', 'user', 'Turn two-step login on or off', { body: auth.mfaSchema }],

  ['post', '/form/contact', 'public', 'Send a contact message', { body: contactSchema }],
  ['get', '/form/contact', 'admin', 'Contact messages, newest first', { query: PAGED }],

  ['get', '/bus', 'public', 'Buses', { query: PAGED }],
  ['get', '/bus/{id}', 'public', 'One bus with its seat layout'],
  ['get', '/bus/{id}/reviews', 'public', 'Reviews of a bus', { query: PAGED }],
  ['post', '/bus', 'staff', 'Add a bus', { body: busSchema }],
  ['put', '/bus/{id}', 'staff', 'Change a bus', { body: busSchema }],
  ['delete', '/bus/{id}', 'staff', 'Delete a bus without upcoming trips'],

  ['get', '/routes', 'public', 'Routes'],
  ['get', '/routes/popular', 'public', 'Most booked routes with upcoming trips'],
  ['post', '/routes', 'admin', 'Add a route', { body: booking.routeSchema }],
  ['put', '/routes/{id}', 'admin', 'Change a route', { body: booking.routeSchema }],
  ['delete', '/routes/{id}', 'admin', 'Delete a route without upcoming trips'],

  ['get', '/trips', 'public', 'Trips on one route and day that can still be booked', { query: booking.tripSearchSchema }],
  ['get', '/trips/{id}', 'public', 'One trip with its seat map'],
  ['post', '/trips', 'staff', 'Add a trip, or several with "repeat"', { body: booking.tripSchema }],
  ['put', '/trips/{id}', 'staff', 'Change fare, or the time while nobody has booked', { body: booking.tripUpdateSchema }],
  ['post', '/trips/{id}/cancel', 'staff', 'Cancel a trip and its bookings'],

  ['post', '/bookings', 'user', 'Hold seats until they are paid', { body: booking.bookingSchema }],
  ['get', '/bookings/mine', 'user', 'My bookings', { query: booking.myBookingsSchema.extend(PAGED.shape) }],
  ['get', '/bookings/{id}', 'user', 'One of my bookings'],
  ['post', '/bookings/{id}/pay', 'user', 'Start a payment', { body: payment.payBookingSchema }],
  ['post', '/bookings/{id}/cancel', 'user', 'Cancel my booking. Staff can cancel those of their company'],
  ['get', '/bookings/{id}/ticket', 'user', 'Ticket with its QR image'],
  ['get', '/bookings/{id}/ticket.pdf', 'user', 'Ticket as PDF'],
  ['post', '/bookings/{id}/review', 'user', 'Review a finished trip', { body: booking.reviewSchema }],

  ['get', '/payments/methods', 'public', 'Payment methods that can be used now'],
  ['post', '/payments/verify', 'user', 'Ask the gateway what happened to a payment', { body: payment.verifyPaymentSchema }],

  ['get', '/admin/stats', 'staff', 'Dashboard totals'],
  ['get', '/admin/analytics', 'staff', 'Chart data', { query: admin.chartsSchema }],
  ['get', '/admin/buses', 'staff', 'Buses the caller manages', { query: PAGED.extend(busFilterSchema.shape) }],
  ['get', '/admin/trips', 'staff', 'Trips. Upcoming ones start with the next, others with the latest', { query: PAGED.extend(booking.tripFilterSchema.shape) }],
  ['get', '/admin/trips/{id}', 'staff', 'Passenger list of a trip'],
  ['get', '/admin/bookings', 'staff', 'Bookings', { query: booking.bookingFilterSchema.extend(PAGED.shape) }],
  ['get', '/admin/bookings/{id}', 'staff', 'One booking with payments and refunds'],
  ['post', '/admin/bookings/{id}/cash', 'staff', 'Record a cash payment and confirm the booking'],
  ['post', '/admin/tickets/verify', 'staff', 'Check a ticket, and board the passenger with checkIn', { body: payment.verifyTicketSchema }],
  ['get', '/admin/payments', 'staff', 'Payments', { query: payment.paymentFilterSchema.extend(PAGED.shape) }],
  ['get', '/admin/refunds', 'staff', 'Refunds', { query: payment.refundFilterSchema.extend(PAGED.shape) }],
  ['get', '/admin/reviews', 'staff', 'Reviews', { query: PAGED }],
  ['get', '/admin/system', 'admin', 'What needs attention'],
  ['get', '/admin/users', 'admin', 'Users', { query: admin.userFilterSchema.extend(PAGED.shape) }],
  ['put', '/admin/users/{id}', 'admin', 'Change role, company or status', { body: admin.userUpdateSchema }],
  ['get', '/admin/operators', 'admin', 'Bus companies', { query: PAGED }],
  ['post', '/admin/operators', 'admin', 'Add a bus company', { body: admin.operatorSchema }],
  ['put', '/admin/operators/{id}', 'admin', 'Change or suspend a bus company', { body: admin.operatorSchema }],
  ['post', '/admin/payments/{id}/check', 'admin', 'Ask the gateway about a payment again'],
  ['post', '/admin/refunds/{id}', 'admin', 'Mark a refund as paid back or rejected', { body: payment.closeRefundSchema }],
  ['put', '/admin/reviews/{id}', 'admin', 'Hide or show a review', { body: admin.hideReviewSchema }],
  ['get', '/admin/settings', 'admin', 'Platform settings'],
  ['put', '/admin/settings', 'admin', 'Change the platform settings', { body: admin.settingsSchema }],
  ['get', '/admin/audit-log', 'admin', 'Who changed what', { query: admin.auditFilterSchema.extend(PAGED.shape) }],
];

const toSchema = (schema) => {
  const { $schema, ...json } = z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' });
  return json;
};

const toOperation = ([, path, access, summary, { body, query } = {}]) => {
  const fromPath = [...path.matchAll(/{(\w+)}/g)].map(([, name]) => ({
    name, in: 'path', required: true, schema: { type: 'string' },
  }));
  const queryJson = query && toSchema(query);
  const fromQuery = Object.entries(queryJson?.properties ?? {}).map(([name, schema]) => ({
    name, in: 'query', required: queryJson.required?.includes(name) ?? false, schema,
  }));
  return {
    summary,
    tags: [path.split('/')[1]],
    'x-access': access,
    parameters: [...fromPath, ...fromQuery],
    ...(access !== 'public' && { security: [{ session: [] }] }),
    ...(body && { requestBody: { required: true, content: { 'application/json': { schema: toSchema(body) } } } }),
    responses: {
      '2XX': { description: 'Success' },
      '4XX': { description: 'The request was refused', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
    },
  };
};

let cached;
const buildOpenApi = () => {
  if (cached) return cached;
  const paths = {};
  for (const route of ROUTES) (paths[route[1]] ??= {})[route[0]] = toOperation(route);
  cached = {
    openapi: '3.1.0',
    info: {
      title: 'Yatayat API',
      version: '1.0.0',
      description: 'Lists are plain arrays. The header X-Total-Count holds the total. Times with a zone are UTC; date and time fields are Nepal time. Amounts are Nepalese rupees.',
    },
    servers: [{ url: '/api/v1' }],
    paths,
    components: {
      securitySchemes: { session: { type: 'apiKey', in: 'cookie', name: 'yatayat_session' } },
      schemas: {
        Error: {
          type: 'object',
          required: ['message'],
          properties: { message: { type: 'string' }, extraDetails: { type: 'string' }, requestId: { type: 'string' } },
        },
      },
    },
  };
  return cached;
};

module.exports = buildOpenApi;
