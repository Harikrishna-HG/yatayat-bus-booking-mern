import { api } from '../api';
import { BOOKING_STATUS, PAYMENT_STATUS, PROVIDER, REFUND_STATUS, dateTime, longDate, rupees } from '../format';
import { linkTo } from '../navigation';
import { useAction } from '../useAction';
import { useApi } from '../useApi';
import Badge from './Badge';
import ConfirmButton from './ConfirmButton';
import DataTable from './DataTable';
import Facts from './Facts';
import LoadState from './LoadState';
import PageHead from './PageHead';

const CANCELLED_BY = { customer: 'the customer', staff: 'staff', trip: 'the trip being cancelled' };

const PAYMENT_COLUMNS = [
  { title: 'When', render: (payment) => dateTime(payment.createdAt) },
  { title: 'Method', render: (payment) => PROVIDER[payment.provider] },
  { title: 'Gateway id', render: (payment) => payment.providerRef || '-' },
  { title: 'Amount', align: 'right', render: (payment) => rupees(payment.amount) },
  { title: 'Status', render: (payment) => <Badge {...PAYMENT_STATUS[payment.status]} /> },
];
const REFUND_COLUMNS = [
  { title: 'When', render: (refund) => dateTime(refund.createdAt) },
  { title: 'Reason', render: (refund) => refund.reason },
  { title: 'Reference', render: (refund) => refund.reference || '-' },
  { title: 'Amount', align: 'right', render: (refund) => rupees(refund.amount) },
  { title: 'Status', render: (refund) => <Badge {...REFUND_STATUS[refund.status]} /> },
];

const BookingPage = ({ id }) => {
  const { data: booking, loading, error, reload } = useApi(`/api/admin/bookings/${id}`);
  const { run, isBusy } = useAction();
  const back = { to: 'bookings', label: 'Bookings' };
  if (!booking) return <><PageHead title="Booking" back={back} /><LoadState loading={loading} error={error} onRetry={reload} /></>;

  const isUnpaid = ['held', 'payment_pending'].includes(booking.status);
  const hasLeft = new Date(booking.departureAt) <= new Date();
  const canCancel = (isUnpaid || booking.status === 'confirmed') && !hasLeft && !booking.checkedInAt;
  const change = async (path, success) => (await run(() => api(path, { method: 'POST' }), success)) && reload();

  return (
    <>
      <PageHead title={booking.reference ?? 'Booking'} back={back}>
        {isUnpaid && (
          <ConfirmButton
            label="Record cash" question={`Did you receive ${rupees(booking.totalPrice)} in cash?`} confirmLabel="Yes, I have the money" className="btn-primary"
            explanation="This confirms the booking and is saved in the activity log under your name."
            onConfirm={() => change(`/api/admin/bookings/${id}/cash`, 'Booking confirmed')} disabled={isBusy}
          />
        )}
        {canCancel && (
          <ConfirmButton
            label="Cancel booking" question="Cancel this booking?" confirmLabel="Yes, cancel it" className="btn-danger"
            explanation={booking.refundQuote > 0 ? `The customer gets ${rupees(booking.refundQuote)} back. A refund is opened for it.` : 'Nothing was paid, so there is nothing to pay back.'}
            onConfirm={() => change(`/api/bookings/${id}/cancel`, 'Booking cancelled')} disabled={isBusy}
          />
        )}
      </PageHead>
      <div className="space-y-6">
        <section aria-label="Booking" className="card p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <Badge {...BOOKING_STATUS[booking.status]} />
            {booking.checkedInAt && <Badge tone="good" icon="check" label={`Boarded ${dateTime(booking.checkedInAt)}`} />}
          </div>
          <Facts
            items={[
              ['Trip', <a key="trip" href={linkTo(`trips/${booking.trip}`)} className="inline-link">{booking.from} to {booking.to}</a>],
              ['Departure', `${longDate(booking.date)}, ${booking.time}`], ['Bus', [booking.busName, booking.busnumber].filter(Boolean).join(', ')],
              ['Passenger', booking.passengerName], ['Phone', <a key="phone" href={`tel:${booking.phone}`} className="inline-link">{booking.phone}</a>], ['Gets on at', booking.boardingPoint],
              ['Seats', booking.seats.join(', ')], ['Total', rupees(booking.totalPrice)], ['Ticket number', booking.ticketNumber],
              ['Booked by', booking.user ? `${booking.user.username}, ${booking.user.email}` : 'Deleted account'], ['Booked on', dateTime(booking.createdAt)],
              ['Cancelled', booking.cancelledAt && `${dateTime(booking.cancelledAt)}, by ${CANCELLED_BY[booking.cancelledBy] ?? 'unknown'}`],
            ]}
          />
        </section>
        {booking.payments.length > 0 && <section><h2 className="mb-3 text-lg">Payments</h2><DataTable label="Payments" columns={PAYMENT_COLUMNS} rows={booking.payments} /></section>}
        {booking.refunds.length > 0 && <section><h2 className="mb-3 text-lg">Refunds</h2><DataTable label="Refunds" columns={REFUND_COLUMNS} rows={booking.refunds} /></section>}
      </div>
    </>
  );
};

export default BookingPage;
