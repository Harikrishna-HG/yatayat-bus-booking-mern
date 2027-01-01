# Database

MongoDB with Mongoose. A standalone server is enough, because no multi-document transactions are used.

## Collections

| Collection | One document is | Points to |
|---|---|---|
| `users` | An account, with its role, session number and two-step settings | operator |
| `operators` | A bus company | |
| `buses` | A bus with its seat layout, amenities and rating | operator |
| `routes` | A pair of places with stops and boarding points | |
| `trips` | One bus on one route at one time, **with its reserved seats** | bus, route, operator |
| `bookings` | Seats one customer holds or has bought, with a copy of the travel details | user, trip, operator, payment |
| `payments` | One attempt to pay a booking | booking, user, operator |
| `refunds` | Money owed back for a payment | payment, booking, user |
| `reviews` | A rating of a finished trip | booking, bus, user |
| `contacts` | A message from the contact form | |
| `auditlogs` | One change made by staff or an administrator. Only added, never edited | user |
| `platformsettings` | One document with the booking and cancellation rules | |

`operator: null` means the platform runs the bus itself.

The seats of a trip are the list `reservations: [{ seat, booking, user, heldUntil }]`. `heldUntil: null` means sold. A date in the past means the hold is over and the seat is free, even before anything cleans it up. This list is the only record of which seats are taken.

Never stored: card or wallet details, plain passwords, plain reset codes.

## Indexes

Starting the API never changes the database. Create indexes on purpose, after the first install and after each update:

```sh
npm run db:indexes              # looks for duplicate emails first
npm run db:indexes -- --apply
```

These indexes enforce rules, so **the API must not run without them**:

| Index | Rule |
|---|---|
| `users.email`, ignoring case | One account per address |
| `bookings.{user, requestId}` | Repeating a request does not book twice |
| `bookings.reference`, `ticketNumber`, `ticketCode` | Each exists once |
| `payments.transactionId` | Each attempt is known once |
| `refunds.payment` | At most one refund per payment |
| `reviews.booking` | One review per trip taken |
| `trips.{bus, departureAt}`, scheduled only | A bus does not leave twice at once |
| `routes.{from, to}`, `operators.name`, ignoring case | No duplicates |

The others serve the lists and searches: trips by route and date, bookings by user, company and status, payments waiting for a check, and so on. They are declared at the end of each file in `server/models/`.

## Update an existing database

Older versions stored bookings without a reference, and seats without their owner.

1. Stop the API.
2. Make a [backup](#backup-and-restore).
3. See what would change, then do it:

   ```sh
   npm run db:migrate
   npm run db:migrate -- --apply
   npm run db:indexes -- --apply
   ```

4. Start the API and open a booking.

The update closes bookings that were never finished, gives every booking a reference, gives confirmed ones a ticket, and adds owners to reserved seats. It removes no document and can be run again. Old confirmed bookings keep a paid amount of 0, because no payment was recorded for them, so cancelling one owes no refund.

## Backup and restore

With the [MongoDB Database Tools](https://www.mongodb.com/docs/database-tools/):

```sh
mongodump --uri "$MONGODB_URI" --gzip --archive=yatayat-$(date +%F).gz
mongorestore --uri "$RESTORE_URI" --gzip --archive=yatayat-2027-01-01.gz --drop
```

`--drop` replaces the collections that are in the archive. Restore into an empty database first, check it, then switch `MONGODB_URI`.

- Back up every day at least. On MongoDB Atlas, use point-in-time recovery if the plan has it: with a daily backup, a whole day of paid bookings can be lost.
- After a restore, payments made since the backup are unknown to the site. Compare the gateways' own reports with the **Payments** page.
- A backup holds names, phone numbers and emails. Encrypt it, limit who can read it, and delete old ones.
- Practise a restore every few months. Both commands were tested on a throw-away database: documents and indexes came back identical.
