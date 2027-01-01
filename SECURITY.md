# Security

## Report a problem

Please use **Security > Report a vulnerability** on GitHub. Do not open a public issue.

## How the app is protected

- Sessions are signed tokens in an HttpOnly cookie. They expire after one day by default.
- The API checks admin rights in the database on every admin request. The websites only decide what to show.
- Passwords are hashed with bcrypt and never returned by the API.
- All request bodies are validated. MongoDB operators are rejected.
- Login, signup and contact requests are rate limited.
- Only the two configured websites can make requests that change data from a browser.

Known limits:

- Logging out clears the cookie, but a copied token stays valid until it expires.
- Rate limits are counted in memory, separately for each API process.
- There is no password reset or email verification.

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

2. Replace `JWT_SECRET_KEY` and restart the API. Everyone is logged out, because sessions signed with the old secret stop working.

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
