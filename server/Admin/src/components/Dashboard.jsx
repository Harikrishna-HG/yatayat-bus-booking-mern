import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { useLocation } from '../navigation';
import { useSession } from '../session';
import { useAction } from '../useAction';
import Account from './Account';
import ActivityLog from './ActivityLog';
import BookingPage from './BookingPage';
import BookingTable from './BookingTable';
import BusTable from './BusTable';
import ContactInfo from './ContactInfo';
import ErrorBoundary from './ErrorBoundary';
import Icon from './Icon';
import OperatorsPage from './OperatorsPage';
import Overview from './Overview';
import PaymentsPage from './PaymentsPage';
import RefundsPage from './RefundsPage';
import ReviewsPage from './ReviewsPage';
import RoutesPage from './RoutesPage';
import SettingsPage from './SettingsPage';
import Sidebar from './Sidebar';
import TicketCheck from './TicketCheck';
import TripPage from './TripPage';
import TripsPage from './TripsPage';
import UsersPage from './UsersPage';

const PAGES = {
  overview: Overview, bookings: BookingTable, trips: TripsPage, tickets: TicketCheck, buses: BusTable, routes: RoutesPage,
  reviews: ReviewsPage, payments: PaymentsPage, refunds: RefundsPage, account: Account,
};
const ADMIN_PAGES = { users: UsersPage, companies: OperatorsPage, messages: ContactInfo, settings: SettingsPage, activity: ActivityLog };
const DETAILS = { bookings: BookingPage, trips: TripPage };

const Dashboard = () => {
  const { user, isAdmin, changeUser } = useSession();
  const { page, id, params } = useLocation();
  const { run, isBusy } = useAction();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));
  const mainRef = useRef(null);

  const Page = (id && DETAILS[page]) || PAGES[page] || (isAdmin && ADMIN_PAGES[page]);

  useEffect(() => {
    setIsMenuOpen(false);
    window.scrollTo(0, 0);
  }, [page, id]);

  const toggleColours = () => {
    document.documentElement.classList.toggle('dark', !isDark);
    localStorage.setItem('theme', isDark ? 'light' : 'dark');
    setIsDark(!isDark);
  };

  const logOut = () => run(async () => {
    await api('/api/auth/logout', { method: 'POST' });
    changeUser(null);
  });

  return (
    <div className="mx-auto max-w-[96rem] lg:grid lg:grid-cols-[16rem_1fr] lg:gap-2 print:block">
      <a href="#main" onClick={(event) => { event.preventDefault(); mainRef.current.focus(); }} className="btn-brand fixed left-4 top-3 z-50 -translate-y-24 focus:translate-y-0">Skip to content</a>
      <header className="no-print sticky top-0 z-40 p-2 sm:p-3 lg:h-screen lg:pr-0">
        <div className="glass flex flex-col lg:h-full">
          <div className="flex min-h-[60px] items-center gap-1 pl-4 pr-2">
            <p className="mr-auto flex items-center gap-2.5 text-lg font-bold tracking-tight"><Icon name="bus" className="text-xl text-link" />Yatayat</p>
            <button type="button" onClick={toggleColours} aria-label={isDark ? 'Use light colours' : 'Use dark colours'} className="btn h-11 w-11 px-0 hover:bg-brand-soft"><Icon name={isDark ? 'sun' : 'moon'} /></button>
            <button type="button" onClick={() => setIsMenuOpen(!isMenuOpen)} aria-expanded={isMenuOpen} aria-controls="menu" aria-label="Menu" className="btn h-11 w-11 px-0 hover:bg-brand-soft lg:hidden"><Icon name={isMenuOpen ? 'xmark' : 'bars'} /></button>
          </div>
          <div id="menu" className="expander min-h-0 lg:!visible lg:flex lg:flex-1 lg:!opacity-100" data-open={isMenuOpen}>
            <div className="lg:flex lg:flex-1 lg:flex-col">
              <div className="max-h-[calc(100vh-10rem)] overflow-y-auto border-t border-line p-3 lg:max-h-none lg:flex-1"><Sidebar page={page} /></div>
              <div className="flex items-center gap-2 border-t border-line p-3">
                <p className="min-w-0 flex-1 truncate px-1 text-sm font-semibold" title={user.email}>{user.username}</p>
                <button type="button" onClick={logOut} disabled={isBusy} className="btn h-10 min-h-0 px-3 text-sm hover:bg-brand-soft"><Icon name="right-from-bracket" />Log out</button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main ref={mainRef} id="main" tabIndex={-1} className="min-w-0 px-4 pb-16 pt-4 focus:outline-none sm:px-6 lg:pt-8">
        <ErrorBoundary resetKey={`${page}/${id}`}>
          <div key={`${page}/${id}`} className="glide-in">
            {Page ? <Page id={id} params={params} /> : <p className="card p-8 text-center text-muted">There is no such page.</p>}
          </div>
        </ErrorBoundary>
      </main>
    </div>
  );
};

export default Dashboard;
