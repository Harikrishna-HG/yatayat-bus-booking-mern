# Security

## Report a problem

Please use **Security > Report a vulnerability** on GitHub. Do not open a public issue.

## How the app is protected

| Risk | Protection |
|---|---|
| Acting as someone else, or with more rights | Every route names who may call it. The role is read from the database on each request. Staff queries are limited to their company. Foreign data answers 404 |
| Stolen sessions | HttpOnly, Secure, SameSite cookie. Nothing in `localStorage`. A new password or "log out everywhere" ends all sessions |
| Guessing passwords | bcrypt, limits per address and per account, the same answer for unknown emails, optional two-step login |
| Requests from other websites (CSRF) | Only the two configured websites may send changes, plus SameSite |
| Database injection | Every input is validated, query operators inside values are refused, search text is escaped |
| Script injection (XSS) | React escapes all text. There is no raw HTML. The [example server configuration](DEPLOYMENT.md#example-nginx-configuration) sets a content security policy |
| Wrong prices or faked payments | Prices come from the database. Only the gateway's own answer to the server confirms a payment, and only with the exact amount |
| Paying out twice | One refund per payment, enforced by an index |
| Forged or reused tickets | A random code, checked by the server, and boarded once |
| Leaks through errors and logs | Unexpected errors show only a request id. Passwords, tokens, codes and request bodies are not logged |
| Unnoticed changes by staff | Changes to buses, routes, trips, companies, users, settings, cash, refunds and cancellations are in the activity log |
| Vulnerable packages | Dependabot and `npm audit` in CI. Actions are pinned to a commit |
| Secrets in the code | gitleaks in CI. The API refuses a short secret in production |

## Known limits

- **Old secrets are still in the public Git history.** See [below](#rotate-secrets). This is the most urgent open point.
- Logging out removes the cookie, but a copied token works until it expires. "Log out everywhere" ends it.
- Rate limits are counted in memory, separately for each API process and reset by a restart. They do not replace protection against floods at the host or a CDN.
- Signup says when an email already has an account. At most 10 tries an hour are possible from one address.
- Email addresses do not have to be confirmed before booking.
- Two-step login is optional, also for administrators. Ask every administrator to turn it on.
- There are no backup codes for two-step login.
- Bus photos are links to other websites, which then see the visitor's address. Use links you control.
- The contact map is loaded from Google.
- No outside person has tested the security yet. Have that done before handling large sums.

## Rotate secrets

Removing a secret from Git does not make it safe again. Anyone may already have a copy, so replace it.

**MongoDB**

1. In Atlas, open **Database Access** and create a new database user with a new password. Give it `readWrite` on this app's database only.
2. Put the new connection string in `server/.env` and in your host's settings, then restart the API.
3. Check `GET /api/health`, then delete the old database user.
4. In **Network Access**, remove `0.0.0.0/0` and allow only your server.
5. Look for unknown database users, unexpected accounts with `isAdmin: true`, and unusual connections.

**JWT secret**

1. Generate a new value:

   ```sh
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

2. Replace `JWT_SECRET_KEY` and restart the API. Everyone is logged out, because sessions signed with the old secret stop working. Accounts with two-step login need [a reset](AUTHENTICATION.md#two-step-login).

## Remove secrets from Git history

Rotate the secrets first. This procedure changes every commit hash, so agree on a time with all collaborators and merge or close open pull requests.

1. Commit your work, then make a backup:

   ```sh
   git clone --mirror . ../yatayat-backup.git
   ```

2. Rewrite the history with [git-filter-repo](https://github.com/newren/git-filter-repo):

   ```sh
   git filter-repo --force --invert-paths --path server/.env --path server/node_modules/
   ```

3. Check the result. The first command must print nothing and the second must report no leaks:

   ```sh
   git log --all --oneline -- server/.env server/node_modules
   gitleaks git . --redact=100
   ```

4. `git filter-repo` removes the remote. Add it back and push:

   ```sh
   git remote add origin https://github.com/Harikrishna-HG/yatayat-bus-booking-mern.git
   git push --force origin main
   ```

5. Ask GitHub Support to remove cached views of the old commits.
6. Every collaborator deletes their copy and clones again. Pulling into an old clone brings the secrets back.

The backup still contains the secrets. Delete it once you are sure you do not need it. Forks, old clones and search caches cannot be cleaned this way.
