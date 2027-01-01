import { useState } from 'react';
import { plural, rupees } from '../format';
import { go, linkTo } from '../navigation';
import { useSession } from '../session';
import { useApi } from '../useApi';
import BarList from './charts/BarList';
import ChartCard from './charts/ChartCard';
import ColumnChart from './charts/ColumnChart';
import LineChart from './charts/LineChart';
import LoadState from './LoadState';
import Notice from './Notice';
import PageHead from './PageHead';
import SearchBox from './SearchBox';
import { PanelSkeleton, StatSkeleton } from './Skeletons';
import Tabs from './Tabs';

const number = (value) => value.toLocaleString('en-IN');

// [name, key, page to open, how to write it, only for admins]
const CARDS = [
  ['Gross revenue', 'grossRevenue', 'payments', rupees],
  ['Refunds', 'refunds', 'refunds', rupees],
  ['Net revenue', 'netRevenue', 'payments', rupees],
  ['Confirmed bookings', 'bookings', 'bookings?status=confirmed', number],
  ['All bookings', 'allBookings', 'bookings', number],
  ['Cancelled bookings', 'cancelled', 'bookings?status=cancelled', number],
  ['Seats sold', 'passengers', 'bookings?status=confirmed', number],
  ['Upcoming trips', 'upcomingTrips', 'trips', number],
  ['Buses', 'buses', 'buses', number],
  ['Routes', 'routes', 'routes', number],
  ['Users', 'users', 'users', number, true],
  ['Bus companies', 'operators', 'companies', number, true],
  ['Messages', 'contacts', 'messages', number, true],
];

const RANGES = [{ id: '7', label: '7 days' }, { id: '30', label: '30 days' }, { id: '90', label: '90 days' }];
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const month = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' });
const monthYear = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

const Charts = ({ days }) => {
  const { isAdmin } = useSession();
  const { data, loading, error, reload } = useApi(`/api/admin/analytics?days=${days}`);
  if (!data) {
    return <LoadState loading={loading} error={error} onRetry={reload} skeleton={<div className="grid grid-cols-1 gap-4 xl:grid-cols-2"><PanelSkeleton /><PanelSkeleton /></div>} />;
  }
  const booked = data.daily.reduce((total, row) => total + row.confirmed, 0);
  const cancelled = data.daily.reduce((total, row) => total + row.cancelled, 0);
  const revenue = data.monthly.reduce((total, row) => total + row.revenue, 0);
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <ChartCard
        title="Bookings per day" intro={`${number(booked)} confirmed, ${number(cancelled)} cancelled later`}
        emptyText={booked + cancelled === 0 && 'No bookings in this period.'}
        table={{ columns: ['Day', 'Confirmed', 'Cancelled'], rows: data.daily.map((row) => [row.date, row.confirmed, row.cancelled]) }}
      >
        <LineChart
          series={['Confirmed', 'Cancelled']} summary={`Bookings per day over ${days} days: ${booked} confirmed, ${cancelled} cancelled`}
          rows={data.daily.map((row) => ({ label: day.format(new Date(row.date)), values: [row.confirmed, row.cancelled] }))}
        />
      </ChartCard>
      <ChartCard
        title="Revenue per month" intro="The last 12 months, before refunds" emptyText={data.monthly.length === 0 && 'No payments yet.'}
        table={{ columns: ['Month', 'Revenue'], rows: data.monthly.map((row) => [monthYear.format(new Date(row.month)), rupees(row.revenue)]) }}
      >
        <ColumnChart
          name="Revenue" format={rupees} summary={`Revenue per month, ${rupees(revenue)} in total`}
          rows={data.monthly.map((row) => ({ label: month.format(new Date(row.month)), title: monthYear.format(new Date(row.month)), value: row.revenue }))}
        />
      </ChartCard>
      <ChartCard
        title="Popular routes" intro="By seats sold" emptyText={data.routes.length === 0 && 'No seats sold in this period.'}
        table={{ columns: ['Route', 'Bookings', 'Seats'], rows: data.routes.map((row) => [row.route, row.bookings, row.seats]) }}
      >
        <BarList rows={data.routes.map((row) => ({ label: row.route, value: row.seats, text: plural(row.seats, 'seat') }))} />
      </ChartCard>
      {isAdmin && (
        <ChartCard
          title="Bus companies" intro="By money from confirmed bookings" emptyText={data.operators.length === 0 && 'No seats sold in this period.'}
          table={{ columns: ['Company', 'Seats', 'Revenue'], rows: data.operators.map((row) => [row.operator, row.seats, rupees(row.revenue)]) }}
        >
          <BarList rows={data.operators.map((row) => ({ label: row.operator, value: row.revenue, text: rupees(row.revenue) }))} />
        </ChartCard>
      )}
    </div>
  );
};

