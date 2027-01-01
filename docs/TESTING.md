# Testing

| Where | Command | What |
|---|---|---|
| `server/` | `npm test` | 112 tests of the API against a real, temporary MongoDB |
| `server/` | `npm run lint` | Code check |
| `client/`, `server/Admin/` | `npm run lint`, `npm run build` | Code check and build |
| `e2e/` | `npm test` | 20 tests in a real browser, 5 of them again at phone size |

None of them reads a `.env` file or can reach real data.

## API tests

They send real requests to the app. The first run downloads MongoDB. Run one file with `node --test test/booking.test.js`.

| File | Covers |
|---|---|
| `booking.test.js` | Seats, holds, cancellation, refunds rules, updating old data |
| `payment.test.js` | Both gateways, wrong amounts, late and repeated payments, gateways that are down |
| `staff.test.js` | Separation of companies, roles, layouts, repeating trips |
| `ticket.test.js` | Tickets, PDF, boarding, reviews |
| `auth.test.js`, `account.test.js` | Login, sessions, reset, two-step login |
| `api.test.js`, `openapi.test.js`, `config.test.js` | Limits, headers, errors, the API description, settings |

**Simultaneous use** is tested directly: 20 people want one seat and exactly one gets it. The same for overlapping seats, for a seat whose hold just ended, for one person booking in parallel, and for 20 payment callbacks at once.

## Browser tests

```sh
cd e2e && npm ci
npx playwright install chromium      # or use an installed browser: E2E_BROWSER=msedge npm test
npm test
```

They build both websites and start them with the API, a temporary database and a stand-in gateway. Covered: register, search, book, pay, ticket and cancel; a cancelled payment; two people wanting one seat; an administrator adding a route, bus and trip; staff taking cash and checking a ticket; an administrator closing a refund; two-step login; and every page at 320 to 1440 pixels. A test also fails when the browser logs an error.

The **stand-in gateway** (`server/test/gateway-stub.js`) answers in the format described by eSewa and Khalti. It shows that our side works, not that theirs does. The API refuses to use it in production.

## Try it with sample data

```sh
cd server && node test/dev-stack.js
cd client && npx vite build --outDir node_modules/.e2e && npx vite preview --outDir node_modules/.e2e --port 5273
cd server/Admin && npx vite build --outDir node_modules/.e2e && npx vite preview --outDir node_modules/.e2e --port 5274
```

Set `VITE_API_BASE_URL=http://localhost:5100` for both builds. Log in as `admin@example.com`, `red@example.com` (staff) or `asha@example.com` (customer) with the password `correct-horse`. Everything is gone when you stop it.

## Measured results

Measured on 1 January 2027 on one Windows laptop, with everything running on it. They show that nothing is badly wrong. They do not predict a real server.

**Lighthouse**, built websites, Edge, simulated slow phone:

| Page | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Home | 94 | 100 | 100 | 100 |
| Search results | 98 | 100 | 100 | 100 |
| Login | 97 | 100 | 100 | 100 |
| Admin login | 99 | 100 | 100 | 45, on purpose: search engines are asked to stay away |

Home shows its main content after 3.0 seconds on that simulated phone, just above the recommended 2.5. Without compression on the web server it takes 5.2 seconds and the score falls to 77, so keep `gzip` on.

**Accessibility:** axe found nothing on 72 page views, in light and dark colours, with the rules for WCAG 2.2 A and AA. Automatic checks find only part of all problems. Nobody has tried the site with a screen reader yet.

**Load**, 50 connections for 8 seconds:

| Request | Answers per second | Average | 97.5% faster than |
|---|---|---|---|
| Search trips | 517 | 96 ms | 154 ms |
| Popular routes | 1505 | 33 ms | |
