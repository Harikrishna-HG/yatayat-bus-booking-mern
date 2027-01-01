# Architecture

```
customer website ─┐                       ┌─ MongoDB
  client/         ├─ HTTPS, cookie ─ API ─┼─ eSewa, Khalti
admin panel ──────┘                server/└─ SMTP server
  server/Admin/
```

Two static websites and one Node.js API. The websites hold no secrets and make no decisions: every rule is enforced by the API.

## API

A request passes through these layers, each in its own folder under `server/`:

| Layer | Job |
|---|---|
| `app.js`, `middlewares/` | Request id and log, CORS, origin check, size limit, rate limits, session, errors |
| `router/` | Maps an address to a controller and says who may call it |
| `validators/` | Checks and cleans the input (Zod). Unknown fields are dropped |
| `controller/` | Turns the request into a service call and the result into an answer |
| `services/` | The rules: bookings, payments, refunds, tickets, trips, accounts |
| `models/` | Shape and indexes of the stored data |

Besides these: `config/` reads the environment once and refuses bad values, `jobs/sweeper.js` runs every 30 seconds, `docs/openapi.js` describes the API, and `scripts/` holds commands a person runs.

## Decisions

**A trip holds its own reservations.** The seats of a trip are a list inside the trip document. MongoDB changes one document atomically, so checking and claiming several seats is a single step that either happens or does not. There is no lock to lose and no transaction, so it also works on a standalone MongoDB. See [BOOKING_FLOW.md](BOOKING_FLOW.md).

**No multi-document transactions.** Steps that touch several documents are ordered so that a crash in between is harmless, and each can be repeated. The sweeper finishes what was interrupted. For example, a booking is confirmed only after its seats are sold to it.

**The gateway decides about payments, not the browser.** Returning from eSewa or Khalti only makes the API ask the gateway. See [PAYMENT_INTEGRATION.md](PAYMENT_INTEGRATION.md).

**Trips and bookings keep copies.** A trip copies the route, fare and seat layout. A booking copies the travel details. Later edits never change what someone already bought.

**The user is read on every request.** The session only names the user. A changed role, a suspension or a new password works at once. It costs one small indexed read.

**Times are stored in UTC and shown in Nepal time.** A trip also stores its date and time as typed. Nepal has no daylight saving, so the offset +05:45 is fixed in `config/booking.js`.

**The same API at `/api` and `/api/v1`.** The older address stays so that nothing breaks. New clients should use `/api/v1`.

**One API process.** Rate limits are counted in memory. Booking, payment and the sweeper are safe with several processes, but the limits would be counted separately in each. Add a shared store before running more than one.

## Websites

Both use React and Tailwind CSS. Colours, shadows and the glass effect are CSS variables in `src/index.css`, with a light and a dark set. Effects are reduced when the visitor asks for less motion or less transparency.

- The customer site uses React Router. Pages load when they are first opened.
- The admin panel uses the part of the address after `#`, so it needs no router and no server rule.
- `useApi` loads data and reports loading and errors. Messages from the API are shown to the user as they are.

The admin panel is a separate package with its own deployment, so a few small files exist twice: the colour variables, `Tabs`, `Dialog`, `Badge`, `Notice`, `Field`, `useForm` and `format`. Change both copies. A shared package would need workspaces, which is not worth it for files this small.
