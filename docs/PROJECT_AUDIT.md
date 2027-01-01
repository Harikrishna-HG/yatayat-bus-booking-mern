# Project audit

State on 1 January 2027. "Before" is the project as first received. Severity: **critical** means money, accounts or data could be taken now. **High** means a main feature is missing or unsafe. **Medium** and **low** are weaker points.

## Open

These cannot be finished in the code. They need accounts, decisions or approval.

| Severity | Finding | What to do |
|---|---|---|
| **Critical** | The old `server/.env`, with a database address including its password and the session secret, is still in the public Git history | [Rotate both now](SECURITY.md#rotate-secrets), then [rewrite the history](SECURITY.md#remove-secrets-from-git-history) or make the repository private. The CI job `secrets` stays red until then |
| **High** | eSewa and Khalti have never been called for real | Get merchant accounts and pass the [sandbox test](PAYMENT_INTEGRATION.md#before-going-live). Until then keep the keys empty: customers then cannot pay online |
| **High** | No email server is connected, so tickets, resets and confirmations are not sent | Set `SMTP_URL` and send yourself a reset |
| **High** | There is no production host, domain or HTTPS yet | [DEPLOYMENT.md](DEPLOYMENT.md) |
| **High** | The new CI steps have not run on GitHub | Push to a branch and open a pull request |
| **Medium** | The `main` branch is not protected | [Settings to turn on](DEPLOYMENT.md#protect-the-main-branch) |
| **Medium** | Cancellation percentages and times are starting values, not a business decision | [Confirm or change them](BOOKING_FLOW.md#change-the-rules) |
| **Medium** | Privacy and Terms were written without a lawyer | Have them reviewed |
| **Medium** | Refunds are sent by hand | Ask both gateways for a documented refund request |
| **Medium** | No monitoring or error tracker is connected | [Alerts to set](DEPLOYMENT.md#monitoring) |
| **Medium** | No outside security test | Commission one before large sums |
| **Low** | Rate limits are per process | Add a shared store before running several |
| **Low** | Reading QR codes with a camera has not been tried on a real device. Typing the ticket number works | Try it on the staff's phones |
| **Low** | Bus photos are links, with no upload | Add storage if companies need it |
| **Low** | The websites are in English only. Nepali names work, also in the PDF | Translate if customers ask for it |
| **Low** | Files of the old design are no longer used: in `client/src/Components` `AdminDashboard`, `AdminLayout`, `BookingTable`, `BusCard copy`, `ContactInfo`, `Dashboard`, `PassengerTable`, `Sidebar`. Also both `bun.lockb` files, `client/index.ts`, `App.css` and some images | Delete them after a look |
| **Low** | New major versions exist for React, react-toastify, ESLint and globals | Update one at a time, after this work is merged |

## Fixed

### Critical

| Before | Now |
|---|---|
| `server/.env` and all of `node_modules` were in Git | Ignored and no longer tracked. CI looks for secrets. The history is still [open](#open) |
| Anyone could add a bus: the address had no login check | Every route names who may call it, and a test compares the list with the code |
| The admin panel had no real login. Its credentials were written in the source | Login through the API, with optional two-step codes |
| Passwords were written to the log at signup | Bodies are never logged, and secret fields are hidden by name |
| Seats could not really be booked. Payment was only simulated in the browser | Atomic seat claims, and payments decided by the gateway's answer to the server |

### High

| Before | Now |
|---|---|
| Sessions of 30 days, readable by scripts, that could not be ended | HttpOnly cookie for one day. A new password or "log out everywhere" ends all |
| The role was taken from the session | Read from the database on each request |
| Login and contact input was not checked, so database operators got through | Every input is validated |
| No rate limits | Limits per address and per account |
| No password reset, email confirmation or profile | All three, with one-time links that are stored only as hashes |
| One kind of administrator for everything | Bus companies with their own staff, kept apart by the API |
| Login told whether an email has an account | Login and password reset give the same answer. Signup still says so |
| The server kept running after losing its database, and ended with "success" when it could not start | Checks its settings, reports readiness, stops cleanly |
| A crash during a booking left it "pending" for ever, with its seats blocked | Holds end by themselves, and a sweeper finishes interrupted work |
| No tests | 112 API tests and 20 browser tests |
| Signup, logout and the contact form did not work | Work, and are tested |

### Medium

| Before | Now |
|---|---|
| Two people signing up at once could get the same address | Unique index that ignores case |
| Lists returned everything | Pages of at most 100, with indexes |
| The seat plan was only a number | Layouts 2+2, 2+1, sleeper with two decks, and your own drawing |
| A bus could be on two trips at once | Overlaps are refused |
| Text and buttons had too little contrast, and some pages scrolled sideways on phones | Light and dark colours checked on every page, from 320 to 1440 pixels |
| Opening "My bookings" could crash in current browsers | Fixed: an effect returned a value from `window.scrollTo` |
| Tapping seats quickly lost one | The choice is kept on the page first, then in the address |
| Dashboard figures were invented | Counted from the database |
| Addresses of the API were written into the websites | `VITE_API_BASE_URL` |
| No activity log | Every change by staff is recorded |

### Low

| Before | Now |
|---|---|
| Everything was loaded at once, with large images | Pages load when opened. Images are smaller |
| No documentation | This folder |
| No request ids, plain text logs | One JSON line per event, with an id |

## Production checklist

**Verified** means it was run and seen to work on this computer, with the stand-in gateway where payments are involved.

| Item | State |
|---|---|
| Customer registration, login and reset | Verified. Sending the email is **blocked** by the missing SMTP server |
| Admin login, two-step login, roles, company separation | Verified |
| Search, filters, seat selection | Verified |
| Simultaneous booking, hold expiry, confirmation | Verified |
| Payment verification and repeated callbacks | Verified with the stand-in. **Blocked** for eSewa and Khalti: no merchant accounts |
| Ticket, QR code, PDF, boarding once | Verified. Camera scanning **not verified** |
| Booking history, cancellation, refund records | Verified. Sending money back is done by hand |
| Managing buses, routes, trips, users, companies, settings | Verified |
| Protected routes, validation | Verified |
| No known critical weakness | **No.** The secrets in the Git history are still valid until they are rotated |
| Indexes, tests, builds | Verified |
| API starts with production settings, and refuses bad ones | Verified |
| Backup and restore | Verified on a throw-away database. **Not verified** on the production host |
| Monitoring | Health checks and logs verified. **Blocked** for alerts: nothing is connected |
| Deployment and rollback described | Done. **Not verified**: nothing was deployed |
| GitHub Actions succeed | **Not verified.** The workflow file passes a syntax check only |

**Result: not ready for production**, because of the items marked blocked, not verified and no.
