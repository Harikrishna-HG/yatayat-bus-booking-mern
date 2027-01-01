import { plural } from '../format';
import { useApi } from '../useApi';
import Article from './Article';
import LoadState from './LoadState';
import { PageSkeleton } from './Skeletons';

const Terms = () => {
  const { data: rules, error, reload } = useApi('/api/settings', { cached: true });
  if (!rules) return error ? <div className="page"><LoadState error={error} onRetry={reload} /></div> : <PageSkeleton />;
  return (
    <Article
      title="Terms and refunds"
      sections={[
        ['Booking', `You can book up to ${plural(rules.maxSeatsPerBooking, 'seat')} on one trip. Chosen seats are held for ${plural(rules.holdMinutes, 'minute')}. They are yours once the payment is confirmed by the wallet, or by the bus company if you pay cash.`],
        [
          'If you cancel',
          `Up to ${plural(rules.fullRefundHours, 'hour')} before departure, you get the full fare back.`,
          `Up to ${plural(rules.partialRefundHours, 'hour')} before departure, you get ${rules.partialRefundPercent}% back.`,
          'Later than that, or if you miss the bus, there is no refund.',
        ],
        ['If the trip is cancelled', 'When the bus company cancels a trip, you get the full fare back.'],
        ['How refunds are paid', 'Refunds are sent by hand to the wallet you paid with, or in cash if you paid cash. You can follow the status in your booking.'],
        ['On the day', 'Please be at the boarding place 30 minutes early. Show the code on your ticket. A ticket works once.'],
        ['The bus company', 'The bus company named on the trip carries you and is responsible for the journey. Yatayat sells the ticket for it.'],
      ]}
    />
  );
};

export default Terms;
