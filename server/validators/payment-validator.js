const { z } = require('zod');
const { STATUSES, PROVIDERS } = require('../models/payment-model');
const { STATUSES: REFUND_STATUSES } = require('../models/refund-model');
const { text } = require('./common');

const payBookingSchema = z.object({
  provider: z.enum(['esewa', 'khalti'], { error: 'Choose a payment method' }),
});

const verifyPaymentSchema = z.object({ transactionId: z.uuid('Invalid payment') });

const paymentFilterSchema = z.object({
  status: z.enum(STATUSES).optional(),
  provider: z.enum(PROVIDERS).optional(),
  review: z.literal('true').optional(),
});

const refundFilterSchema = z.object({ status: z.enum(REFUND_STATUSES).optional() });

const closeRefundSchema = z.object({
  status: z.enum(['completed', 'rejected']),
  // The gateway's refund id, or the reason for a rejection.
  reference: text('Reference', 200),
});

const verifyTicketSchema = z.object({ code: text('Ticket code'), checkIn: z.boolean().default(false) });

module.exports = {
  payBookingSchema, verifyPaymentSchema, paymentFilterSchema, refundFilterSchema, closeRefundSchema,
  verifyTicketSchema,
};
