import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BOOKING_STATUS, longDate, plural, rupees } from '../format';
import { useApi } from '../useApi';
import Badge from './Badge';
import LoadState from './LoadState';
import RouteLine from './RouteLine';
import { TripSkeleton } from './Skeletons';
import Tabs from './Tabs';

const PAGE_SIZE = 10;
const VIEWS = [
  { id: 'upcoming', label: 'Upcoming', empty: 'You have no trips coming up.' },
  { id: 'past', label: 'Past', empty: 'Trips you have taken will show up here.' },
  { id: 'cancelled', label: 'Cancelled', empty: 'Nothing was cancelled.' },
];

const BookingList = ({ view, empty }) => {
  const [page, setPage] = useState(1);
  const { data: bookings, headers, loading, error, reload } = useApi(`/api/bookings/mine?view=${view}&page=${page}&limit=${PAGE_SIZE}`);
  const pages = Math.ceil(Number(headers?.get('X-Total-Count') ?? 0) / PAGE_SIZE);
  // With braces: newer browsers return a promise from scrollTo, and an effect may not return one.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [page]);

  if (loading || error) return <LoadState loading={loading} error={error} onRetry={reload} skeleton={<TripSkeleton count={2} />} />;
  if (bookings.length === 0) {
    return (
      <div className="card p-8 text-center">
        <p className="text-muted">{empty}</p>
        {view === 'upcoming' && <Link to="/booknow" className="btn-primary mt-5">Find a bus</Link>}
      </div>
    );
  }
  return (
    <>
      <ul className="space-y-4">
        {bookings.map((booking) => {
          const isUnpaid = ['held', 'payment_pending'].includes(booking.status);
          return (
            <li key={booking._id} className="card p-5 transition-shadow duration-300 hover:shadow-lift">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg">{longDate(booking.date)}</h2>
                <Badge {...BOOKING_STATUS[booking.status]} />
              </div>
              <RouteLine {...booking} />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-line pt-4">
                <p className="text-sm text-muted">{plural(booking.seats.length, 'seat')}: {booking.seats.join(', ')}. {rupees(booking.totalPrice)}</p>
                <Link to={isUnpaid ? `/bookings/${booking._id}/pay` : `/bookings/${booking._id}`} className={isUnpaid ? 'btn-primary' : 'btn-plain'}>
                  {isUnpaid ? 'Pay now' : booking.status === 'confirmed' ? 'Show ticket' : 'Details'}
                  <span className="sr-only"> for {booking.from} to {booking.to}</span>
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-center gap-4">
          <button type="button" className="btn-plain" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {pages}</span>
          <button type="button" className="btn-plain" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      )}
    </>
  );
};

const MyBookings = () => {
  const [view, setView] = useState('upcoming');
  return (
    <div className="page">
      <h1 className="mb-6 text-2xl sm:text-3xl">My bookings</h1>
      <Tabs label="Bookings" tabs={VIEWS} active={view} onChange={setView}>
        <BookingList view={view} empty={VIEWS.find(({ id }) => id === view).empty} />
      </Tabs>
    </div>
  );
};

export default MyBookings;
