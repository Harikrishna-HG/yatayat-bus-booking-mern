import { useState } from 'react';
import { longDate, rupees } from '../format';
import { linkTo } from '../navigation';
import { usePagedList } from '../usePagedList';
import Badge from './Badge';
import Icon from './Icon';
import PagedTable from './PagedTable';
import PageHead from './PageHead';
import SearchBox from './SearchBox';
import Tabs from './Tabs';
import TripForm from './TripForm';

const VIEWS = [
  { id: 'upcoming', label: 'Upcoming', empty: 'No trips coming up. Add one to start selling seats.' },
  { id: 'past', label: 'Past', empty: 'No past trips.' },
  { id: 'cancelled', label: 'Cancelled', empty: 'No cancelled trips.' },
];

const COLUMNS = [
  { title: 'Trip', render: (trip) => <a href={linkTo(`trips/${trip._id}`)} className="text-action">{trip.from} to {trip.to}</a> },
  { title: 'Leaves', render: (trip) => `${longDate(trip.date)}, ${trip.time}` },
  { title: 'Bus', render: (trip) => <><span className="block">{trip.bus?.busnumber ?? 'Deleted bus'}</span><span className="text-muted">{trip.operator?.name ?? 'Own bus'}</span></> },
  { title: 'Price', align: 'right', render: (trip) => rupees(trip.price) },
  { title: 'Seats taken', align: 'right', render: (trip) => `${trip.seats - trip.availableSeats} of ${trip.seats}` },
  {
    title: 'Status',
    render: (trip) => {
      if (trip.status === 'cancelled') return <Badge tone="bad" icon="ban" label="Cancelled" />;
      if (new Date(trip.departureAt) <= new Date()) return <Badge label="Left" />;
      return trip.availableSeats === 0 ? <Badge tone="warn" label="Full" /> : <Badge tone="good" icon="check" label="On sale" />;
    },
  },
];

const TripsPage = () => {
  const [view, setView] = useState('upcoming');
  const [search, setSearch] = useState('');
  const [date, setDate] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const list = usePagedList(`/api/admin/trips?${new URLSearchParams({ view, ...(search && { search }), ...(date && { date }) })}`);

  return (
    <>
      <PageHead title="Trips" intro={list.isReady ? `${list.total} found` : undefined}>
        <SearchBox label="Find a place" value={search} onSearch={setSearch} />
        <input type="date" aria-label="Day of travel" value={date} onChange={(event) => setDate(event.target.value)} className="field w-auto" />
        <button type="button" onClick={() => setIsAdding(true)} className="btn-primary"><Icon name="plus" />Add trip</button>
      </PageHead>
      <Tabs label="Trips" tabs={VIEWS} active={view} onChange={setView}>
        <PagedTable list={list} label="Trips" columns={COLUMNS} emptyText={search || date ? 'No trips match.' : VIEWS.find(({ id }) => id === view).empty} />
      </Tabs>
      {isAdding && <TripForm onClose={() => setIsAdding(false)} onSaved={() => { setIsAdding(false); list.reload(); }} />}
    </>
  );
};

export default TripsPage;
