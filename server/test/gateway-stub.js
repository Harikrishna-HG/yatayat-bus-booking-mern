// A stand-in for the eSewa and Khalti servers, for automated tests only. It answers in the
// documented formats. It proves our side of the conversation, not that the real gateways agree.
const http = require('node:http');
const { sign } = require('../services/payments/esewa');

const ESEWA_KEY = 'esewa-test-key';
const KHALTI_KEY = 'khalti-test-key';

const readBody = async (req) => {
  let body = '';
  for await (const chunk of req) body += chunk;
  return body;
};

const startGateway = async (port = 0) => {
  // By our transaction id (eSewa) or by pidx (Khalti): { status, amount, returnUrl }
  const payments = new Map();
  const state = { down: false, lookups: 0 };

  const html = (res, title, id) => {
    res.setHeader('Content-Type', 'text/html');
    res.end(`<!doctype html><title>${title}</title><h1>${title}</h1>
      <a href="/finish?id=${id}&paid=1">Pay now</a> <a href="/finish?id=${id}&paid=0">Cancel payment</a>`);
  };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://gateway');
    const json = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    const body = await readBody(req);
    if (url.pathname === '/favicon.ico') {
      res.writeHead(204);
      return res.end();
    }
    if (state.down) return json(503, { error_message: 'Service is currently unavailable' });

    if (url.pathname === '/esewa/api/epay/main/v2/form') {
      const fields = Object.fromEntries(new URLSearchParams(body));
      if (sign(fields, ESEWA_KEY) !== fields.signature) return json(400, { message: 'Invalid payload signature.' });
      payments.set(fields.transaction_uuid, {
        status: 'PENDING', amount: Number(fields.total_amount), returnUrl: fields.success_url, paid: 'COMPLETE', cancelled: 'CANCELED',
      });
      return html(res, 'eSewa test', fields.transaction_uuid);
    }
    if (url.pathname === '/esewa/api/epay/transaction/status/') {
      state.lookups += 1;
      const id = url.searchParams.get('transaction_uuid');
      const payment = payments.get(id);
      return json(200, {
        product_code: url.searchParams.get('product_code'), transaction_uuid: id,
        total_amount: payment?.amount ?? Number(url.searchParams.get('total_amount')),
        status: payment?.status ?? 'NOT_FOUND', ref_id: payment?.status === 'COMPLETE' ? '0007G36' : null,
      });
    }
    if (url.pathname.startsWith('/khalti/epayment/')) {
      if (req.headers.authorization !== `Key ${KHALTI_KEY}`) return json(401, { detail: 'Invalid token.' });
      const input = JSON.parse(body);
      if (url.pathname.endsWith('/initiate/')) {
        const pidx = `pidx${payments.size + 1}x${Date.now()}`;
        payments.set(pidx, { status: 'Initiated', amount: input.amount, returnUrl: input.return_url, paid: 'Completed', cancelled: 'User canceled' });
        return json(200, { pidx, payment_url: `http://127.0.0.1:${server.address().port}/khalti-page?id=${pidx}`, expires_in: 1800 });
      }
      state.lookups += 1;
      const payment = payments.get(input.pidx);
      if (!payment) return json(404, { detail: 'Not found.' });
      const refused = ['User canceled', 'Expired'].includes(payment.status);
      return json(refused ? 400 : 200, { pidx: input.pidx, total_amount: payment.amount, status: payment.status, transaction_id: null, fee: 0, refunded: false });
    }
    if (url.pathname === '/khalti-page') return html(res, 'Khalti test', url.searchParams.get('id'));
    if (url.pathname === '/finish') {
      const payment = payments.get(url.searchParams.get('id'));
      payment.status = url.searchParams.get('paid') === '1' ? payment.paid : payment.cancelled;
      res.writeHead(302, { Location: `${payment.returnUrl}?status=${encodeURIComponent(payment.status)}` });
      return res.end();
    }
    return json(404, {});
  });
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    state,
    // `set(id, 'COMPLETE', 500)`: what the gateway will say about this payment.
    set: (id, status, amount) => payments.set(id, { ...payments.get(id), status, ...(amount !== undefined && { amount }) }),
    close: () => new Promise((resolve) => server.close(resolve)),
  };
};

module.exports = { startGateway, ESEWA_KEY, KHALTI_KEY };
