import { longDate, rupees } from '../format';
import RouteLine from './RouteLine';

const BookingSummary = ({ booking }) => (
  <div className="space-y-5">
    <RouteLine {...booking} />
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
      {[
        ['Day', longDate(booking.date)],
        ['Passenger', booking.passengerName],
        ['Seats', booking.seats.join(', ')],
        ['Get on at', booking.boardingPoint || booking.from],
        ['Bus', [booking.busName, booking.busnumber].filter(Boolean).join(', ')],
        ['Total', rupees(booking.totalPrice)],
        ['Booking reference', booking.reference],
        ...(booking.ticketNumber ? [['Ticket number', booking.ticketNumber]] : []),
      ].map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="break-words font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  </div>
);

export default BookingSummary;
