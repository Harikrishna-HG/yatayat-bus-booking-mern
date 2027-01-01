# Deployment

There are three parts to deploy: two static websites and one Node.js API.

## Before the first deployment

- [ ] Rotate the MongoDB password and JWT secret. See [SECURITY.md](SECURITY.md).
- [ ] Run `npm run db:indexes` in `server/`, resolve any duplicates, then run `npm run db:indexes -- --apply`.
- [ ] Decide how customers pay. The site reserves seats but does not take payments.
- [ ] Turn on database backups.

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

Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET_KEY`, `CLIENT_URL`, `ADMIN_URL` and `TRUST_PROXY` in your host's settings, not in a file in the repository. The API refuses to start if a required value is missing.

- **Health check:** `GET /api/health`
- **Process:** let your host, systemd or PM2 restart the API when it exits. It closes open requests cleanly on `SIGTERM`.
- **Instances:** run one. Rate limits are kept in memory, so several instances need a shared store first.
- **Logs:** the API writes to standard output. Passwords and request bodies are not logged.

## Websites

```sh
cd client            # and again in server/Admin
npm ci
VITE_API_BASE_URL=https://api.example.com npm run build
```

Publish the `dist/` folder. `VITE_API_BASE_URL` is fixed at build time, so build again after changing it. Send unknown paths to `index.html`.

## Example nginx configuration

```nginx
server {
    listen 443 ssl;
    server_name example.com;
    # ssl_certificate and ssl_certificate_key go here

    root /var/www/yatayat/client;

    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Content-Security-Policy "default-src 'self'; img-src 'self' data: https://img.freepik.com https://img.magnific.com; style-src 'self' 'unsafe-inline'; frame-src https://www.google.com; connect-src 'self' https://api.example.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none'" always;

    location / {
        try_files $uri /index.html;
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

Use `TRUST_PROXY=1` with this setup. The admin panel needs a block like the first one. Consider limiting it to known IP addresses.

## MongoDB Atlas

- Give the API its own database user with `readWrite` on one database.
- Allow connections only from your server's IP address.
- Turn on backups and practise restoring one. On the free tier, schedule `mongodump` yourself.

## Monitoring

Watch `/api/health`, the rate of 5xx and 429 responses, and Atlas connection alerts.

## Roll back

1. Redeploy the previous version of the part that broke. The parts can be rolled back separately, except that the websites need an API version that uses session cookies.
2. Check `/api/health` and log in.
3. Restore the database only if data was damaged. Restoring loses everything written since the backup.

Never roll back to an old secret.
