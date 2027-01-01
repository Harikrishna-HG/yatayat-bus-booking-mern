import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { api } from '../api';
import { longDate, plural, rupees } from '../format';
import { useSession } from '../session';
import { useApi } from '../useApi';
import Amenities from './Amenities';
import Field from './Field';
import LoadState from './LoadState';
import Rating from './Rating';
import RouteLine from './RouteLine';
import SeatMap from './SeatMap';
import { SeatSkeleton } from './Skeletons';

const REFRESH_MS = 20_000;

const readSeats = (params) => (params.get('seats') ?? '').split(',').map(Number).filter((seat) => seat > 0);

// Choose seats and enter the passenger. The chosen seats are copied to the address, so they are
// still there after logging in or going back.
const TripPage = () => {
  const { id } = useParams();
  const { user } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const { data: trip, loading, error, reload } = useApi(`/api/trips/${id}`, { refreshMs: REFRESH_MS });
  const [passenger, setPassenger] = useState({ passengerName: '', phone: '', boardingPoint: '' });
  const [isBusy, setIsBusy] = useState(false);
  const requestId = useRef(crypto.randomUUID());

  // The address is updated a moment later than the screen, so quick taps are counted here.
  const [chosen, setChosenSeats] = useState(() => readSeats(params));
  const seatsKey = chosen.join(',');

  const setChosen = (seats) => {
    const sorted = [...seats].sort((a, b) => a - b);
    setChosenSeats(sorted);
    const next = new URLSearchParams(params);
    if (sorted.length > 0) next.set('seats', sorted.join(','));
    else next.delete('seats');
    setParams(next, { replace: true, preventScrollReset: true });
  };

  // Start with the account's own details. They can be changed for someone else.
  useEffect(() => {
    if (user) setPassenger((previous) => ({ ...previous, passengerName: previous.passengerName || user.username, phone: previous.phone || user.phone }));
  }, [user]);

  // Another choice is another booking, so it gets its own request id.
  useEffect(() => {
    requestId.current = crypto.randomUUID();
  }, [seatsKey]);

  // Let go of seats that someone else took while the page was open.
  const lost = trip ? chosen.filter((seat) => trip.takenSeats.includes(seat) || trip.disabledSeats.includes(seat) || seat > trip.seats) : [];
  const lostKey = lost.join(',');
  useEffect(() => {
    if (!lostKey) return;
    toast.info(`Seat ${lostKey.replaceAll(',', ', ')} was just taken. Please choose another one.`);
    setChosen(chosen.filter((seat) => !lost.includes(seat)));
    // Only when the list of lost seats changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lostKey]);

  if (!trip) {
    return (
      <div className="page">
        <h1 className="mb-6 text-3xl">Choose your seats</h1>
        <LoadState loading={loading} error={error} onRetry={reload} skeleton={<SeatSkeleton />} />
      </div>
    );
  }

  const isOpen = trip.status === 'scheduled' && new Date(trip.departureAt) > new Date();
  const { bus } = trip;

  const toggle = (seat) => {
    if (chosen.includes(seat)) return setChosen(chosen.filter((other) => other !== seat));
    if (chosen.length >= trip.maxSeats) return toast.info(`You can book at most ${trip.maxSeats} seats on a trip.`);
    return setChosen([...chosen, seat]);
  };

  const handleInput = (event) => setPassenger({ ...passenger, [event.target.name]: event.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!user) return navigate('/login', { state: { from: location.pathname + location.search } });
    setIsBusy(true);
    try {
      const { boardingPoint, ...details } = passenger;
      const { data: booking } = await api('/api/bookings', {
        method: 'POST',
        body: { tripId: id, seats: chosen, requestId: requestId.current, ...details, ...(boardingPoint && { boardingPoint }) },
      });
      navigate(booking.status === 'confirmed' ? `/bookings/${booking._id}` : `/bookings/${booking._id}/pay`);
    } catch (err) {
      toast.error(err.message);
      if (err.status === 401) navigate('/login', { state: { from: location.pathname + location.search } });
      else reload();
      setIsBusy(false);
    }
  };

  return (
    <div className="page">
      <h1 className="mb-2 text-2xl sm:text-3xl">Choose your seats</h1>
      <p className="mb-6 text-muted">{longDate(trip.date)}, {trip.from} to {trip.to}</p>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-6">
          <section className="card space-y-4 p-5" aria-label="Trip">
            <RouteLine {...trip} />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-dashed border-line pt-4">
              {bus ? <Link to={`/bus/${bus._id}`} className="inline-link">{bus.name || bus.busnumber}</Link> : <span>Bus</span>}
              <span className="text-sm text-muted">{[trip.operator?.name, bus?.category, bus?.bustype].filter(Boolean).join(', ')}</span>
              {bus && <Rating rating={bus.rating ?? 0} count={bus.ratingCount ?? 0} />}
            </div>
            <Amenities items={trip.amenities} />
            {trip.stops.length > 0 && <p className="text-sm text-muted">Stops at {trip.stops.join(', ')}</p>}
          </section>
          <section className="card p-4 sm:p-6" aria-label="Seat map">
            <SeatMap {...trip} chosen={chosen} onToggle={toggle} readOnly={!isOpen} />
          </section>
        </div>

        <form onSubmit={handleSubmit} className="glass space-y-4 p-5 lg:sticky lg:top-24" aria-label="Passenger">
          {!isOpen ? (
            <p className="font-semibold">This trip can no longer be booked.</p>
          ) : (
            <>
              <h2 className="text-lg">Passenger</h2>
              <Field label="Full name" name="passengerName" value={passenger.passengerName} onChange={handleInput} required maxLength={100} autoComplete="name" />
              <Field label="Mobile number" name="phone" type="tel" value={passenger.phone} onChange={handleInput} required minLength={10} maxLength={20} autoComplete="tel" hint="The bus staff may call this number." />
              {trip.boardingPoints.length > 0 && (
                <Field as="select" label="Where will you get on?" name="boardingPoint" value={passenger.boardingPoint} onChange={handleInput} required>
                  <option value="">Choose a place</option>
                  {trip.boardingPoints.map((point) => <option key={point}>{point}</option>)}
                </Field>
              )}
              <dl className="space-y-2 border-t border-dashed border-line pt-4">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Seats</dt>
                  <dd className="text-right font-semibold" aria-live="polite">{chosen.length > 0 ? chosen.join(', ') : 'None chosen yet'}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Total</dt>
                  <dd className="text-xl font-bold">{rupees(trip.price * chosen.length)}</dd>
                </div>
              </dl>
              <button type="submit" disabled={isBusy || chosen.length === 0} className="btn-primary w-full">
                {isBusy ? 'Reserving your seats' : user ? 'Continue to payment' : 'Log in and continue'}
              </button>
              <p className="text-sm text-muted">Your seats are held for {plural(trip.holdMinutes, 'minute')} while you pay.</p>
            </>
          )}
        </form>
      </div>
    </div>
  );
};

export default TripPage;
