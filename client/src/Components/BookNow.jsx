import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { longDate, minutesBetween, plural, rupees } from '../format';
import { useApi } from '../useApi';
import ExpandableSearch from './ExpandableSearch';
import Field from './Field';
import LoadState from './LoadState';
import SearchForm from './SearchForm';
import { TripSkeleton } from './Skeletons';
import Tabs from './Tabs';
import TripCard from './TripCard';

const PARTS_OF_DAY = [
  ['early', 'Before 6:00', 0, 6], ['morning', '6:00 to 12:00', 6, 12], ['afternoon', '12:00 to 18:00', 12, 18], ['night', 'After 18:00', 18, 24],
];
const NO_FILTERS = { maxPrice: '', departs: '', arrives: '', category: '', operator: '', amenity: '', minSeats: '' };

const travelTime = (trip) => (trip.arrivalAt ? minutesBetween(trip.departureAt, trip.arrivalAt) : Infinity);
const SORTS = {
  departure: ['Earliest departure', (a, b) => new Date(a.departureAt) - new Date(b.departureAt)],
  price: ['Lowest price', (a, b) => a.price - b.price],
  duration: ['Shortest journey', (a, b) => travelTime(a) - travelTime(b) || 0],
  rating: ['Highest rated', (a, b) => (b.bus?.rating ?? 0) - (a.bus?.rating ?? 0)],
};

const NEPAL_OFFSET_HOURS = 5.75;
const nepalHour = (instant) => {
  const date = new Date(new Date(instant).getTime() + NEPAL_OFFSET_HOURS * 3_600_000);
  return date.getUTCHours();
};
const isInPart = (instant, part) => {
  if (!part) return true;
  if (!instant) return false;
  const [, , from, to] = PARTS_OF_DAY.find(([id]) => id === part);
  const hour = nepalHour(instant);
  return hour >= from && hour < to;
};

const namesOf = (values) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));

