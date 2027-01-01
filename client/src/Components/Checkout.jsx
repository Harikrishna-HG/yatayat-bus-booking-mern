import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { api } from '../api';
import { rupees } from '../format';
import { useApi } from '../useApi';
import BookingSummary from './BookingSummary';
import Countdown from './Countdown';
import LoadState from './LoadState';
import Notice from './Notice';
import { PageSkeleton } from './Skeletons';

// eSewa takes the payment details as a form, Khalti as a link. Both come from our server.
const goToGateway = ({ method, url, fields }) => {
  if (method === 'GET') return window.location.assign(url);
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = url;
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.append(input);
  }
  document.body.append(form);
  return form.submit();
};

const Checkout = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: booking, loading, error, reload } = useApi(`/api/bookings/${id}`);
  const methods = useApi('/api/payments/methods');
  const [provider, setProvider] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  if (!booking) return error ? <div className="page"><LoadState error={error} onRetry={reload} /></div> : <PageSkeleton />;
  if (['confirmed', 'cancelled'].includes(booking.status)) return <Navigate to={`/bookings/${id}`} replace />;

  const isOver = ['expired', 'failed'].includes(booking.status) || new Date(booking.heldUntil) <= new Date();
  const chosen = provider || methods.data?.[0]?.id;

  const handlePay = async (event) => {
    event.preventDefault();
    setIsBusy(true);
    try {
      const { data } = await api(`/api/bookings/${id}/pay`, { method: 'POST', body: { provider: chosen } });
      if (data.alreadyPaid) navigate(`/bookings/${id}`, { replace: true });
      else goToGateway(data.checkout);
    } catch (err) {
      toast.error(err.message);
      setIsBusy(false);
      reload();
    }
  };

  const handleCancel = async () => {
    setIsBusy(true);
    try {
      await api(`/api/bookings/${id}/cancel`, { method: 'POST' });
      navigate(`/trips/${booking.trip}`);
    } catch (err) {
      toast.error(err.message);
      setIsBusy(false);
    }
  };

  return (
    <div className="page">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl">Pay for your seats</h1>
        {!isOver && <Countdown until={booking.heldUntil} onEnd={reload} />}
      </div>
      {isOver ? (
        <div className="card space-y-4 p-6">
          <h2 className="text-xl">The time to pay has run out</h2>
          <p className="text-muted">Your seats went back on sale. If you already paid, the ticket or a refund will show up in your bookings.</p>
          <div className="flex flex-wrap gap-3">
            <Link to={`/trips/${booking.trip}`} className="btn-primary">Choose seats again</Link>
            <Link to="/mybookings" className="btn-plain">My bookings</Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_22rem]">
          <section className="card p-5 sm:p-6" aria-label="Your booking"><BookingSummary booking={booking} /></section>
          <form onSubmit={handlePay} className="glass space-y-4 p-5 lg:sticky lg:top-24">
            <h2 className="text-lg">How do you want to pay?</h2>
            <LoadState loading={methods.loading} error={methods.error} onRetry={methods.reload} skeleton={<div className="skeleton h-28" />} />
            {methods.data?.length === 0 && (
              <Notice tone="warn">
                Online payment is not available right now. You can pay cash at a counter of the bus company with the reference {booking.reference}, before the time runs out.
              </Notice>
            )}
            {methods.data?.length > 0 && (
              <>
                <fieldset className="space-y-3">
                  <legend className="sr-only">Payment method</legend>
                  {methods.data.map(({ id: method, name }) => (
                    <label key={method} className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-xl border-2 px-4 font-semibold transition-colors ${chosen === method ? 'border-accent bg-accent-soft' : 'border-line bg-surface'}`}>
                      <input type="radio" name="provider" value={method} checked={chosen === method} onChange={() => setProvider(method)} className="h-4 w-4 accent-accent" />
                      {name}
                    </label>
                  ))}
                </fieldset>
                <button type="submit" disabled={isBusy} className="btn-primary w-full">{isBusy ? 'Opening the wallet' : `Pay ${rupees(booking.totalPrice)}`}</button>
                <p className="text-sm text-muted">You finish the payment on the wallet&apos;s own page. We never see your wallet password.</p>
              </>
            )}
            <button type="button" onClick={handleCancel} disabled={isBusy} className="btn-plain w-full">{loading ? 'Loading' : 'Give up these seats'}</button>
          </form>
        </div>
      )}
    </div>
  );
};

export default Checkout;
