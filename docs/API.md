# API

Base address: `/api/v1`. The same API also answers at `/api`, which older clients use.

The full description, with every input field, is generated from the validation rules the API really uses: `GET /api/v1/openapi.json` (OpenAPI 3.1). Import it into Postman, Insomnia or Swagger UI. A test fails when a route is missing from it.

## Conventions

- **Login** is a cookie. Send requests with `credentials: 'include'`. There is no token to store.
- **Lists** are plain arrays. Use `?page=1&limit=50`, at most 100 per page. The total is in the `X-Total-Count` header.
- **Times:** fields such as `departureAt` are UTC. `date` and `time` are Nepal time.
- **Amounts** are Nepalese rupees.
- **Request id:** every answer has `X-Request-Id`. Send your own (8 to 64 letters, digits, `-` or `_`) to follow a request through the logs.
- **Body size:** at most 10 kB of JSON.

## Errors

```json
{ "message": "One of these seats was just taken. Please choose again." }
```

`message` can be shown to people. `extraDetails` is added for input errors and for `MFA_REQUIRED`. Unexpected errors say only "Internal Server Error" and add the `requestId`.

| Status | Meaning |
|---|---|
| 400 | The request cannot be read, or an emailed link is no longer valid |
| 401 | Not logged in, or a wrong password or code |
| 403 | Logged in but not allowed, or the request came from an unknown website |
| 404 | It does not exist, or it is not yours |
| 409 | It conflicts with the current state: a seat is taken, time has run out, a trip has left |
| 422 | The input is not valid |
| 429 | Too many requests |
| 502, 503 | A payment gateway, the email server or the database cannot be reached |

## Rate limits

All routes together: `RATE_LIMIT_API` requests per address in 15 minutes, 600 by default. Stricter limits apply to bookings and payments (30 in 15 minutes), contact messages (5 in 15 minutes) and [accounts](AUTHENTICATION.md#limits).

## Book and pay

```
GET  /trips?from=Kathmandu&to=Pokhara&date=2027-02-01
GET  /trips/{id}                      seat map
POST /bookings                        { tripId, seats: [5, 6], passengerName, phone, boardingPoint?, requestId? }
POST /bookings/{id}/pay               { provider: "esewa" }  →  { checkout: { method, url, fields } }
     the browser goes to checkout.url, and comes back to /payment/{transactionId}
POST /payments/verify                 { transactionId }      →  payment and booking
GET  /bookings/{id}/ticket
```

`requestId` is a UUID made by the browser. Repeating a request with the same one returns the same booking instead of a second one. Prices sent by the client are ignored.

## Routes

Access: **public**, **user** (logged in), **staff** (bus company staff, limited to their company, and administrators), **admin**.

| Request | Access | What it does |
|---|---|---|
| `GET /openapi.json` | public | This description |
| `GET /settings` | public | Booking and cancellation rules |
| `GET /auth` | public | Welcome text |
| `GET /auth/me` | public | The signed-in user, or null |
| `POST /auth/register` | public | Create an account |
| `POST /auth/login` | public | Log in. Answers 401 with extraDetails MFA_REQUIRED when a code is needed |
| `POST /auth/logout` | public | Log out on this device |
| `POST /auth/forgot-password` | public | Email a reset link |
| `POST /auth/reset-password` | public | Set a new password with the emailed code |
| `POST /auth/verify-email` | public | Confirm an email address |
| `POST /auth/verify-email/send` | user | Send the confirmation email again |
| `PUT /auth/profile` | user | Change name and phone |
| `POST /auth/password` | user | Change the password and sign out other devices |
| `POST /auth/logout-all` | user | Log out on every device |
| `POST /auth/mfa/start` | user | Get a secret for an authenticator app |
| `POST /auth/mfa` | user | Turn two-step login on or off |
| `POST /form/contact` | public | Send a contact message |
| `GET /form/contact` | admin | Contact messages, newest first |
| `GET /bus` | public | Buses |
| `POST /bus` | staff | Add a bus |
| `GET /bus/{id}` | public | One bus with its seat layout |
| `PUT /bus/{id}` | staff | Change a bus |
| `DELETE /bus/{id}` | staff | Delete a bus without upcoming trips |
| `GET /bus/{id}/reviews` | public | Reviews of a bus |
| `GET /routes` | public | Routes |
| `POST /routes` | admin | Add a route |
| `GET /routes/popular` | public | Most booked routes with upcoming trips |
| `PUT /routes/{id}` | admin | Change a route |
| `DELETE /routes/{id}` | admin | Delete a route without upcoming trips |
| `GET /trips` | public | Trips on one route and day that can still be booked |
| `POST /trips` | staff | Add a trip, or several with "repeat" |
| `GET /trips/{id}` | public | One trip with its seat map |
| `PUT /trips/{id}` | staff | Change fare, or the time while nobody has booked |
| `POST /trips/{id}/cancel` | staff | Cancel a trip and its bookings |
| `POST /bookings` | user | Hold seats until they are paid |
| `GET /bookings/mine` | user | My bookings |
| `GET /bookings/{id}` | user | One of my bookings |
| `POST /bookings/{id}/pay` | user | Start a payment |
| `POST /bookings/{id}/cancel` | user | Cancel my booking. Staff can cancel those of their company |
| `GET /bookings/{id}/ticket` | user | Ticket with its QR image |
| `GET /bookings/{id}/ticket.pdf` | user | Ticket as PDF |
| `POST /bookings/{id}/review` | user | Review a finished trip |
| `GET /payments/methods` | public | Payment methods that can be used now |
| `POST /payments/verify` | user | Ask the gateway what happened to a payment |
| `GET /admin/stats` | staff | Dashboard totals |
| `GET /admin/analytics` | staff | Chart data |
| `GET /admin/buses` | staff | Buses the caller manages |
| `GET /admin/trips` | staff | Trips. Upcoming ones start with the next, others with the latest |
| `GET /admin/trips/{id}` | staff | Passenger list of a trip |
| `GET /admin/bookings` | staff | Bookings |
| `GET /admin/bookings/{id}` | staff | One booking with payments and refunds |
| `POST /admin/bookings/{id}/cash` | staff | Record a cash payment and confirm the booking |
| `POST /admin/tickets/verify` | staff | Check a ticket, and board the passenger with checkIn |
| `GET /admin/payments` | staff | Payments |
| `GET /admin/refunds` | staff | Refunds |
| `GET /admin/reviews` | staff | Reviews |
| `GET /admin/system` | admin | What needs attention |
| `GET /admin/users` | admin | Users |
| `PUT /admin/users/{id}` | admin | Change role, company or status |
| `GET /admin/operators` | admin | Bus companies |
| `POST /admin/operators` | admin | Add a bus company |
| `PUT /admin/operators/{id}` | admin | Change or suspend a bus company |
| `POST /admin/payments/{id}/check` | admin | Ask the gateway about a payment again |
| `POST /admin/refunds/{id}` | admin | Mark a refund as paid back or rejected |
| `PUT /admin/reviews/{id}` | admin | Hide or show a review |
| `GET /admin/settings` | admin | Platform settings |
| `PUT /admin/settings` | admin | Change the platform settings |
| `GET /admin/audit-log` | admin | Who changed what |

Outside the version prefix, for hosts and monitors: `GET /api/health/live` (the process answers) and `GET /api/health/ready` or `GET /api/health` (503 without a database).
