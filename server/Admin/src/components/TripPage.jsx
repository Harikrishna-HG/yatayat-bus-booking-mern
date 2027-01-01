import { useState } from 'react';
import { api } from '../api';
import { BOOKING_STATUS, longDate, nepalTime, rupees } from '../format';
import { linkTo } from '../navigation';
import { useAction } from '../useAction';
import { useApi } from '../useApi';
import Badge from './Badge';
import ConfirmButton from './ConfirmButton';
import DataTable from './DataTable';
import Facts from './Facts';
import Icon from './Icon';
import LoadState from './LoadState';
import PageHead from './PageHead';
import SeatMap, { SeatLegend } from './SeatMap';
import TripForm from './TripForm';

const COLUMNS = [
  { title: 'Seats', render: (booking) => <strong>{booking.seats.join(', ')}</strong> },
  { title: 'Passenger', render: (booking) => booking.passengerName },
  { title: 'Phone', render: (booking) => <a href={`tel:${booking.phone}`} className="inline-link">{booking.phone}</a> },
  { title: 'Gets on at', render: (booking) => booking.boardingPoint || '-' },
  { title: 'Booking', render: (booking) => <a href={linkTo(`bookings/${booking._id}`)} className="text-action">{booking.reference ?? 'Open'}</a> },
  { title: 'Status', render: (booking) => (booking.checkedInAt ? <Badge tone="good" icon="check" label="Boarded" /> : <Badge {...BOOKING_STATUS[booking.status]} />) },
];

const LEGEND = [['free', 'Free'], ['booked', 'Booked'], ['boarded', 'Boarded'], ['held', 'On hold'], ['closed', 'Not for sale']];

// One trip: who sits where, and the passenger list to print for the driver.
const TripPage = ({ id }) => {
  const { data: trip, loading, error, reload } = useApi(`/api/admin/trips/${id}`);
  const { run, isBusy } = useAction();
  const [isEditing, setIsEditing] = useState(false);
  const back = { to: 'trips', label: 'Trips' };
  if (!trip) return <><PageHead title="Trip" back={back} /><LoadState loading={loading} error={error} onRetry={reload} /></>;

  const canChange = trip.status === 'scheduled' && new Date(trip.departureAt) > new Date();
  const passengers = [...trip.bookings].sort((a, b) => Math.min(...a.seats) - Math.min(...b.seats));
  const bookingOf = new Map(passengers.flatMap((booking) => booking.seats.map((seat) => [seat, booking])));
  const stateOf = (seat) => {
    const booking = bookingOf.get(seat);
    if (booking && booking.status === 'confirmed') return { look: booking.checkedInAt ? 'boarded' : 'booked', title: booking.passengerName };
    if (trip.heldSeats.includes(seat)) return { look: 'held', title: 'on hold' };
    return trip.disabledSeats.includes(seat) ? { look: 'closed', title: 'not for sale' } : { look: 'free', title: 'free' };
  };

  const cancel = async () => {
    if (await run(() => api(`/api/trips/${id}/cancel`, { method: 'POST' }), 'Trip cancelled')) reload();
  };

  return (
    <>
      <PageHead title={`${trip.from} to ${trip.to}`} intro={`${longDate(trip.date)}, ${trip.time}`} back={back}>
        <button type="button" onClick={() => window.print()} className="btn-plain"><Icon name="print" />Print list</button>
        {canChange && <button type="button" onClick={() => setIsEditing(true)} className="btn-plain"><Icon name="pen" />Change</button>}
        {canChange && (
          <ConfirmButton
            label="Cancel trip" question="Cancel this trip?" confirmLabel="Yes, cancel it" className="btn-danger" onConfirm={cancel} disabled={isBusy}
            explanation={passengers.length ? `All ${passengers.length} bookings are cancelled too. Everyone who paid gets the full amount back.` : 'Nobody has booked it yet.'}
          />
        )}
      </PageHead>
      <div className="space-y-6">
        <section aria-label="Trip" className="card p-5 sm:p-6">
          <div className="no-print mb-5"><Badge {...(trip.status === 'cancelled' ? { tone: 'bad', icon: 'ban', label: 'Cancelled' } : canChange ? { tone: 'good', icon: 'check', label: 'On sale' } : { label: 'Left' })} /></div>
          <Facts
            items={[
              ['Bus', [trip.bus?.name, trip.bus?.busnumber ?? 'Deleted bus'].filter(Boolean).join(', ')], ['Company', trip.operator?.name ?? 'Own bus'], ['Arrives', trip.arrivalAt && nepalTime(trip.arrivalAt)],
              ['Price per seat', rupees(trip.price)], ['Seats free', `${trip.availableSeats} of ${trip.seats}`], ['People get on at', trip.boardingPoints.join(', ')],
            ]}
          />
        </section>
        <section aria-labelledby="passengers">
          <h2 id="passengers" className="mb-3 text-lg">Passengers</h2>
          {passengers.length ? <DataTable label="Passengers" columns={COLUMNS} rows={passengers} /> : <p className="card p-8 text-center text-muted">Nobody has booked this trip yet.</p>}
        </section>
        <section aria-labelledby="seats" className="card no-print p-5 sm:p-6">
          <h2 id="seats" className="mb-4 text-lg">Seats</h2>
          <div className="mb-5"><SeatLegend items={LEGEND} /></div>
          <SeatMap decks={trip.layout.decks} stateOf={stateOf} />
        </section>
      </div>
      {isEditing && <TripForm trip={trip} onClose={() => setIsEditing(false)} onSaved={() => { setIsEditing(false); reload(); }} />}
    </>
  );
};

export default TripPage;
