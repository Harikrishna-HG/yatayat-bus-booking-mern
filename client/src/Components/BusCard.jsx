import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

const PAGE_SIZE = 50;

const BusCard = () => {
  const [buses, setBuses] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    api(`/api/bus?page=${page}&limit=${PAGE_SIZE}`, { signal: controller.signal })
      .then(({ data, headers }) => {
        setBuses((previous) => (page === 1 ? data : [...previous, ...data]));
        setTotal(Number(headers.get('X-Total-Count')) || 0);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError('Failed to fetch data');
        setLoading(false);
      });

    return () => controller.abort();
  }, [page]);

  return (
    <div className="flex flex-wrap pt-24 mb-8 px-2">
      {buses.length > 0 && (
        <div className="w-full  p-5">
          {buses.map((bus) => (
            <div key={bus._id} className="p-4 border rounded shadow-sm bg-white mb-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-semibold text-purple-700">Bus Number: {bus.busnumber}</h3>
                  <p className='text-purple-700'>Type: {bus.bustype}</p>
                  <p className='text-purple-700'>Category: {bus.category}</p>
                  <p className='text-purple-700'>Price: {bus.price}</p>
                  <p className='text-purple-700'>Contact: {bus.contact}</p>
                  <p className='text-purple-700'>Available Seats: {bus.seats}</p>
                </div>
                <Link to="/booknow" className="px-4 py-2 bg-purple-700 text-white rounded hover:border hover:bg-white hover:text-purple-700">
                  Book Now
                </Link>
              </div>
            </div>
          ))}
          {!loading && !error && buses.length < total && (
            <button
              onClick={() => setPage(page + 1)}
              className="w-full p-2 bg-white text-purple-700 border rounded"
            >
              Load more
            </button>
          )}
        </div>
      )}
      {loading && <p role="status">Loading...</p>}
      {error && <p role="alert" className="text-red-500">{error}</p>}
      {!loading && !error && buses.length === 0 && <p>No buses available.</p>}
    </div>
  );
};

export default BusCard;
