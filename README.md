# Yatayat

An online bus ticket booking and transport management system for Nepal, built with MongoDB, Express, React and Node.js. Fares are in Nepalese rupees and travel times are Nepal time.

| Part | Folder | Local address |
|---|---|---|
| Customer website (React, Vite, Tailwind CSS) | `client/` | http://localhost:5173 |
| Admin panel for administrators and bus company staff | `server/Admin/` | http://localhost:5174 |
| API (Express, Mongoose) | `server/` | http://localhost:5000 |
| Browser tests (Playwright) | `e2e/` | |

## What it does

- **Customers** search trips, choose seats on a seat map, pay, get a ticket with a QR code and PDF, cancel under clear rules, and review finished trips.
- **Bus company staff** manage their own buses and trips, take cash, check tickets and see their own passengers, payments and figures.
- **Administrators** manage everything: routes, companies, users, refunds, reviews, settings and the activity log.

Seats are claimed in one atomic database update, so a seat is never sold twice. A booking is confirmed only after the server has asked the payment gateway itself, or after staff record cash.

**Online payment is off until you add gateway keys.** Until then only cash recorded by staff confirms a booking. Email is off until you add an SMTP server. See the [list of open points](docs/PROJECT_AUDIT.md#open).

## Run it locally

You need Node.js 22.12 or newer and a MongoDB database.

1. Create `server/.env` from `server/.env.example` and fill in `MONGODB_URI` and `JWT_SECRET_KEY`.
2. Create the database indexes:

   ```sh
   cd server && npm ci && npm run db:indexes -- --apply
   ```

3. Start each part in its own terminal:

   ```sh
   cd server && npm run dev
   cd client && npm ci && npm run dev
   cd server/Admin && npm ci && npm run dev
   ```

4. Sign up on the customer website, then make that account an administrator:

   ```sh
   cd server && npm run admin:grant -- you@example.com
   ```

5. In the admin panel add a bus, a route and a trip. The trip can then be booked.

**Updating from an older version?** Make a backup, then follow [Update an existing database](docs/DATABASE.md#update-an-existing-database).

To look around with sample data instead, run `node test/dev-stack.js` in `server/`. It starts a throw-away database and a stand-in payment gateway on port 5100. See [TESTING.md](docs/TESTING.md#try-it-with-sample-data).

## Commands

| Folder | Command | What it does |
|---|---|---|
| `server/` | `npm start` | Starts the API |
| `server/` | `npm run dev` | Starts the API and restarts it on changes |
| `server/` | `npm test` | Runs the API tests on a temporary MongoDB. The first run downloads MongoDB |
| `server/` | `npm run db:indexes` | Looks for duplicate emails. Add `-- --apply` to create the indexes |
| `server/` | `npm run db:migrate` | Reports old data that needs an update. Add `-- --apply` to update it |
| `server/` | `npm run admin:grant -- EMAIL` | Makes an account an administrator. `admin:revoke` undoes it |
| `server/` | `npm run mfa:reset -- EMAIL` | Turns two-step login off for someone who lost their phone |
| `client/`, `server/Admin/` | `npm run build` | Builds the site into `dist/` |
| all but `e2e/` | `npm run lint` | Checks the code |
| `e2e/` | `npm test` | Runs the browser tests |

## Settings

Every variable of the API is explained in [server/.env.example](server/.env.example), with a table of what changes between development, staging and production. Booking and cancellation rules are not variables: an administrator changes them under **Settings**.

Both websites have one variable, `VITE_API_BASE_URL`. It is public, so never put a secret in a `VITE_` variable.

## Documentation

| Document | Contents |
|---|---|
| [ARCHITECTURE](docs/ARCHITECTURE.md) | How the parts fit together and why |
| [API](docs/API.md) | Requests, errors, paging and the list of routes |
| [DATABASE](docs/DATABASE.md) | Collections, indexes, updates and backups |
| [AUTHENTICATION](docs/AUTHENTICATION.md) | Accounts, sessions and roles |
| [BOOKING_FLOW](docs/BOOKING_FLOW.md) | Seats, holds, cancellation and tickets |
| [PAYMENT_INTEGRATION](docs/PAYMENT_INTEGRATION.md) | eSewa, Khalti, cash and refunds |
| [SECURITY](docs/SECURITY.md) | Protection, known limits, rotating secrets |
| [TESTING](docs/TESTING.md) | Tests and measured results |
| [DEPLOYMENT](docs/DEPLOYMENT.md) | Going live, monitoring, rolling back |
| [PROJECT_AUDIT](docs/PROJECT_AUDIT.md) | What was found, fixed and still open |

## Troubleshooting

- **The API exits with "Invalid environment configuration".** The message lists the variables to fix.
- **"Cannot reach the server" in the browser.** The API is not running, `VITE_API_BASE_URL` is wrong, or the website address is not in `CLIENT_URL` or `ADMIN_URL`.
- **Login succeeds but you are logged out after a reload.** The browser rejected the cookie. Production needs HTTPS. Also check `COOKIE_SAMESITE`.
- **Everyone gets "Too many requests".** Set `TRUST_PROXY` to the number of proxies in front of the API.
- **"No payment method is available".** No gateway keys are set, or the method is switched off under Settings.
- **No email arrives.** `SMTP_URL` is empty. In development the message is printed in the API's terminal instead.