// A search covers one route on one day, so all its trips are here already. Filtering them in the
// browser is instant and needs no further requests.
const Results = ({ from, to, date, passengers }) => {
  const query = new URLSearchParams({ from, to, date, passengers });
  const { data: trips, loading, error, reload } = useApi(`/api/trips?${query}`);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [sort, setSort] = useState('departure');
  const [showFilters, setShowFilters] = useState(false);

  const options = useMemo(() => ({
    categories: namesOf((trips ?? []).map((trip) => trip.bus?.category)),
    operators: namesOf((trips ?? []).map((trip) => trip.operator?.name)),
    amenities: namesOf((trips ?? []).flatMap((trip) => trip.amenities)),
  }), [trips]);

  const shown = useMemo(() => (trips ?? [])
    .filter((trip) =>
      (!filters.maxPrice || trip.price <= Number(filters.maxPrice)) &&
      isInPart(trip.departureAt, filters.departs) &&
      isInPart(trip.arrivalAt, filters.arrives) &&
      (!filters.category || trip.bus?.category === filters.category) &&
      (!filters.operator || trip.operator?.name === filters.operator) &&
      (!filters.amenity || trip.amenities.includes(filters.amenity)) &&
      (!filters.minSeats || trip.availableSeats >= Number(filters.minSeats)))
    .sort(SORTS[sort][1]), [trips, filters, sort]);

  const handleFilter = (event) => setFilters({ ...filters, [event.target.name]: event.target.value });
  const activeCount = Object.values(filters).filter(Boolean).length;
  const choice = (name, label, values) => values.length > 0 && (
    <Field as="select" label={label} name={name} value={filters[name]} onChange={handleFilter}>
      <option value="">Any</option>
      {values.map((value) => (Array.isArray(value)
        ? <option key={value[0]} value={value[0]}>{value[1]}</option>
        : <option key={value} value={value}>{value}</option>))}
    </Field>
  );

  if (loading || error) return <LoadState loading={loading} error={error} onRetry={reload} skeleton={<TripSkeleton />} />;
  if (trips.length === 0) {
    return (
      <div className="card p-8 text-center">
        <h2 className="text-xl">No buses on {longDate(date)}</h2>
        <p className="mt-2 text-muted">Nothing from {from} to {to} has {plural(Number(passengers), 'free seat')} that day. Try another day, or check the spelling of the places.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[16rem_1fr]">
      <aside>
        <button
          type="button" aria-expanded={showFilters} aria-controls="filters" onClick={() => setShowFilters(!showFilters)}
          className="btn-plain w-full lg:hidden"
        >
          Filters{activeCount > 0 && ` (${activeCount})`}
        </button>
        <div id="filters" className={`glass mt-3 space-y-4 p-5 lg:sticky lg:top-24 lg:mt-0 lg:block ${showFilters ? '' : 'hidden'}`}>
          <h2 className="text-lg">Filters</h2>
          <Field label="Highest price" name="maxPrice" type="number" min="0" inputMode="numeric" placeholder={rupees(Math.max(...trips.map(({ price }) => price)))} value={filters.maxPrice} onChange={handleFilter} />
          {choice('departs', 'Leaves', PARTS_OF_DAY)}
          {choice('arrives', 'Arrives', PARTS_OF_DAY)}
          {choice('category', 'Bus type', options.categories)}
          {choice('operator', 'Bus company', options.operators)}
          {choice('amenity', 'On board', options.amenities)}
          <Field label="Free seats, at least" name="minSeats" type="number" min="1" inputMode="numeric" value={filters.minSeats} onChange={handleFilter} />
          {activeCount > 0 && <button type="button" onClick={() => setFilters(NO_FILTERS)} className="btn-plain w-full">Clear filters</button>}
        </div>
      </aside>

      <section aria-label="Trips">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <p role="status" className="font-semibold">{plural(shown.length, 'bus').replace('buss', 'buses')} on {longDate(date)}</p>
          <label className="flex items-center gap-2 text-sm font-semibold">
            Sort by
            <select value={sort} onChange={(event) => setSort(event.target.value)} className="field w-auto">
              {Object.entries(SORTS).map(([id, [label]]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
        </div>
        {shown.length === 0 && <p className="card p-6 text-muted">No bus matches these filters. Clear one to see more.</p>}
        <div className="space-y-4">
          {shown.map((trip) => <TripCard key={trip._id} trip={trip} passengers={passengers} />)}
        </div>
      </section>
    </div>
  );
};

const BookNow = () => {
  const [params] = useSearchParams();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [direction, setDirection] = useState('there');
  const search = Object.fromEntries(['from', 'to', 'date', 'returnDate', 'passengers'].map((name) => [name, params.get(name) ?? '']));
  const { from, to, date, returnDate } = search;
  const passengers = search.passengers || '1';

  if (!from || !to || !date) {
    return (
      <div className="page">
        <h1 className="mb-6 text-3xl">Find a bus</h1>
        <div className="glass p-5 sm:p-6"><SearchForm initial={search} /></div>
      </div>
    );
  }

  const there = <Results key={`there-${params}`} from={from} to={to} date={date} passengers={passengers} />;
  return (
    <div className="page">
      <h1 className="mb-5 text-2xl sm:text-3xl">{from} to {to}</h1>
      <div className="mb-8">
        <ExpandableSearch
          summary={`${from} to ${to}, ${longDate(date)}${returnDate ? `, back ${longDate(returnDate)}` : ''}, ${plural(Number(passengers), 'passenger')}`}
          initial={{ ...search, passengers }} isOpen={isSearchOpen} setIsOpen={setIsSearchOpen}
        />
      </div>
      {returnDate ? (
        <Tabs
          label="Direction" active={direction} onChange={setDirection}
          tabs={[{ id: 'there', label: `To ${to}` }, { id: 'back', label: `Back to ${from}` }]}
        >
          {direction === 'there' ? there : <Results key={`back-${params}`} from={to} to={from} date={returnDate} passengers={passengers} />}
        </Tabs>
      ) : there}
    </div>
  );
};

export default BookNow;
