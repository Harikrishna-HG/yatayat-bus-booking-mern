import React from 'react';
import { usePagedList } from '../usePagedList';
import DataTable from './DataTable';
import ListStatus from './ListStatus';
import Pager from './Pager';

const COLUMNS = [
  { title: 'Name', render: (booking) => booking.passengerName },
  { title: 'Phone Number', render: (booking) => booking.phone },
  { title: 'Trip', render: (booking) => `${booking.from} to ${booking.to}` },
  { title: 'Departure Time', render: (booking) => `${booking.date} ${booking.time}` },
  { title: 'Bus', render: (booking) => booking.busnumber },
  { title: 'Seats', render: (booking) => booking.seats.join(', ') },
];

// One row per confirmed booking, because a booking has one contact person.
const PassengerTable = ({ onSessionExpired }) => {
  const { items: bookings, loading, error, page, pageCount, setPage } =
    usePagedList('/api/admin/bookings?status=confirmed', onSessionExpired);

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-700 mb-4">Passengers</h2>
      <ListStatus loading={loading} error={error} isEmpty={bookings.length === 0} emptyText="No passengers yet." />
      {bookings.length > 0 && <DataTable columns={COLUMNS} rows={bookings} />}
      <Pager page={page} pageCount={pageCount} setPage={setPage} disabled={loading} />
    </div>
  );
};

export default PassengerTable;
