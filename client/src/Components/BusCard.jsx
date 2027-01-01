import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { plural, rupees } from '../format';
import { useApi } from '../useApi';
import LoadState from './LoadState';
import Rating from './Rating';

const PAGE_SIZE = 24;

// Every bus on the platform.
const BusCard = () => {
  const [page, setPage] = useState(1);
  const [buses, setBuses] = useState([]);
  const { data, headers, loading, error, reload } = useApi(`/api/bus?page=${page}&limit=${PAGE_SIZE}`);
  const total = Number(headers?.get('X-Total-Count') ?? 0);

  useEffect(() => {
    if (data) setBuses((previous) => [...new Map([...previous, ...data].map((bus) => [bus._id, bus])).values()]);
  }, [data]);

  const shown = buses.filter((bus) => bus.status !== 'retired');
  return (
    <div className="page">
      <h1 className="mb-6 text-2xl sm:text-3xl">Our buses</h1>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((bus) => (
          <li key={bus._id} className="card flex flex-col p-5 transition-shadow duration-300 hover:shadow-lift">
            <h2 className="text-lg">{bus.name || bus.busnumber}</h2>
            <p className="mb-3 text-sm text-muted">{[bus.name && bus.busnumber, bus.category, bus.bustype].filter(Boolean).join(', ')}</p>
            <Rating rating={bus.rating ?? 0} count={bus.ratingCount ?? 0} />
            <p className="mt-3 text-sm">{plural(bus.seats, 'seat')}, usually {rupees(bus.price)}</p>
            <Link to={`/bus/${bus._id}`} className="btn-plain mt-4 self-start">See this bus<span className="sr-only">: {bus.name || bus.busnumber}</span></Link>
          </li>
        ))}
      </ul>
      <div className="mt-4"><LoadState loading={loading} error={error} onRetry={reload} /></div>
      {!loading && !error && shown.length === 0 && <p className="card p-6 text-muted">No buses have been added yet.</p>}
      {!loading && !error && page * PAGE_SIZE < total && (
        <button type="button" onClick={() => setPage(page + 1)} className="btn-plain mx-auto mt-6 flex">Show more</button>
      )}
    </div>
  );
};

export default BusCard;
