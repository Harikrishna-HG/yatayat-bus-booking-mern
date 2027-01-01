import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { useAction } from '../useAction';
import { usePagedList } from '../usePagedList';
import ConfirmButton from './ConfirmButton';
import DataTable from './DataTable';
import ListStatus from './ListStatus';
import Pager from './Pager';

const EMPTY_TRIP = { busId: '', routeId: '', date: '', time: '', price: '' };
const inputClass = 'p-2 border rounded bg-white';

const fetchAllBuses = async (signal) => {
  const buses = [];
  for (let page = 1; ; page += 1) {
    const { data } = await api(`/api/bus?page=${page}&limit=100`, { signal });
    buses.push(...data);
    if (data.length < 100) return buses;
  }
};

const TripsPage = ({ onSessionExpired, onShowSeats }) => {
  const { items: trips, total, loading, error, page, pageCount, setPage, reload } =
    usePagedList('/api/admin/trips', onSessionExpired);
  const { run, isBusy, error: actionError } = useAction(onSessionExpired);
  const [form, setForm] = useState(EMPTY_TRIP);
  const [options, setOptions] = useState({ buses: [], routes: [], ready: false });
  const [optionsError, setOptionsError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([fetchAllBuses(controller.signal), api('/api/routes', { signal: controller.signal })])
      .then(([buses, { data: routes }]) => setOptions({ buses, routes, ready: true }))
      .catch((err) => err.name !== 'AbortError' && setOptionsError(err.message));
    return () => controller.abort();
  }, []);

  const handleInput = (e) => {
    const { name, value } = e.target;
    const next = { ...form, [name]: value };
    // Start from the bus's usual price. It can still be changed for this trip.
    if (name === 'busId') next.price = String(options.buses.find((bus) => bus._id === value)?.price ?? '');
    setForm(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (await run(() => api('/api/trips', { method: 'POST', body: form }))) {
      setForm(EMPTY_TRIP);
      reload();
    }
  };

  const cancel = async (id) => {
    if (await run(() => api(`/api/trips/${id}/cancel`, { method: 'POST' }))) reload();
  };

  const columns = [
    { title: 'Route', render: (trip) => `${trip.from} to ${trip.to}` },
    { title: 'Departure', render: (trip) => `${trip.date} ${trip.time}` },
    { title: 'Bus', render: (trip) => trip.bus?.busnumber ?? 'Deleted bus' },
    { title: 'Price', render: (trip) => `Rs. ${trip.price}` },
    { title: 'Seats Booked', render: (trip) => `${trip.seats - trip.availableSeats} of ${trip.seats}` },
    {
      title: 'Status',
      render: (trip) => (
        <span className={trip.status === 'scheduled' ? 'text-green-600' : 'text-red-600'}>
          {trip.status === 'scheduled' ? 'Scheduled' : 'Cancelled'}
        </span>
      ),
    },
    {
      title: 'Actions',
      render: (trip) => trip.status === 'scheduled' && (
        <span className="space-x-3">
          <button onClick={() => onShowSeats(trip._id)} className="text-blue-600 hover:underline">Seats</button>
          <ConfirmButton
            label="Cancel"
            question="Cancel this trip and all its bookings?"
            confirmLabel="Yes, cancel it"
            description={`Cancel trip ${trip.from} to ${trip.to} ${trip.date} ${trip.time}`}
            onConfirm={() => cancel(trip._id)}
            disabled={isBusy}
          />
        </span>
      ),
    },
  ];

  const cannotAdd = options.ready && (options.buses.length === 0 || options.routes.length === 0);

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-700 mb-4">Trips ({total})</h2>
      {optionsError && <p role="alert" className="mb-2 text-sm text-red-600">{optionsError}</p>}
      {cannotAdd ? (
        <p className="mb-6 text-gray-500">Add at least one bus and one route before you add a trip.</p>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-4 bg-white p-4 mb-6 rounded shadow-md text-gray-700">
          <div>
            <label htmlFor="routeId" className="block">Route:</label>
            <select id="routeId" name="routeId" value={form.routeId} onChange={handleInput} required className={inputClass}>
              <option value="">Choose a route</option>
              {options.routes.map((route) => (
                <option key={route._id} value={route._id}>{route.from} to {route.to}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="busId" className="block">Bus:</label>
            <select id="busId" name="busId" value={form.busId} onChange={handleInput} required className={inputClass}>
              <option value="">Choose a bus</option>
              {options.buses.map((bus) => (
                <option key={bus._id} value={bus._id}>{bus.busnumber} ({bus.seats} seats)</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="date" className="block">Date:</label>
            <input id="date" type="date" name="date" value={form.date} onChange={handleInput} required className={inputClass} />
          </div>
          <div>
            <label htmlFor="time" className="block">Time (Nepal):</label>
            <input id="time" type="time" name="time" value={form.time} onChange={handleInput} required className={inputClass} />
          </div>
          <div>
            <label htmlFor="price" className="block">Price per seat:</label>
            <input id="price" type="number" name="price" min="0" step="any" value={form.price} onChange={handleInput} required className={`${inputClass} w-28`} />
          </div>
          <button type="submit" disabled={isBusy} className="bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 disabled:opacity-60">
            Add Trip
          </button>
        </form>
      )}
      <ListStatus loading={loading} error={actionError || error} isEmpty={trips.length === 0} emptyText="No trips yet." />
      {trips.length > 0 && <DataTable columns={columns} rows={trips} />}
      <Pager page={page} pageCount={pageCount} setPage={setPage} disabled={loading} />
    </div>
  );
};

export default TripsPage;
