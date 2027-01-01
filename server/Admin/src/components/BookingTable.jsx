import React from 'react';
import { api } from '../api';
import { useAction } from '../useAction';
import { usePagedList } from '../usePagedList';
import ConfirmButton from './ConfirmButton';
import DataTable from './DataTable';
import ListStatus from './ListStatus';
import Pager from './Pager';

const STATUS = {
  confirmed: { label: 'Confirmed', color: 'text-green-600' },
  pending: { label: 'Pending', color: 'text-yellow-600' },
  cancelled: { label: 'Cancelled', color: 'text-red-600' },
};

const BookingTable = ({ onSessionExpired }) => {
  const { items: bookings, total, loading, error, page, pageCount, setPage, reload } =
    usePagedList('/api/admin/bookings', onSessionExpired);
  const { run, isBusy, error: actionError } = useAction(onSessionExpired);

  const cancel = async (id) => {
    if (await run(() => api(`/api/bookings/${id}/cancel`, { method: 'POST' }))) reload();
  };

  const columns = [
    { title: 'ID', render: (booking) => booking._id.slice(-8).toUpperCase() },
    { title: 'Name', render: (booking) => booking.passengerName },
    { title: 'Trip', render: (booking) => `${booking.from} to ${booking.to}` },
    { title: 'Date Booked', render: (booking) => new Date(booking.createdAt).toLocaleDateString() },
    { title: 'Departure Time', render: (booking) => `${booking.date} ${booking.time}` },
    { title: 'Seats', render: (booking) => booking.seats.join(', ') },
    { title: 'Total', render: (booking) => `Rs. ${booking.totalPrice}` },
    {
      title: 'Booking Status',
      render: (booking) => <span className={STATUS[booking.status].color}>{STATUS[booking.status].label}</span>,
    },
    {
      title: 'Actions',
      render: (booking) => booking.status !== 'cancelled' && (
        <ConfirmButton
          label="Cancel"
          question="Cancel this booking?"
          confirmLabel="Yes, cancel it"
          description={`Cancel booking ${booking._id.slice(-8).toUpperCase()}`}
          onConfirm={() => cancel(booking._id)}
          disabled={isBusy}
        />
      ),
    },
  ];

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-700 mb-4">Bookings ({total})</h2>
      <ListStatus loading={loading} error={error || actionError} isEmpty={bookings.length === 0} emptyText="No bookings yet." />
      {bookings.length > 0 && <DataTable columns={columns} rows={bookings} />}
      <Pager page={page} pageCount={pageCount} setPage={setPage} disabled={loading} />
    </div>
  );
};

export default BookingTable;
