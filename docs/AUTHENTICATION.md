# Accounts, sessions and roles

## Roles

| Role | How it is given | What it may do |
|---|---|---|
| Customer | Signing up | Own bookings, payments, tickets and profile |
| Bus company staff (`operator`) | An administrator sets the role and company | Buses, trips, bookings, tickets, cash, and lists of payments, refunds and reviews, all of their own company only |
| Administrator (`admin`) | `npm run admin:grant`, or another administrator | Everything |

The API decides, never the website:

- `requireAuth`, `requireStaff` and `requireAdmin` guard the routes.
- `requireStaff` sets `req.scope`. For staff it holds their company, and every staff query is limited by it. Data of another company answers "not found", the same as data that does not exist.
- Staff of a suspended company lose access at once.
- Signup ignores any role that is sent along. Administrators cannot change their own role, so the last one cannot lock everyone out.

## Sessions

Login sets the cookie `yatayat_session`: HttpOnly, `Secure` in production, `SameSite=Lax` by default. It holds a token signed with HS256 that contains only the user id and a session number. Nothing is kept in `localStorage`, and the token never appears in an answer.

- It ends after `JWT_EXPIRES_IN`, one day by default.
- Changing or resetting the password and "log out everywhere" raise the session number. All older sessions stop working. After a password change the current device stays logged in.
- Plain logout removes the cookie on this device. A copied token would work until it expires or "log out everywhere" is used.

**CSRF:** requests that change data are refused when they come from any website other than `CLIENT_URL` and `ADMIN_URL`. `SameSite` is the second barrier.

## Passwords

Passwords have 8 characters or more, and at most 72 bytes, because bcrypt ignores the rest. They are stored as bcrypt hashes and never selected unless asked for. A wrong password and an unknown email give the same answer in the same time.

## Emailed links

| Link | Works for | Notes |
|---|---|---|
| Reset password | 1 hour, once | Ends all sessions |
| Confirm email | 48 hours | Not needed to log in or book |

Only a hash of the code is stored. The code stands after the `#` in the link, so it never reaches a server log. "Forgot password" answers the same whether or not the account exists.

Without `SMTP_URL` no email is sent. In development the text appears in the API's terminal.

## Two-step login

Any account can turn on codes from an authenticator app (TOTP, RFC 6238). In the admin panel it is under **Account**. Turning it on needs the password and a code, and turning it off needs a code. Each code works once.

The secret is encrypted with a key made from `JWT_SECRET_KEY`. **After that key changes, accounts with two-step login cannot log in** until it is reset:

```sh
npm run mfa:reset -- person@example.com
```

Turn it off before you rotate the key, or plan the reset.

There are no backup codes. Someone who loses their phone needs the command above. Make sure it is really them who asks.

## Limits

| Action | Limit |
|---|---|
| Failed logins per address | 10 in 15 minutes |
| Failed logins per account, from anywhere | 50 in 15 minutes |
| Signup, forgotten and new password | 10 an hour |
| Password change, two-step login, email confirmation | 20 in 15 minutes |
