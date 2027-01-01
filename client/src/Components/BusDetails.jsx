import { Link, useParams } from 'react-router-dom';
import { plural } from '../format';
import { useApi } from '../useApi';
import Amenities from './Amenities';
import LoadState from './LoadState';
import Rating from './Rating';
import SeatMap from './SeatMap';
import { PageSkeleton } from './Skeletons';

const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'Asia/Kathmandu' });

const BusDetails = () => {
  const { id } = useParams();
  const { data: bus, error, reload } = useApi(`/api/bus/${id}`);
  const reviews = useApi(`/api/bus/${id}/reviews?limit=20`);
  if (!bus) return error ? <div className="page"><LoadState error={error} onRetry={reload} /></div> : <PageSkeleton />;

  return (
    <div className="page space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl">{bus.name || bus.busnumber}</h1>
        <p className="mt-2 text-muted">{[bus.operator?.name, bus.busnumber, bus.category, bus.bustype, plural(bus.seats, 'seat')].filter(Boolean).join(', ')}</p>
        <p className="mt-2"><Rating rating={bus.rating ?? 0} count={bus.ratingCount ?? 0} /></p>
      </div>
      {bus.images?.length > 0 && (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {bus.images.map((url, index) => (
            <li key={url}><img src={url} alt={`${bus.name || bus.busnumber}, picture ${index + 1}`} loading="lazy" referrerPolicy="no-referrer" className="h-52 w-full rounded-2xl object-cover shadow-soft" /></li>
          ))}
        </ul>
      )}
      <Amenities items={bus.amenities ?? []} />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <section aria-labelledby="layout" className="card p-5">
          <h2 id="layout" className="mb-4 text-lg">Seats</h2>
          <SeatMap layout={bus.layout} takenSeats={[]} heldSeats={[]} disabledSeats={bus.disabledSeats ?? []} chosen={[]} readOnly />
        </section>
        <section aria-labelledby="reviews" className="card p-5">
          <h2 id="reviews" className="mb-4 text-lg">What passengers say</h2>
          <LoadState loading={reviews.loading} error={reviews.error} onRetry={reviews.reload} skeleton={<div className="skeleton h-24" />} />
          {reviews.data?.length === 0 && <p className="text-muted">Nobody has reviewed this bus yet.</p>}
          <ul className="divide-y divide-line">
            {reviews.data?.map((review) => (
              <li key={review._id} className="py-4 first:pt-0">
                <p className="flex flex-wrap items-center gap-2 font-semibold">{review.name}<span className="text-sm font-normal text-muted">{review.rating} of 5, {date.format(new Date(review.createdAt))}</span></p>
                {review.comment && <p className="mt-1 break-words text-muted">{review.comment}</p>}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <Link to="/booknow" className="btn-primary">Find a trip</Link>
    </div>
  );
};

export default BusDetails;
