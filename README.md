# Yatayat

A bus booking website built with MongoDB, Express, React and Node.js.

| Part | Folder | Local address |
|---|---|---|
| Customer website (React, Vite, Tailwind CSS) | `client/` | http://localhost:5173 |
| Admin panel (React, Vite, Tailwind CSS) | `server/Admin/` | http://localhost:5174 |
| API (Express, Mongoose) | `server/` | http://localhost:5000 |

## What works today

- Sign up, log in and log out
- List buses
- Send a message through the contact form
- As an admin: add, edit and delete buses, read contact messages, and see totals for buses, messages and users

**Booking and payment are a demo.** The booking page shows two sample buses. It reserves nothing and takes no money. The booking and passenger tables in the admin panel also show sample data.

## Run it locally

You need Node.js 22.12 or newer and a MongoDB database.

1. Create `server/.env` from `server/.env.example` and fill in `MONGODB_URI` and `JWT_SECRET_KEY`.
2. Start each part in its own terminal:

   ```sh
   cd server && npm ci && npm run dev
   cd client && npm ci && npm run dev
   cd server/Admin && npm ci && npm run dev
   ```

3. Sign up on the customer website, then make that account an admin:

   ```sh
   cd server && npm run admin:grant -- you@example.com
   ```

## Commands

| Folder | Command | What it does |
|---|---|---|
| `server/` | `npm start` | Starts the API with production settings |
| `server/` | `npm run dev` | Starts the API and restarts it on changes |
| `server/` | `npm test` | Runs the tests against a temporary MongoDB. The first run downloads MongoDB, which can be several hundred MB |
| `server/` | `npm run db:indexes` | Checks for duplicate emails. Add `-- --apply` to create the unique email index |
| `server/` | `npm run admin:grant -- EMAIL` | Makes an account an admin. `admin:revoke` undoes it |
| `client/`, `server/Admin/` | `npm run build` | Builds the site into `dist/` |
| `client/`, `server/Admin/` | `npm run lint` | Checks the code style |

## Environment variables

`server/.env` (see `server/.env.example`):

| Name | Required | Meaning |
|---|---|---|
| `MONGODB_URI` | Yes | Database connection string |
| `JWT_SECRET_KEY` | Yes | Signs login sessions. At least 32 characters in production |
| `CLIENT_URL`, `ADMIN_URL` | In production | Exact addresses of the two websites |
| `NODE_ENV` | No | `production` when not set. `npm run dev` uses `development` |
| `PORT` | No | Default `5000` |
| `JWT_EXPIRES_IN` | No | Session length. Default `1d` |
| `COOKIE_SAMESITE` | No | Default `lax`. See [DEPLOYMENT.md](DEPLOYMENT.md) |
| `TRUST_PROXY` | No | Number of reverse proxies in front of the API. Default `0` |

`client/.env` and `server/Admin/.env`:

| Name | Meaning |
|---|---|
| `VITE_API_BASE_URL` | Address of the API. It is public, so never put a secret in a `VITE_` variable |

## API

| Request | Who | Notes |
|---|---|---|
| `POST /api/auth/register` | Anyone | |
| `POST /api/auth/login` | Anyone | Sets an HttpOnly session cookie |
| `POST /api/auth/logout` | Anyone | |
| `GET /api/auth/me` | Anyone | Returns `{ "user": null }` when logged out |
| `GET /api/bus?page=1&limit=100` | Anyone | Returns an array. The total is in the `X-Total-Count` header |
| `POST /api/bus` | Admin | |
| `PUT /api/bus/:id` | Admin | Send all fields |
| `DELETE /api/bus/:id` | Admin | |
| `POST /api/form/contact` | Anyone | 5 messages per 15 minutes |
| `GET /api/form/contact?page=1&limit=100` | Admin | Newest first |
| `GET /api/admin/stats` | Admin | Totals for the dashboard |
| `GET /api/health` | Anyone | `503` when the database is unavailable |

Errors look like `{ "message": "...", "extraDetails": "..." }`.

## Troubleshooting

- **The API exits with "Invalid environment configuration".** The message lists the variables to fix.
- **"Cannot reach the server" in the browser.** The API is not running, `VITE_API_BASE_URL` is wrong, or the website address is not in `CLIENT_URL` or `ADMIN_URL`.
- **Login succeeds but you are logged out after a reload.** The browser rejected the cookie. Production needs HTTPS. Also check `COOKIE_SAMESITE`.
- **Everyone gets "Too many requests".** Set `TRUST_PROXY` to the number of proxies in front of the API.

See also [DEPLOYMENT.md](DEPLOYMENT.md) and [SECURITY.md](SECURITY.md).
