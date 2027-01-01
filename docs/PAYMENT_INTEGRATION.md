# Payments

> **Not tested with a real gateway yet.** The code follows the public documentation and passes its tests against a local stand-in. It has never talked to eSewa or Khalti, because that needs merchant accounts. Do the [sandbox test](#before-going-live) before accepting money.

## Turn a gateway on

Add its keys to the API's environment and restart. A gateway without keys is not offered.

| Variable | Where it comes from |
|---|---|
| `PAYMENT_MODE` | `sandbox` or `production`. In production the API refuses to start if keys are set and this is not |
| `ESEWA_PRODUCT_CODE`, `ESEWA_SECRET_KEY` | Your eSewa merchant account |
| `KHALTI_SECRET_KEY` | https://test-admin.khalti.com for sandbox, https://admin.khalti.com for production |

An administrator can switch each gateway off under **Settings** without a restart.

`PAYMENT_MODE=sandbox` on a public site would give real tickets for play money. Use it on a staging site only. The API writes a warning when it starts this way.

## How a payment works

1. The customer chooses a method. The API first checks any earlier attempt, so nobody is asked to pay twice.
2. It extends the hold, stores a payment with a new random id, and takes the amount from the booking. The browser's idea of the price is never used.
3. The browser goes to the gateway and comes back to `/payment/{id}`.
4. The API **asks the gateway itself** what happened. What the browser brings back is ignored.
5. Only a success with exactly the right amount confirms the booking. A different amount is marked for review and confirms nothing.

If the customer never comes back, the sweeper asks the gateway after 1, 2, 4, 8 minutes and so on, up to every 6 hours. After 72 hours without an answer the payment is marked for review.

Every successful payment ends in exactly one of two ways: it confirms its booking, or a refund is opened. Repeated and simultaneous callbacks change nothing, which a test checks with 20 at once.

| Payment status | Meaning |
|---|---|
| `pending`, `initiated` | Waiting for the customer or the gateway |
| `success` | The gateway confirmed it, or staff took cash |
| `failed`, `cancelled` | No money was taken, as far as the gateway says. If it later reports success, that counts |
| `refunded` | The whole amount was sent back. After a part refund it stays `success` |

## eSewa (ePay v2)

| Step | Request |
|---|---|
| Pay | The browser posts a form to `/api/epay/main/v2/form` on `rc-epay.esewa.com.np` (sandbox) or `epay.esewa.com.np` |
| Signature | HMAC-SHA256, in base64, of `total_amount=…,transaction_uuid=…,product_code=…` |
| Ask | `GET /api/epay/transaction/status/` on `rc.esewa.com.np` or `esewa.com.np` |

`COMPLETE` is a success. `PENDING` and `AMBIGUOUS` are asked again. `NOT_FOUND` counts as failed after an hour, because eSewa does not know a payment until its page is opened.

Source: https://developer.esewa.com.np/pages/Epay. The addresses and the signature were also compared with two independent libraries, [remotemerge/esewa-php-sdk](https://github.com/remotemerge/esewa-php-sdk) and [bivekk51/rust-neppayments](https://github.com/bivekk51/rust-neppayments). The signature that eSewa adds to its redirect is not used, because the status request decides.

## Khalti (KPG-2)

| Step | Request |
|---|---|
| Start | `POST /epayment/initiate/` on `dev.khalti.com/api/v2` (sandbox) or `khalti.com/api/v2`, with `Authorization: Key …` |
| Pay | The browser opens the `payment_url` from the answer |
| Ask | `POST /epayment/lookup/` with the `pidx` |

Amounts are in paisa, at least 1000 (Rs. 10). Only `Completed` is a success. Expired and cancelled payments come back with status 400 and a normal body.

Source: https://docs.khalti.com/khalti-epayment/

## Cash

Staff open a booking and choose **Record cash**. The payment is stored with the person who took it and written to the activity log. The seats must still be held, or still be free.

## Refunds

**The site never sends money back by itself.** The documentation available for both gateways did not describe a refund request clearly enough to rely on with real money.

1. A cancellation, or a payment that could not be used, opens a refund. There is at most one per payment.
2. An administrator sends the money back in the gateway's own dashboard, or in cash.
3. They close the refund with the gateway's reference, or reject it with a reason.

Check **Refunds** every day, and tell customers how long it takes.

## Payments that need a person

Administrators see these on the overview and under **Payments > Needs a look**: a wrong amount, no answer in 72 hours, or a refund the site did not expect. **Ask gateway** repeats the question. If the gateway's dashboard shows the money and the site does not confirm, refund it there.

## Before going live

With sandbox keys on a staging site, for each gateway:

- [ ] Pay, and get a ticket
- [ ] Cancel on the gateway's page, then pay successfully
- [ ] Pay, and close the browser before returning. The booking is confirmed within about two minutes
- [ ] Let the time run out without paying. The seats go back on sale
- [ ] Press back and reload after paying. Nothing changes
- [ ] Compare the amounts in the gateway's dashboard with the **Payments** page

Then repeat the first one with production keys and a small real amount, and refund it.

## Add another gateway

Write `services/payments/NAME.js` with `name`, `isConfigured()`, `initiate()` and `lookup()`, as the two existing files do. Add it to `gateways` in `payment-service.js`, to `PROVIDERS` in `payment-model.js`, to `payBookingSchema`, and to the settings.
