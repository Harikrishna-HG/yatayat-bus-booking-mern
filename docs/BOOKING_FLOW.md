# Booking flow

```
            choose seats            start payment             payment verified
 (nothing) ─────────────▶ held ─────────────────▶ payment_pending ────────────▶ confirmed
                           │                           │                            │
                 time over │                 time over │ or payment failed          │ cancel
                           ▼                           ▼                            ▼
                        expired                 expired / failed                cancelled
```

- **held:** the seats are kept for 5 minutes.
- **payment_pending:** starting a payment extends this to 15 minutes, once. Trying again adds no time.
- **confirmed:** paid. The ticket exists from here on.
- **cancelled:** by the customer, by staff, or because the trip was cancelled. Unpaid bookings can be cancelled too.
- A free trip goes straight to confirmed.
- An `expired` or `failed` booking becomes confirmed after all if its payment arrives late and the seats are still free. If they are not, a refund is opened.

## Why a seat cannot be sold twice

All seats of a trip are a list inside one trip document. Claiming seats is a single update with a condition:

> Add these seats to the trip, **if** the trip is still scheduled, has not left, nobody else has any of these seats, and this customer stays within the limit.

MongoDB applies updates to one document one after another. Of two people who choose the same seat at the same moment, the second finds the condition false and gets `409`. Either all chosen seats are claimed or none.

The same step makes a hold, extends it, and turns it into a sale.

**Holds end by themselves.** A hold whose time is over stops counting at that moment, because the condition compares times. Nothing has to run first. The sweeper only tidies up every 30 seconds.

**Repeating is safe.** The browser sends a random `requestId`, so a double click or a retry returns the first booking.

**Crashes are safe.** A booking becomes confirmed only after its seats are sold to it. A cancelled booking frees its seats only after its status changed. The sweeper finishes either if the server stops in between.

## Before the booking ends

When the payment time is over, the server asks the gateway once more before it gives up, so someone who paid in the last second keeps the seats.

## Cancellation

| When | Customer gets back |
|---|---|
| 24 hours or more before departure | 100% |
| 2 to 24 hours before | 50% |
| Later | Nothing |
| Cancelled by staff, or the whole trip is cancelled | 100%, always |

A customer cannot cancel after departure or after boarding. The amount is shown before confirming. Cancelling records what is owed. A person then sends the money: see [refunds](PAYMENT_INTEGRATION.md#refunds).

## Change the rules

An administrator changes these under **Settings**: hold time, payment time, seats per customer and trip (6, never more than 10), refund hours and percentage. New rules apply to bookings and cancellations made from then on.

The percentages and times above are starting values chosen during development. **Confirm them with the business before going live.**

## Tickets

A ticket has a number, and a QR code with a long random value. The code says nothing about the passenger and is useless without staff access. Only the owner can open the ticket, as a page or as a PDF.

Staff enter the ticket number or code under **Check tickets**. On devices whose browser supports it, the camera can read the QR code. The server answers whether the ticket is valid, and boards the passenger once. A second try says "already used". Boarding is possible from 12 hours before to 12 hours after departure. Staff see only tickets of their own company.

## Trips

- A trip can repeat on chosen weekdays, up to 62 trips at a time. Days on which the bus is busy are skipped and listed.
- A bus cannot be on two trips at once. If the travel time is unknown, only the same departure moment is refused.
- The fare can change at any time. Existing bookings keep theirs.
- The time can change only while nobody has a seat.
- A bus or route with upcoming trips cannot be deleted.
