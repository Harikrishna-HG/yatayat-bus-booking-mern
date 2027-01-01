import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { api, apiUrl } from '../api';
import { BOOKING_STATUS, REFUND_STATUS, longDate, rupees } from '../format';
import { useApi } from '../useApi';
import Badge from './Badge';
import BookingSummary from './BookingSummary';
import Dialog from './Dialog';
import Icon from './Icon';
import LoadState from './LoadState';
import ReviewForm from './ReviewForm';
import { PageSkeleton } from './Skeletons';

const Ticket = ({ id, booking }) => {
  const { data: ticket, loading, error, reload } = useApi(`/api/bookings/${id}/ticket`);
  return (
    <section aria-label="Ticket" className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 bg-brand-deep px-5 py-4 text-white sm:px-6">
        <p className="text-lg font-bold">Yatayat</p>
        <p className="text-sm">{booking.checkedInAt ? 'Used' : 'Bus ticket'}</p>
      </div>
      <div className="p-5 sm:p-6"><BookingSummary booking={booking} /></div>
      <div className="ticket-edge mx-3" />
      <div className="flex flex-col items-center gap-5 p-5 sm:flex-row sm:p-6">
        {ticket ? (
          <img src={ticket.qr} alt={`Code of ticket ${booking.ticketNumber}`} width="176" height="176" className="h-44 w-44 rounded-xl bg-white p-2" />
        ) : (
          <LoadState loading={loading} error={error} onRetry={reload} skeleton={<div className="skeleton h-44 w-44" />} />
        )}
        <div className="text-center sm:text-left">
          <p className="font-semibold">Show this code when you get on the bus.</p>
          <p className="mt-1 text-sm text-muted">Keep it to yourself: whoever shows it first can travel with it.</p>
          <div className="no-print mt-4 flex flex-wrap justify-center gap-3 sm:justify-start">
            <a href={apiUrl(`/api/bookings/${id}/ticket.pdf`)} className="btn-primary"><Icon name="download" />Download PDF</a>
            <button type="button" onClick={() => window.print()} className="btn-plain"><Icon name="print" />Print</button>
          </div>
        </div>
      </div>
    </section>
  );
};

const BookingDetails = () => {
  const { id } = useParams();
  const { data: booking, error, reload } = useApi(`/api/bookings/${id}`);
  const [isAsking, setIsAsking] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  if (!booking) return error ? <div className="page"><LoadState error={error} onRetry={reload} /></div> : <PageSkeleton />;

  const isUnpaid = ['held', 'payment_pending'].includes(booking.status);
  const hasLeft = new Date(booking.departureAt) <= new Date();
  const isFinished = new Date(booking.arrivalAt ?? booking.departureAt) <= new Date();
  const canCancel = (isUnpaid || booking.status === 'confirmed') && !hasLeft && !booking.checkedInAt;

  const handleCancel = async () => {
    setIsBusy(true);
    try {
      const { data } = await api(`/api/bookings/${id}/cancel`, { method: 'POST' });
      toast.success(data.refundAmount > 0 ? `Cancelled. ${rupees(data.refundAmount)} will be refunded.` : 'Booking cancelled');
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsAsking(false);
      setIsBusy(false);
    }
  };

  return (
    <div className="page max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl">{booking.from} to {booking.to}</h1>
        <Badge {...BOOKING_STATUS[booking.status]} />
      </div>

      {booking.status === 'confirmed' ? (
        <Ticket id={id} booking={booking} />
      ) : (
        <section aria-label="Booking" className="card p-5 sm:p-6"><BookingSummary booking={booking} /></section>
      )}

      {booking.refund && (
        <section aria-label="Refund" className="card flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
          <div>
            <p className="font-semibold">{rupees(booking.refund.amount)}</p>
            <p className="text-sm text-muted">{booking.refund.reason}</p>
          </div>
          <Badge {...REFUND_STATUS[booking.refund.status]} />
        </section>
      )}

      {booking.status === 'confirmed' && isFinished && !booking.reviewed && <ReviewForm bookingId={id} onDone={reload} />}

      <div className="no-print flex flex-wrap gap-3">
        {isUnpaid && <Link to={`/bookings/${id}/pay`} className="btn-primary">Pay now</Link>}
        {['expired', 'failed'].includes(booking.status) && !hasLeft && <Link to={`/trips/${booking.trip}`} className="btn-primary">Choose seats again</Link>}
        {canCancel && <button type="button" onClick={() => setIsAsking(true)} className="btn-danger">Cancel booking</button>}
        <Link to="/mybookings" className="btn-plain">All bookings</Link>
      </div>

      {isAsking && (
        <Dialog title="Cancel this booking?" onClose={() => setIsAsking(false)}>
          <p className="text-muted">
            Seat {booking.seats.join(', ')} on {longDate(booking.date)} will go to someone else. This cannot be undone.
          </p>
          {booking.status === 'confirmed' && (
            <p className="mt-3 font-semibold">{booking.refundQuote > 0 ? `You get back ${rupees(booking.refundQuote)} of ${rupees(booking.paidAmount)}.` : 'You do not get a refund.'}</p>
          )}
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button type="button" onClick={() => setIsAsking(false)} className="btn-plain">Keep it</button>
            <button type="button" onClick={handleCancel} disabled={isBusy} className="btn-danger">{isBusy ? 'Cancelling' : 'Yes, cancel'}</button>
          </div>
        </Dialog>
      )}
    </div>
  );
};

export default BookingDetails;
