const { getConfig } = require('../../config/env');
const { toPaisa } = require('../../utils/money');

// Khalti web checkout (KPG-2): https://docs.khalti.com/khalti-epayment/
const HOSTS = { sandbox: 'https://dev.khalti.com/api/v2', production: 'https://khalti.com/api/v2' };
const TIMEOUT_MS = 10_000;
const MIN_PAISA = 1000;

const STATES = {
  completed: 'success',
  pending: 'pending',
  initiated: 'pending',
  expired: 'failed',
  'user canceled': 'cancelled',
  refunded: 'refunded',
  'partially refunded': 'refunded',
};

const settings = () => {
  const { mode, testUrl, khalti } = getConfig().payments;
  return { secretKey: khalti.secretKey, host: testUrl ? `${testUrl}/khalti` : HOSTS[mode] };
};

const isConfigured = () => Boolean(settings().secretKey);

const call = async (path, body) => {
  const { secretKey, host } = settings();
  const response = await fetch(`${host}${path}`, {
    method: 'POST',
    headers: { Authorization: `Key ${secretKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return { response, body: await response.json().catch(() => null) };
};

const initiate = async ({ payment, booking, returnUrl }) => {
  const amount = toPaisa(payment.amount);
  if (amount < MIN_PAISA) throw new Error('Khalti does not accept less than Rs. 10');
  const { response, body } = await call('/epayment/initiate/', {
    return_url: returnUrl,
    website_url: getConfig().clientUrl,
    amount,
    purchase_order_id: payment.transactionId,
    purchase_order_name: `Bus ticket ${booking.reference}`,
  });
  if (!response.ok || !body?.pidx || !body.payment_url) throw new Error(`Khalti initiate answered ${response.status}`);
  return { providerRef: body.pidx, checkout: { method: 'GET', url: body.payment_url } };
};

const lookup = async (payment) => {
  if (!payment.providerRef) return { state: 'not_found', gatewayStatus: 'NOT_STARTED' };
  const { response, body } = await call('/epayment/lookup/', { pidx: payment.providerRef });
  const state = STATES[String(body?.status).toLowerCase()];
  // Expired and cancelled payments come back as 400 with a normal body.
  if (!state || (!response.ok && response.status !== 400)) throw new Error(`Khalti lookup answered ${response.status}`);
  if (body.pidx !== payment.providerRef) throw new Error('Khalti answered about a different transaction');
  return { state, gatewayStatus: body.status, amountPaisa: Number(body.total_amount) };
};

module.exports = { name: 'Khalti', isConfigured, initiate, lookup };
