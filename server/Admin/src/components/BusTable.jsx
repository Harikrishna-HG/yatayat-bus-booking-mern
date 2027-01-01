import React, { useState } from 'react';
import { api } from '../api';
import { usePagedList } from '../usePagedList';
import BusForm from './BusCard';
import Pager from './Pager';

const COLUMNS = ['Bus Number', 'Type', 'Category', 'Price', 'Contact', 'Seats', 'Actions'];
const cellClass = 'py-2 px-4 text-xs md:text-sm text-gray-700';

const BusTable = ({ onSessionExpired }) => {
  const { items: buses, total, loading, error, page, pageCount, setPage, reload } =
    usePagedList('/api/bus', onSessionExpired);
  const [editing, setEditing] = useState(null);
  const [confirmingId, setConfirmingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState('');

  const handleDelete = async (id) => {
    setActionError('');
    setDeletingId(id);
    try {
      await api(`/api/bus/${id}`, { method: 'DELETE' });
    } catch (err) {
      if (err.status === 401) {
        onSessionExpired();
        return;
      }
      // 404 means someone else already deleted it, so refreshing the list is enough.
      if (err.status !== 404) {
        setActionError(err.message);
        setDeletingId(null);
        return;
      }
    }
    setConfirmingId(null);
    setDeletingId(null);
    // Do not stay on a page that has just become empty.
    if (buses.length === 1 && page > 1) setPage(page - 1);
    else reload();
  };

  if (editing) {
    return (
      <BusForm
        bus={editing}
        onSessionExpired={onSessionExpired}
        onCancel={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          reload();
        }}
      />
    );
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-700 mb-4">Buses ({total})</h2>
      {(error || actionError) && <p role="alert" className="mb-2 text-sm text-red-600">{error || actionError}</p>}
      {loading && <p role="status" className="mb-2 text-sm text-gray-500">Loading...</p>}
      {!loading && !error && buses.length === 0 && (
        <p className="text-gray-500">No buses yet. Use Add Buses to create one.</p>
      )}

      {buses.length > 0 && (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white shadow-md rounded-lg">
            <thead>
              <tr>
                {COLUMNS.map((column) => (
                  <th key={column} className="py-2 px-4 bg-gray-200 text-left text-xs md:text-sm text-gray-600">{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {buses.map((bus) => (
                <tr key={bus._id} className="border-b hover:bg-gray-100">
                  <td className={cellClass}>{bus.busnumber}</td>
                  <td className={cellClass}>{bus.bustype}</td>
                  <td className={cellClass}>{bus.category}</td>
                  <td className={cellClass}>{bus.price}</td>
                  <td className={cellClass}>{bus.contact}</td>
                  <td className={cellClass}>{bus.seats}</td>
                  <td className={`${cellClass} whitespace-nowrap space-x-3`}>
                    {confirmingId === bus._id ? (
                      <>
                        <span>Delete this bus?</span>
                        <button
                          onClick={() => handleDelete(bus._id)}
                          disabled={deletingId !== null}
                          className="text-red-600 font-semibold hover:underline disabled:opacity-50"
                        >
                          Yes, delete
                        </button>
                        <button
                          onClick={() => setConfirmingId(null)}
                          disabled={deletingId !== null}
                          className="hover:underline disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => setEditing(bus)}
                          aria-label={`Edit ${bus.busnumber}`}
                          className="text-blue-600 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => setConfirmingId(bus._id)}
                          aria-label={`Delete ${bus.busnumber}`}
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pageCount={pageCount} setPage={setPage} disabled={loading} />
    </div>
  );
};

export default BusTable;
