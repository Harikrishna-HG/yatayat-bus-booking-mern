const { z } = require('zod');
const { MAX_SEATS_PER_TRIP } = require('../config/booking');
const { text, list, id, phone, email, search } = require('./common');

const operatorSchema = z.object({
  name: text('Name'),
  phone,
  email: z.union([z.literal(''), email]).default(''),
  status: z.enum(['active', 'suspended']).default('active'),
});

const userFilterSchema = z.object({ search, role: z.enum(['customer', 'operator', 'admin']).optional() });

const userUpdateSchema = z
  .object({
    role: z.enum(['customer', 'operator', 'admin']),
    operator: id('bus company').nullable().default(null),
    status: z.enum(['active', 'suspended']),
  })
  .refine((user) => user.role !== 'operator' || user.operator, 'Choose a bus company');

const whole = (min, max) => z.number().int().min(min).max(max);

const settingsSchema = z
  .object({
    holdMinutes: whole(1, 60),
    paymentMinutes: whole(5, 120),
    maxSeatsPerBooking: whole(1, MAX_SEATS_PER_TRIP),
    fullRefundHours: whole(0, 720),
    partialRefundHours: whole(0, 720),
    partialRefundPercent: whole(0, 100),
    esewaEnabled: z.boolean(),
    khaltiEnabled: z.boolean(),
    busCategories: list('Category', 30).min(1, 'Add at least one category'),
    supportPhone: z.string().trim().max(30),
    supportEmail: z.union([z.literal(''), email]),
  })
  .refine((s) => s.partialRefundHours <= s.fullRefundHours, 'The part refund limit cannot be longer than the full one');

const chartsSchema = z.object({ days: z.coerce.number().int().min(7).max(90).default(30) });
const auditFilterSchema = z.object({ entity: z.string().regex(/^[a-z]{1,30}$/).optional() });
const hideReviewSchema = z.object({ hidden: z.boolean() });

module.exports = {
  operatorSchema, userFilterSchema, userUpdateSchema, settingsSchema, chartsSchema, auditFilterSchema,
  hideReviewSchema,
};
