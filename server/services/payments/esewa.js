const crypto = require('crypto');
const { getConfig } = require('../../config/env');
const { toPaisa } = require('../../utils/money');

// eSewa ePay v2: https://developer.esewa.com.np/pages/Epay
// Where each detail was checked is listed in docs/PAYMENT_INTEGRATION.md.
const HOSTS = {
  sandbox: { form: 'https://rc-epay.esewa.com.np', status: 'https://rc.esewa.com.np' },
  production: { form: 'https://epay.esewa.com.np', status: 'https://esewa.com.np' },
};
const SIGNED_FIELDS = ['total_amount', 'transaction_uuid', 'product_code'];
const TIMEOUT_MS = 10_000;

const STATES = {
  COMPLETE: 'success',
  PENDING: 'pending',
  AMBIGUOUS: 'pending',
  NOT_FOUND: 'not_found',
  CANCELED: 'cancelled',
  FULL_REFUND: 'refunded',
  PARTIAL_REFUND: 'refunded',
};

const settings = () => {
  const { mode, testUrl, esewa } = getConfig().payments;
  const hosts = testUrl ? { form: `${testUrl}/esewa`, status: `${testUrl}/esewa` } : HOSTS[mode];
  return { ...esewa, ...hosts };
};

const isConfigured = () => Boolean(settings().productCode && settings().secretKey);

const sign = (fields, secretKey) => {
  const message = SIGNED_FIELDS.map((name) => `${name}=${fields[name]}`).join(',');
  return crypto.createHmac('sha256', secretKey).update(message).digest('base64');
};

// The browser sends these fields to eSewa as a form.
const initiate = async ({ payment, returnUrl }) => {
  const { productCode, secretKey, form } = settings();
  const fields = {
    amount: String(payment.amount),
    tax_amount: '0',
    product_service_charge: '0',
    product_delivery_charge: '0',
    total_amount: String(payment.amount),
    transaction_uuid: payment.transactionId,
    product_code: productCode,
    success_url: returnUrl,
    failure_url: returnUrl,
    signed_field_names: SIGNED_FIELDS.join(','),
  };
  return {
    checkout: { method: 'POST', url: `${form}/api/epay/main/v2/form`, fields: { ...fields, signature: sign(fields, secretKey) } },
  };
};

const lookup = async (payment) => {
  const { productCode, status } = settings();
  const query = new URLSearchParams({
    product_code: productCode,
    total_amount: String(payment.amount),
    transaction_uuid: payment.transactionId,
  });
  const response = await fetch(`${status}/api/epay/transaction/status/?${query}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`eSewa status check answered ${response.status}`);
  const body = await response.json();
  if (!body || !STATES[body.status]) throw new Error('eSewa status check gave an unknown answer');
  if (body.transaction_uuid !== undefined && body.transaction_uuid !== payment.transactionId) {
    throw new Error('eSewa answered about a different transaction');
  }
  return {
    state: STATES[body.status],
    gatewayStatus: body.status,
    // "1,000.0" is one of the formats eSewa uses.
    amountPaisa: toPaisa(String(body.total_amount ?? '').replaceAll(',', '')),
    providerRef: body.ref_id ? String(body.ref_id) : undefined,
  };
};

module.exports = { name: 'eSewa', isConfigured, initiate, lookup, sign };
