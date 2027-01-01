import { Link } from 'react-router-dom';
import { longDate, plural, rupees } from '../format';
import { useApi } from '../useApi';
import Icon from './Icon';
import LoadState from './LoadState';

// Comes from the trips that are really on sale. Without any, the section is left out.
const PopularRoutes = () => {
  const { data: routes, loading, error, reload } = useApi('/api/routes/popular', { cached: true });
  if (routes?.length === 0) return null;
  return (
    <section aria-labelledby="popular" className="wrap py-14 sm:py-20">
      <h2 id="popular" className="mb-6 text-2xl sm:text-3xl">Where people are going</h2>
      <LoadState loading={loading} error={error} onRetry={reload} />
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {routes?.map(({ from, to, trips, lowestPrice, nextDate }) => (
          <li key={`${from}-${to}`}>
            <Link
              to={`/booknow?${new URLSearchParams({ from, to, date: nextDate, passengers: '1' })}`}
              className="card group block p-5 transition-shadow duration-300 hover:shadow-lift"
            >
              <span className="flex flex-wrap items-center gap-x-2 text-lg font-bold">
                {from}
                <Icon name="arrow-right" className="text-accent-ink transition-transform duration-300 group-hover:translate-x-1" />
                {to}
              </span>
              <span className="mt-3 flex items-end justify-between gap-3">
                <span className="text-sm text-muted">{plural(trips, 'trip')}, next {longDate(nextDate)}</span>
                <span className="whitespace-nowrap font-semibold">from {rupees(lowestPrice)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default PopularRoutes;
