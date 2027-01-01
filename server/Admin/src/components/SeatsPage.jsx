import React, { useEffect, useState } from 'react';
import { api } from '../api';
import DataTable from './DataTable';

const COLUMNS = [
  { title: 'Seats', render: (booking) => booking.seats.join(', ') },
  { title: 'Name', render: (booking) => booking.passengerName },
  { title: 'Phone Number', render: (booking) => booking.phone },
];

// Shows who sits where on one trip. The trip is chosen on the Trips page.
const SeatsPage = ({ tripId, onChooseTrip, onSessionExpired }) => {
  const [trip, setTrip] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!tripId) return undefined;
    const controller = new AbortController();
    setTrip(null);
    setError('');
    api(`/api/admin/trips/${tripId}`, { signal: controller.signal })
      .then(({ data }) => setTrip(data))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        if (err.status === 401) onSessionExpired();
        else setError(err.message);
      });
    return () => controller.abort();
  }, [tripId, onSessionExpired]);

  const passengerOf = new Map(
    trip?.bookings.flatMap((booking) => booking.seats.map((seat) => [seat, booking.passengerName])),
  );

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-700 mb-4">Seats</h2>
      <button onClick={onChooseTrip} className="mb-4 text-blue-600 hover:underline">
        {tripId ? 'Choose another trip' : 'Choose a trip, then select Seats'}
      </button>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {tripId && !trip && !error && <p role="status" className="text-sm text-gray-500">Loading...</p>}

      {trip && (
        <>
          <p className="mb-4 text-gray-700">
            {trip.from} to {trip.to}, {trip.date} at {trip.time}. {trip.availableSeats} of {trip.seats} seats are free.
          </p>
          <ul className="grid grid-cols-4 gap-2 max-w-md mb-6">
            {Array.from({ length: trip.seats }, (_, index) => index + 1).map((seat) => {
              const name = passengerOf.get(seat);
              return (
                <li key={seat} className={`p-2 border rounded text-center text-sm ${name ? 'bg-blue-600 text-white' : 'bg-white text-gray-700'}`}>
                  <span className="block font-semibold">{seat}</span>
                  <span className="block truncate" title={name}>{name ?? 'Free'}</span>
                </li>
              );
            })}
          </ul>
          {trip.bookings.length > 0 && <DataTable columns={COLUMNS} rows={trip.bookings} />}
        </>
      )}
    </div>
  );
};

export default SeatsPage;
