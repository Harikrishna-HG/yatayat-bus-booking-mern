import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAction } from '../useAction';
import ConfirmButton from './ConfirmButton';
import DataTable from './DataTable';
import ListStatus from './ListStatus';

const EMPTY_ROUTE = { from: '', to: '' };

const RoutesPage = ({ onSessionExpired }) => {
  const [routes, setRoutes] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState(EMPTY_ROUTE);
  const { run, isBusy, error } = useAction(onSessionExpired);

  const load = useCallback(async (signal) => {
    try {
      const { data } = await api('/api/routes', { signal });
      setRoutes(data);
      setLoadError('');
    } catch (err) {
      if (err.name !== 'AbortError') setLoadError(err.message);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const handleInput = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (await run(() => api('/api/routes', { method: 'POST', body: form }))) {
      setForm(EMPTY_ROUTE);
      load();
    }
  };

  const remove = async (id) => {
    if (await run(() => api(`/api/routes/${id}`, { method: 'DELETE' }))) await load();
  };

  const columns = [
    { title: 'From', render: (route) => route.from },
    { title: 'To', render: (route) => route.to },
    {
      title: 'Actions',
      render: (route) => (
        <ConfirmButton
          label="Delete"
          question="Delete this route?"
          confirmLabel="Yes, delete"
          description={`Delete ${route.from} to ${route.to}`}
          onConfirm={() => remove(route._id)}
          disabled={isBusy}
        />
      ),
    },
  ];

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-700 mb-4">Routes ({routes?.length ?? 0})</h2>
      <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-4 bg-white p-4 mb-6 rounded shadow-md">
        {[['from', 'From:'], ['to', 'To:']].map(([name, label]) => (
          <div key={name}>
            <label htmlFor={name} className="block text-gray-700">{label}</label>
            <input
              id={name}
              type="text"
              name={name}
              value={form[name]}
              onChange={handleInput}
              maxLength={100}
              required
              className="p-2 border rounded"
            />
          </div>
        ))}
        <button type="submit" disabled={isBusy} className="bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 disabled:opacity-60">
          Add Route
        </button>
      </form>
      <ListStatus
        loading={!routes && !loadError}
        error={error || loadError}
        isEmpty={routes?.length === 0}
        emptyText="No routes yet. For a return service, add both directions."
      />
      {routes?.length > 0 && <DataTable columns={columns} rows={routes} />}
    </div>
  );
};

export default RoutesPage;
