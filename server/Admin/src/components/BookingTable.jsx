import { useCallback } from 'react';
import { BOOKING_STATUS, longDate, rupees } from '../format';
import { go, linkTo } from '../navigation';
import { usePagedList } from '../usePagedList';
import Badge from './Badge';
import PagedTable from './PagedTable';
import PageHead from './PageHead';
import SearchBox from './SearchBox';
import Tabs from './Tabs';

const VIEWS = [
  { id: '', label: 'All' }, { id: 'confirmed', label: 'Confirmed' }, { id: 'unpaid', label: 'Waiting for payment' },
  { id: 'cancelled', label: 'Cancelled' }, { id: 'lapsed', label: 'Not paid' },
];

const COLUMNS = [
  { title: 'Booking', render: (booking) => <a href={linkTo(`bookings/${booking._id}`)} className="text-action">{booking.reference ?? booking._id.slice(-8).toUpperCase()}</a> },
  { title: 'Passenger', render: (booking) => <><span className="block font-medium">{booking.passengerName}</span><span className="text-muted">{booking.phone}</span></> },
  { title: 'Trip', render: (booking) => <><span className="block">{booking.from} to {booking.to}</span><span className="text-muted">{longDate(booking.date)}, {booking.time}</span></> },
  { title: 'Bus', render: (booking) => booking.busnumber },
  { title: 'Seats', render: (booking) => booking.seats.join(', ') },
  { title: 'Total', align: 'right', render: (booking) => rupees(booking.totalPrice) },
  { title: 'Status', render: (booking) => <Badge {...BOOKING_STATUS[booking.status]} /> },
];

// The filters are part of the address, so a filtered list can be shared and Back returns to it.
const BookingTable = ({ params }) => {
  const filters = { status: params.get('status') ?? '', search: params.get('search') ?? '', date: params.get('date') ?? '' };
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value)).toString();
  const list = usePagedList(`/api/admin/bookings?${query}`);

  const change = useCallback((name, value) => {
    const next = new URLSearchParams(query);
    if (value) next.set(name, value);
    else next.delete(name);
    go(`bookings?${next}`);
  }, [query]);
  const handleSearch = useCallback((value) => change('search', value), [change]);

  return (
    <>
      <PageHead title="Bookings" intro={list.isReady ? `${list.total} found` : undefined}>
        <SearchBox label="Name, phone or reference" value={filters.search} onSearch={handleSearch} />
        <input type="date" aria-label="Day of travel" value={filters.date} onChange={(event) => change('date', event.target.value)} className="field w-auto" />
      </PageHead>
      <Tabs label="Status" tabs={VIEWS} active={filters.status} onChange={(value) => change('status', value)}>
        <PagedTable list={list} label="Bookings" columns={COLUMNS} emptyText="No bookings match." />
      </Tabs>
    </>
  );
};

export default BookingTable;
