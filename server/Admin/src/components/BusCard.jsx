import React, { useState } from 'react';
import { api } from '../api';

const EMPTY_BUS = {
  busnumber: "",
  bustype: "",
  category: "",
  price: "",
  contact: "",
  seats: ""
};

const FIELDS = [
  { name: 'busnumber', label: 'Bus Number:', type: 'text' },
  { name: 'bustype', label: 'Bus Type:', type: 'text' },
  { name: 'category', label: 'Category:', type: 'text' },
  { name: 'price', label: 'Price:', type: 'number' },
  { name: 'contact', label: 'Contact:', type: 'number' },
  { name: 'seats', label: 'Available Seats:', type: 'number' },
];

const fieldsOf = (bus) => Object.fromEntries(FIELDS.map(({ name }) => [name, String(bus[name] ?? '')]));

// Adds a new bus, or edits the one passed as `bus`.
const BusForm = ({ bus: existingBus, onSaved, onCancel, onSessionExpired }) => {
  const [bus, setBus] = useState(existingBus ? fieldsOf(existingBus) : EMPTY_BUS);
  const [status, setStatus] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleInput = (e) => {
    const { name, value } = e.target;
    setBus({
      ...bus,
      [name]: value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);
    setIsSaving(true);
    try {
      if (existingBus) {
        await api(`/api/bus/${existingBus._id}`, { method: 'PUT', body: bus });
        onSaved();
        return;
      }
      await api('/api/bus', { method: 'POST', body: bus });
      setBus(EMPTY_BUS);
      setStatus({ ok: true, text: 'Bus saved.' });
    } catch (error) {
      if (error.status === 401) {
        onSessionExpired();
        return;
      }
      setStatus({ ok: false, text: error.message });
    }
    setIsSaving(false);
  };

  return (
    <div>
      <div className="p-2 bg-purple-700">
      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-4 rounded shadow-md">
        {existingBus && <h2 className="text-lg font-semibold text-purple-700">Edit {existingBus.busnumber}</h2>}
        {FIELDS.map(({ name, label, type }) => (
          <div key={name}>
            <label htmlFor={name} className="block text-purple-700">{label}</label>
            <input
              id={name}
              type={type}
              name={name}
              value={bus[name]}
              onChange={handleInput}
              min={type === 'number' ? 0 : undefined}
              step={name === 'price' ? 'any' : undefined}
              required
              className="w-full p-2 border rounded text-purple-700"
            />
          </div>
        ))}
        {status && (
          <p role="status" className={status.ok ? 'text-green-600' : 'text-red-600'}>{status.text}</p>
        )}
        <button
          type="submit"
          disabled={isSaving}
          className="bg-purple-600 text-white py-2 px-4 rounded hover:bg-purple-700 disabled:opacity-60"
        >
          {isSaving ? 'Saving...' : 'Save'}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="ml-2 py-2 px-4 border rounded text-purple-700 disabled:opacity-60"
          >
            Cancel
          </button>
        )}
      </form>
      </div>
    </div>
  );
};

export default BusForm;
