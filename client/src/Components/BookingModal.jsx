import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { api } from '../api';

const inputClass = 'w-full p-2 border rounded text-purple-700';

const BookingModal = ({ tripId, user, onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [trip, setTrip] = useState(null);
  const [seats, setSeats] = useState([]);
  const [passenger, setPassenger] = useState({ passengerName: user.username, phone: user.phone });
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const loadTrip = useCallback(async (signal) => {
    try {
      const { data } = await api(`/api/trips/${tripId}`, { signal });
      setTrip(data);
      // Drop seats that someone else has taken in the meantime.
      setSeats((chosen) => chosen.filter((seat) => !data.takenSeats.includes(seat)));
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
    }
  }, [tripId]);

  useEffect(() => {
    const controller = new AbortController();
    loadTrip(controller.signal);
    return () => controller.abort();
  }, [loadTrip]);

  useEffect(() => {
    const closeOnEscape = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  const toggleSeat = (seat) => {
    setError('');
    if (seats.includes(seat)) setSeats(seats.filter((chosen) => chosen !== seat));
    else if (seats.length >= trip.maxSeats) setError(`You can book at most ${trip.maxSeats} seats on a trip`);
    else setSeats([...seats, seat].sort((a, b) => a - b));
  };

  const handleInput = (e) => setPassenger({ ...passenger, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      await api('/api/bookings', { method: 'POST', body: { tripId, seats, ...passenger } });
      toast.success('Your seats are booked.');
      navigate('/mybookings');
    } catch (err) {
      if (err.status === 401) {
        toast.error('Please log in again.');
        navigate('/login', { state: { from: location.pathname + location.search } });
        return;
      }
      setError(err.message);
      setIsSaving(false);
      if (err.status === 409) loadTrip();
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-gray-800 bg-opacity-75">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-title"
        className="bg-white text-purple-700 p-6 rounded-lg shadow-lg w-full max-w-md max-h-full overflow-y-auto"
      >
        <h3 id="booking-title" className="text-xl font-bold mb-4">Choose your seats</h3>
        {error && <p role="alert" className="mb-4 text-sm text-red-600">{error}</p>}
        {!trip && !error && <p>Loading...</p>}

        {trip && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p>{trip.from} to {trip.to}, {trip.date} at {trip.time}</p>

            <div className="grid grid-cols-4 gap-2 max-h-60 overflow-y-auto p-1" role="group" aria-label="Seats">
              {Array.from({ length: trip.seats }, (_, index) => index + 1).map((seat) => {
                const taken = trip.takenSeats.includes(seat);
                const chosen = seats.includes(seat);
                return (
                  <button
                    key={seat}
                    type="button"
                    onClick={() => toggleSeat(seat)}
                    disabled={taken || isSaving}
                    aria-pressed={chosen}
                    aria-label={`Seat ${seat}${taken ? ', taken' : ''}`}
                    className={`p-2 border rounded ${
                      taken ? 'bg-gray-300 text-gray-500 line-through' : chosen ? 'bg-purple-700 text-white' : 'hover:bg-purple-100'
                    }`}
                  >
                    {seat}
                  </button>
                );
              })}
            </div>

            <div>
              <label htmlFor="passengerName" className="block mb-1">Passenger name:</label>
              <input
                id="passengerName"
                type="text"
                name="passengerName"
                value={passenger.passengerName}
                onChange={handleInput}
                maxLength={100}
                required
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="passengerPhone" className="block mb-1">Phone:</label>
              <input
                id="passengerPhone"
                type="tel"
                name="phone"
                value={passenger.phone}
                onChange={handleInput}
                minLength={10}
                maxLength={20}
                required
                className={inputClass}
              />
            </div>

            <p className="font-semibold">
              {seats.length > 0
                ? `Seats ${seats.join(', ')}. Total: Rs. ${seats.length * trip.price}`
                : 'No seats chosen yet.'}
            </p>
            <p className="p-2 text-sm rounded bg-yellow-100 text-yellow-900">
              Online payment is not available yet. You will not be charged now.
            </p>
            <button
              type="submit"
              disabled={seats.length === 0 || isSaving}
              className="w-full p-2 bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50"
            >
              {isSaving ? 'Booking...' : 'Confirm Booking'}
            </button>
          </form>
        )}
        <button type="button" onClick={onClose} disabled={isSaving} className="w-full p-2 mt-2 border rounded">
          Close
        </button>
      </div>
    </div>
  );
};

export default BookingModal;
