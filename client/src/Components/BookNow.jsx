import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import BookingModal from './BookingModal';

const inputClass = 'w-full text-purple-700 mt-1 p-2 border rounded focus:outline-none focus:ring-2 focus:ring-purple-600';

// Today's date in Nepal, as YYYY-MM-DD. Trips are listed in Nepal time.
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kathmandu' });

const searchTrips = async (from, to, date) => {
  const { data } = await api(`/api/trips?${new URLSearchParams({ from, to, date })}`);
  return { title: `${from} to ${to}, ${date}`, trips: data };
};

const BookNow = ({ user }) => {
  const navigate = useNavigate();
  const location = useLocation();
  // The search lives in the address, so it is still there after logging in.
  const [params, setParams] = useSearchParams();
  const [form, setForm] = useState({
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
    date: params.get('date') ?? '',
    returnDate: params.get('returnDate') ?? '',
  });
  const [tripType, setTripType] = useState(params.get('returnDate') ? 'round-trip' : 'one-way');
  const [places, setPlaces] = useState([]);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedTripId, setSelectedTripId] = useState(null);

  // Suggestions only. Searching still works if this fails.
  useEffect(() => {
    const controller = new AbortController();
    api('/api/routes', { signal: controller.signal })
      .then(({ data }) => setPlaces([...new Set(data.flatMap((route) => [route.from, route.to]))].sort()))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const from = params.get('from');
    const to = params.get('to');
    const date = params.get('date');
    const returnDate = params.get('returnDate');
    if (!from || !to || !date) return undefined;

    let ignore = false; // set when a newer search replaces this one
    setLoading(true);
    setError('');
    Promise.all([searchTrips(from, to, date), ...(returnDate ? [searchTrips(to, from, returnDate)] : [])])
      .then((legs) => !ignore && setResults(legs))
      .catch((err) => {
        if (ignore) return;
        setResults(null);
        setError(err.message);
      })
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [params]);

  const handleInput = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    const { returnDate, ...search } = form;
    setParams(tripType === 'round-trip' ? { ...search, returnDate } : search);
  };

  const handleBookNow = (tripId) => {
    if (user) setSelectedTripId(tripId);
    else navigate('/login', { state: { from: location.pathname + location.search } });
  };

  return (
    <div className="flex flex-wrap pt-24 mb-8 px-2">
      {/* Booking Form */}
      <div className="w-full lg:w-1/2 p-5 bg-white rounded shadow-2xl self-start">
        <form onSubmit={handleSubmit} className="space-y-5">
          <datalist id="places">
            {places.map((place) => <option key={place} value={place} />)}
          </datalist>
          <div>
            <label htmlFor="from" className="block text-purple-700">From:</label>
            <input
              id="from"
              type="text"
              name="from"
              list="places"
              value={form.from}
              onChange={handleInput}
              className={inputClass}
              placeholder="Enter starting location"
              required
            />
          </div>
          <div>
            <label htmlFor="to" className="block text-purple-700">To:</label>
            <input
              id="to"
              type="text"
              name="to"
              list="places"
              value={form.to}
              onChange={handleInput}
              className={inputClass}
              placeholder="Enter destination location"
              required
            />
          </div>
          <div>
            <label htmlFor="date" className="block text-purple-700">Date:</label>
            <input
              id="date"
              type="date"
              name="date"
              min={today()}
              value={form.date}
              onChange={handleInput}
              className={inputClass}
              required
            />
          </div>
          <div className="flex items-center space-x-4">
            <div>
              <input
                type="radio"
                id="one-way"
                name="tripType"
                value="one-way"
                checked={tripType === 'one-way'}
                onChange={(e) => setTripType(e.target.value)}
                className="mr-1"
              />
              <label htmlFor="one-way" className="text-purple-700">One-way</label>
            </div>
            <div>
              <input
                type="radio"
                id="two-way"
                name="tripType"
                value="round-trip"
                checked={tripType === 'round-trip'}
                onChange={(e) => setTripType(e.target.value)}
                className="mr-1"
              />
              <label htmlFor="two-way" className="text-purple-700">Round-trip</label>
            </div>
          </div>
          {tripType === 'round-trip' && (
            <div>
              <label htmlFor="returnDate" className="block text-purple-700">Return date:</label>
              <input
                id="returnDate"
                type="date"
                name="returnDate"
                min={form.date || today()}
                value={form.returnDate}
                onChange={handleInput}
                className={inputClass}
                required
              />
            </div>
          )}
          <button
            type="submit"
            className="w-full p-2 bg-purple-600 text-white rounded hover:bg-purple-700"
          >
            Search
          </button>
        </form>
      </div>

      {/* Search Results */}
      <div className="w-full lg:w-1/2 p-5 space-y-5" aria-live="polite">
        {loading && <p>Searching...</p>}
        {error && <p role="alert">{error}</p>}
        {!loading && !error && !results && (
          <p>No search results yet. Fill out the form and click &quot;Search&quot; to see available buses.</p>
        )}
        {!loading && results?.map(({ title, trips }) => (
          <section key={title} className="space-y-5">
            <h2 className="text-lg font-semibold break-words">{title}</h2>
            {trips.length === 0 && <p>No buses found for this day.</p>}
            {trips.map((trip) => <TripCard key={trip._id} trip={trip} onBookNow={handleBookNow} />)}
          </section>
        ))}
      </div>

      {selectedTripId && (
        <BookingModal tripId={selectedTripId} user={user} onClose={() => setSelectedTripId(null)} />
      )}
    </div>
  );
};

const TripCard = ({ trip, onBookNow }) => (
  <div className="p-4 border rounded shadow-sm bg-white">
    <div className="flex justify-between items-center">
      <div>
        <h3 className="text-lg font-semibold text-purple-700">Departure: {trip.time}</h3>
        <p className="text-purple-700">Bus Number: {trip.bus?.busnumber ?? 'To be announced'}</p>
        {trip.bus && (
          <>
            <p className="text-purple-700">Type: {trip.bus.bustype}</p>
            <p className="text-purple-700">Category: {trip.bus.category}</p>
            <p className="text-purple-700">Contact: {trip.bus.contact}</p>
          </>
        )}
        <p className="text-purple-700">Price: Rs. {trip.price}</p>
        <p className="text-purple-700">Available Seats: {trip.availableSeats}</p>
      </div>
      <button
        onClick={() => onBookNow(trip._id)}
        disabled={trip.availableSeats === 0}
        className="px-4 py-2 bg-purple-700 text-white rounded hover:border hover:bg-white hover:text-purple-700 disabled:opacity-50"
      >
        {trip.availableSeats === 0 ? 'Full' : 'Book Now'}
      </button>
    </div>
  </div>
);

export default BookNow;