const TEN_MINUTES = 10 * 60 * 1000;

// Only what needs a person. Nothing to do means nothing to see.
const Attention = () => {
  const { user, isAdmin } = useSession();
  const { data: system } = useApi(isAdmin ? '/api/admin/system' : null);
  const isSweepLate = system && (!system.lastSweepAt || Date.now() - new Date(system.lastSweepAt) > TEN_MINUTES) && system.uptimeSeconds > 600;
  const items = [
    system?.paymentsToReview > 0 && ['bad', `${plural(system.paymentsToReview, 'payment')} could not be settled automatically.`, 'payments?review=true', 'Look at them'],
    system?.pendingRefunds > 0 && ['warn', `${plural(system.pendingRefunds, 'refund')} waiting to be paid back.`, 'refunds', 'Open refunds'],
    system && !system.gateways.some(({ available }) => available) && ['warn', 'No online payment method is set up. Customers cannot pay until one is, but staff can record cash.', 'settings', 'Settings'],
    system && !system.emailReady && ['warn', 'Email is not set up, so nobody gets tickets or password links by email.'],
    isSweepLate && ['bad', 'The job that frees unpaid seats has not run for a while. Restart the API.'],
    !user.mfaEnabled && ['info', 'Protect this account with a code from your phone.', 'account', 'Turn on two-step login'],
  ].filter(Boolean);
  if (items.length === 0) return null;
  return (
    <div className="mb-6 space-y-2">
      {items.map(([tone, text, to, label]) => (
        <Notice key={text} tone={tone} action={to && <a href={linkTo(to)} className="inline-link whitespace-nowrap">{label}</a>}>{text}</Notice>
      ))}
    </div>
  );
};

const openBookings = (search) => search && go(`bookings?search=${encodeURIComponent(search)}`);

const Overview = () => {
  const { isAdmin } = useSession();
  const { data: stats, loading, error, reload } = useApi('/api/admin/stats');
  const [days, setDays] = useState('30');
  return (
    <>
      <PageHead title="Overview"><SearchBox label="Find a booking" value="" onSearch={openBookings} /></PageHead>
      <Attention />
      {stats ? (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {CARDS.filter(([, , , , adminOnly]) => isAdmin || !adminOnly).map(([name, key, to, write]) => (
            <li key={key}>
              <a href={linkTo(to)} className="card block h-full p-4 transition-shadow duration-300 hover:shadow-lift sm:p-5">
                <span className="block text-sm text-muted">{name}</span>
                <span className="mt-1 block text-xl font-bold tracking-tight sm:text-2xl">{write(stats[key])}</span>
              </a>
            </li>
          ))}
        </ul>
      ) : <LoadState loading={loading} error={error} onRetry={reload} skeleton={<StatSkeleton />} />}
      <div className="mt-8"><Tabs label="Period" tabs={RANGES} active={days} onChange={setDays}><Charts days={days} /></Tabs></div>
    </>
  );
};

export default Overview;
