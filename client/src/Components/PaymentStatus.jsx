import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import Icon from './Icon';
import LoadState from './LoadState';
import { PageSkeleton } from './Skeletons';

const POLL_MS = 4000;
const MAX_POLLS = 30;

// Where the gateways send people back to. What they add to the address is ignored: our server
// asks the gateway itself.
const PaymentStatus = () => {
  const { transactionId } = useParams();
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [polls, setPolls] = useState(0);

  const check = useCallback((signal) =>
    api('/api/payments/verify', { method: 'POST', body: { transactionId }, signal })
      .then(({ data }) => {
        setResult(data);
        setError(null);
      })
      .catch((err) => err.name !== 'AbortError' && setError(err)), [transactionId]);

  const isWaiting = !error && (!result || (['pending', 'initiated'].includes(result.payment.status) && !result.payment.needsReview));
  useEffect(() => {
    if (!isWaiting || polls >= MAX_POLLS) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      check(controller.signal).then(() => !controller.signal.aborted && setPolls((count) => count + 1));
    }, polls === 0 ? 0 : POLL_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isWaiting, polls, check]);

  if (error) return <div className="page"><LoadState error={error} onRetry={() => { setError(null); setPolls(0); }} /></div>;
  if (!result) return <PageSkeleton />;

  const { payment, booking } = result;
  const isBooked = booking?.status === 'confirmed';
  const canRetry = ['failed', 'cancelled'].includes(payment.status) && booking?.status === 'payment_pending';
  const view = isBooked
    ? { icon: 'check', look: 'bg-accent text-white', title: 'Your ticket is ready', text: 'We checked the payment with the wallet and your seats are yours.' }
    : payment.status === 'success' || payment.status === 'refunded'
      ? { icon: 'circle-info', look: 'bg-warn-soft text-warn', title: 'Your money is coming back', text: 'The payment arrived, but your seats were no longer available. A refund has been opened and you can follow it in the booking.' }
      : payment.needsReview
        ? { icon: 'triangle-exclamation', look: 'bg-warn-soft text-warn', title: 'We need to check this payment', text: 'The wallet gave an answer we did not expect. Our staff will look at it. Please do not pay again.' }
        : isWaiting
          ? { icon: 'hourglass', look: 'bg-brand-soft text-link', title: 'Waiting for the wallet', text: polls >= MAX_POLLS ? 'This is taking longer than usual. You can close this page: the ticket will appear in your bookings when the payment is confirmed.' : 'This usually takes a few seconds. Please keep this page open.' }
          : { icon: 'xmark', look: 'bg-danger-soft text-danger', title: payment.status === 'cancelled' ? 'You cancelled the payment' : 'The payment did not go through', text: canRetry ? 'Your seats are still held. You can try again.' : 'Your seats went back on sale.' };

  return (
    <div className="page grid place-items-center">
      <div className="glass w-full max-w-lg p-8 text-center" role="status">
        <span className={`mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full text-2xl ${view.look}`}><Icon name={view.icon} /></span>
        <h1 className="text-2xl">{view.title}</h1>
        <p className="mt-3 text-muted">{view.text}</p>
        {isWaiting && polls < MAX_POLLS && <div className="skeleton mx-auto mt-6 h-1.5 w-40" />}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {canRetry && <Link to={`/bookings/${booking._id}/pay`} className="btn-primary">Try again</Link>}
          {booking && <Link to={`/bookings/${booking._id}`} className={isBooked ? 'btn-primary' : 'btn-plain'}>{isBooked ? 'Show my ticket' : 'Open the booking'}</Link>}
        </div>
      </div>
    </div>
  );
};

export default PaymentStatus;
