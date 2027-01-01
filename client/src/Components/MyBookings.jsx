import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { api } from '../api';

const LIMIT = 100;
const STATUS = {
  confirmed: { label: 'Confirmed', color: 'text-green-600' },
  pending: { label: 'Pending', color: 'text-yellow-600' },
  cancelled: { label: 'Cancelled', color: 'text-red-600' },
};

const MyBookings = () => {
  const [bookings, setBookings] = useState(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState(null);
  const [confirmingId, setConfirmingId] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const load = useCallback(async (signal) => {
    try {
      const { data, headers } = await api(`/api/bookings/mine?limit=${LIMIT}`, { signal });
      setBookings(data);
      setTotal(Number(headers.get('X-Total-Count')) || 0);
      setError(null);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const handleCancel = async (id) => {
    setIsCancelling(true);
    try {
      await api(`/api/bookings/${id}/cancel`, { method: 'POST' });
      toast.success('Booking cancelled.');
    } catch (err) {
      toast.error(err.message);
    }
    await load();
    setConfirmingId(null);
    setIsCancelling(false);
  };

  return (
    <div className="pt-28 pb-10 px-4 md:px-24 min-h-screen">
      <h1 className="text-2xl font-bold mb-6">My Bookings</h1>

      {error?.status === 401 && (
        <p>
          Please <Link to="/login" state={{ from: '/mybookings' }} className="underline">log in</Link> to see your bookings.
        </p>
      )}
      {error && error.status !== 401 && <p role="alert">{error.message}</p>}
      {!error && !bookings && <p>Loading...</p>}
      {!error && bookings?.length === 0 && (
        <p>You have no bookings yet. <Link to="/booknow" className="underline">Find a bus</Link></p>
      )}

      {!error && bookings?.map((booking) => (
        <div key={booking._id} className="p-4 mb-4 border rounded shadow-sm bg-white text-purple-700 flex flex-wrap justify-between items-center gap-4">
          <div>
            <h2 className="text-lg font-semibold">{booking.from} to {booking.to}</h2>
            <p>{booking.date} at {booking.time}</p>
            <p>Bus Number: {booking.busnumber}</p>
            <p>Seats: {booking.seats.join(', ')}</p>
            <p>Passenger: {booking.passengerName}</p>
            <p>Total: Rs. {booking.totalPrice}</p>
            <p>Booking ID: {booking._id.slice(-8).toUpperCase()}</p>
            <p className={STATUS[booking.status].color}>{STATUS[booking.status].label}</p>
          </div>
          {booking.status !== 'cancelled' && new Date(booking.departureAt) > new Date() && (
            confirmingId === booking._id ? (
              <div className="space-x-2">
                <span>Cancel this booking?</span>
                <button onClick={() => handleCancel(booking._id)} disabled={isCancelling} className="px-3 py-2 rounded bg-red-600 text-white disabled:opacity-50">
                  Yes, cancel it
                </button>
                <button onClick={() => setConfirmingId(null)} disabled={isCancelling} className="px-3 py-2 border rounded">
                  Keep it
                </button>
              </div>
            ) : (
              <button onClick={() => setConfirmingId(booking._id)} className="px-4 py-2 border rounded">
                Cancel booking
              </button>
            )
          )}
        </div>
      ))}
      {!error && total > LIMIT && <p>Showing your latest {LIMIT} bookings.</p>}
    </div>
  );
};

export default MyBookings;
