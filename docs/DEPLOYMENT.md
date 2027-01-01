# Deployment

There are three parts to deploy: two static websites and one Node.js API. Nothing in this repository deploys by itself.

## Before the first deployment

- [ ] Rotate the MongoDB password and JWT secret. See [SECURITY.md](SECURITY.md#rotate-secrets).
- [ ] Remove the old secrets from the Git history, or make the repository private.
- [ ] Back up the database, then [update it and create the indexes](DATABASE.md#update-an-existing-database).
- [ ] Pass the [sandbox test](PAYMENT_INTEGRATION.md#before-going-live) for each payment gateway.
- [ ] Set up an SMTP server and send yourself a password reset. Set SPF and DKIM for the sender's domain.
- [ ] Confirm the [booking and cancellation rules](BOOKING_FLOW.md#change-the-rules) with the business.
- [ ] Have a lawyer read the Privacy and Terms pages. They describe what the software does, but they are not legal advice.
- [ ] Turn on database backups and restore one as a trial.
- [ ] Turn on two-step login for every administrator.
- [ ] Set up [monitoring](#monitoring).

## Environments

Use a staging site with its own database, its own secrets and `PAYMENT_MODE=sandbox`. The table at the end of [server/.env.example](../server/.env.example) shows what differs. Never point staging at the production database.

## Choose the addresses

Login uses a cookie, so the addresses matter.

| Setup | `COOKIE_SAMESITE` | `VITE_API_BASE_URL` |
|---|---|---|
| **Recommended:** one domain, such as `example.com`, `admin.example.com` and `api.example.com` | `lax` | `https://api.example.com` |
| Each website forwards `/api` to the API | `lax` | Empty: `VITE_API_BASE_URL=` |
| Unrelated domains, including separate `onrender.com` addresses | `none` | The API address |

Avoid the last one. Safari and other browsers block such cookies, so login fails for those visitors.

All addresses must use HTTPS. Browsers ignore the session cookie otherwise.

## API

```sh
cd server
npm ci --omit=dev
npm start
```

Set the variables in your host's settings, not in a file in the repository. Required: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET_KEY`, `CLIENT_URL`, `ADMIN_URL`. Nearly always needed: `TRUST_PROXY`, `PAYMENT_MODE` with the gateway keys, `SMTP_URL` and `MAIL_FROM`. The API refuses to start if a required value is missing or unsafe, and names the variable.

- **Health:** `GET /api/health/live` says the process answers. Use it to decide on a restart. `GET /api/health/ready` also needs the database. Use it to decide whether to send traffic.
- **Process:** let your host, systemd or PM2 restart the API when it exits. On `SIGTERM` it finishes open requests first, for up to 10 seconds.
- **Instances:** run one. See [ARCHITECTURE.md](ARCHITECTURE.md#decisions).
- **Sleeping hosts:** some free plans stop an idle process. Unfinished payments are then not checked until it wakes up. Use a plan that keeps it running.
- **Clock:** the server's clock must be right, for holds and two-step codes.

## Websites

```sh
cd client            # and again in server/Admin
npm ci
VITE_API_BASE_URL=https://api.example.com npm run build
```

Publish the `dist/` folder on a server that compresses files (gzip or Brotli). Without it the first page takes nearly twice as long. `VITE_API_BASE_URL` is fixed at build time, so build again after changing it. On the customer website, send unknown paths to `index.html`.

## Example nginx configuration

Replace the addresses. This example has not been run on a server yet.

```nginx
server {
    listen 80;
    server_name example.com admin.example.com api.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name example.com;
    # ssl_certificate and ssl_certificate_key go here

    root /var/www/yatayat/client;
    gzip on;
    gzip_types text/css application/javascript image/svg+xml;

    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Content-Security-Policy "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; frame-src https://www.google.com; connect-src 'self' https://api.example.com; form-action 'self' https://rc-epay.esewa.com.np https://epay.esewa.com.np; object-src 'none'; base-uri 'self'; frame-ancestors 'none'" always;

    location / {
        try_files $uri /index.html;
    }
    # Names in this folder change with the content. "expires" keeps the headers above.
    location /assets/ {
        expires 1y;
    }
}

server {
    listen 443 ssl;
    server_name api.example.com;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Use `TRUST_PROXY=1` with this setup. The admin panel needs a block like the customer website's, without `frame-src` and the eSewa addresses. Consider limiting it to known IP addresses. Images come from `https:` because bus photos are links.

## MongoDB Atlas

- Give the API its own database user with `readWrite` on one database.
- Allow connections only from your server's IP address.
- Turn on backups. On a plan without them, schedule [`mongodump`](DATABASE.md#backup-and-restore) yourself.

## Monitoring

In production the API writes one JSON line per event to standard output. Collect these lines with your host's log service. Every request has `requestId`, `status` and `ms`.

Set an alert for:

| Alert when | Why |
|---|---|
| `/api/health/ready` fails twice in a row | The site is down |
| `"level":"error"` appears | Something unexpected. Expected problems are `warn` |
| `Payment needs a person to look at it` | Money may be stuck |
| `Payment could not be used, refund opened` | A customer paid and has no seat |
| `Sweeper failed`, or no successful run in 5 minutes | Payments of people who closed the browser are not checked. The overview warns administrators after 10 minutes |
| `Email failed` repeatedly | Tickets and resets do not arrive |
| Many 401 or 429 answers | Someone may be guessing passwords |
| Slow answers, high memory, few free database connections | Growth |

To use an error tracker such as Sentry, call `setErrorReporter` from `utils/logger.js` in `server.js`. None is connected.

Every day, look at the **Overview**: it lists refunds to send and payments that need a person.

## Protect the main branch

On GitHub under **Settings > Branches**, for `main`:

- Require a pull request with one approval
- Require these checks: `server`, `frontend (client)`, `frontend (server/Admin)`, `browser`, `secrets`
- Require the branch to be up to date
- Block force pushes and deletion

Under **Settings > Code security**, turn on secret scanning with push protection and Dependabot alerts.

## Release an update

1. CI is green.
2. Back up the database.
3. Run `npm run db:migrate` and `npm run db:indexes`. If they report something, run them with `-- --apply`.
4. Deploy the API, then wait for `/api/health/ready`.
5. Deploy the websites.
6. Log in, search for a trip and open a ticket.

## Roll back

1. Redeploy the previous version of the part that broke. The websites and the API can be rolled back separately, as long as the API is not older than the websites.
2. Check `/api/health/ready`, log in and open a booking.
3. Restore the database only if data was damaged. Restoring loses everything written since the backup, including payments. See [DATABASE.md](DATABASE.md#backup-and-restore).

**Do not roll the API back past the version with payments** once it has taken money: older versions do not know the booking states `held` and `payment_pending`. Fix forward instead.

Never roll back to an old secret.
