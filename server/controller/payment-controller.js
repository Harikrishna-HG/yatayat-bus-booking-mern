const Payment = require('../models/payment-model');
const Refund = require('../models/refund-model');
const HttpError = require('../utils/http-error');
const idParam = require('../utils/object-id');
const { parseQuery } = require('../utils/query');
const sendPage = require('../utils/send-page');
const audit = require('../services/audit-service');
const paymentService = require('../services/payment-service');
const { closeRefund } = require('../services/refund-service');
const { paymentFilterSchema, refundFilterSchema } = require('../validators/payment-validator');

const listMethods = async (req, res) => {
  const gateways = await paymentService.listGateways();
  res.json(gateways.filter(({ available }) => available).map(({ id, name }) => ({ id, name })));
};

// Called when the customer comes back from the gateway, and while the page waits for an answer.
const verifyPayment = async (req, res) => {
  const { payment, booking } = await paymentService.verifyPayment(req.body.transactionId, req.user);
  res.json({
    payment: { status: payment.status, provider: payment.provider, amount: payment.amount, needsReview: payment.needsReview },
    booking,
  });
};

const withBooking = { path: 'booking', select: 'reference passengerName status' };

const listPayments = (req, res) => {
  const { status, provider, review } = parseQuery(paymentFilterSchema, req.query);
  return sendPage(
    req, res, Payment,
    { ...req.scope, ...(status && { status }), ...(provider && { provider }), ...(review && { needsReview: true }) },
    { populate: [withBooking] },
  );
};

const recheckPayment = async (req, res) => {
  const payment = await Payment.findById(idParam(req, 'Payment not found'));
  if (!payment) throw new HttpError(404, 'Payment not found');
  const settled = await paymentService.settlePayment(payment);
  await audit(req, 'check again', 'payment', payment._id, { from: payment.status, to: settled.status });
  res.json(settled);
};

const listRefunds = (req, res) => {
  const { status } = parseQuery(refundFilterSchema, req.query);
  return sendPage(req, res, Refund, { ...req.scope, ...(status && { status }) }, {
    populate: [withBooking, { path: 'payment', select: 'provider providerRef transactionId amount' }],
  });
};

const processRefund = async (req, res) => {
  const refund = await closeRefund(idParam(req, 'Refund not found'), req.body, req.user);
  await audit(req, refund.status, 'refund', refund._id, { amount: refund.amount, reference: refund.reference });
  res.json(refund);
};

module.exports = { listMethods, verifyPayment, listPayments, recheckPayment, listRefunds, processRefund };
