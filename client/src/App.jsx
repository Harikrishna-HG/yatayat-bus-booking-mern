import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { api } from './api';
import { SessionContext } from './session';
import About from './Components/About';
import Accordion from './Components/Accordion';
import Card from './Components/Card';
import ErrorBoundary from './Components/ErrorBoundary';
import Footer from './Components/Footer';
import HeroSection from './Components/HeroSection';
import NavBar from './Components/NavBar';
import PopularRoutes from './Components/PopularRoutes';
import RequireAuth from './Components/RequireAuth';
import ScrollToTop from './Components/ScrollToTop';
import { PageSkeleton } from './Components/Skeletons';

// The home page loads up front. Other pages load when they are first opened.
const BookNow = lazy(() => import('./Components/BookNow'));
const TripPage = lazy(() => import('./Components/TripPage'));
const Checkout = lazy(() => import('./Components/Checkout'));
const PaymentStatus = lazy(() => import('./Components/PaymentStatus'));
const MyBookings = lazy(() => import('./Components/MyBookings'));
const BookingDetails = lazy(() => import('./Components/BookingDetails'));
const BusCard = lazy(() => import('./Components/BusCard'));
const BusDetails = lazy(() => import('./Components/BusDetails'));
const Login = lazy(() => import('./Components/Login'));
const Logout = lazy(() => import('./Components/Logout'));
const Signup = lazy(() => import('./Components/Signup'));
const ForgotPassword = lazy(() => import('./Components/ForgotPassword'));
const ResetPassword = lazy(() => import('./Components/ResetPassword'));
const VerifyEmail = lazy(() => import('./Components/VerifyEmail'));
const Profile = lazy(() => import('./Components/Profile'));
const Contact = lazy(() => import('./Components/Contact'));
const MapIframe = lazy(() => import('./Components/MapIframe'));
const Team = lazy(() => import('./Components/Team'));
const Page = lazy(() => import('./Components/Page'));
const Privacy = lazy(() => import('./Components/Privacy'));
const Terms = lazy(() => import('./Components/Terms'));
const NotFound = lazy(() => import('./Components/NotFound'));

const TITLES = [
  [/^\/$/, 'Bus tickets in Nepal'], [/^\/booknow/, 'Find a bus'], [/^\/trips/, 'Choose your seats'], [/\/pay$/, 'Pay'],
  [/^\/payment/, 'Payment'], [/^\/bookings/, 'Booking'], [/^\/mybookings/, 'My bookings'], [/^\/bus/, 'Buses'],
  [/^\/login/, 'Log in'], [/^\/signup/, 'Create an account'], [/^\/profile/, 'Profile'], [/password/, 'Password'],
  [/^\/contact/, 'Contact'], [/^\/(faq|accordion)/, 'FAQ'], [/^\/privacy/, 'Privacy policy'], [/^\/terms/, 'Terms and refunds'],
];

const Pages = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = `${TITLES.find(([pattern]) => pattern.test(pathname))?.[1] ?? 'Yatayat'} | Yatayat`;
  }, [pathname]);

  const secure = (page) => <RequireAuth>{page}</RequireAuth>;
  return (
    <main id="main">
      <ErrorBoundary resetKey={pathname}>
        <Suspense fallback={<PageSkeleton />}>
          <Routes>
            <Route path="/" element={<><HeroSection /><PopularRoutes /><About /><Card /><Accordion /></>} />
            <Route path="/booknow" element={<BookNow />} />
            <Route path="/trips/:id" element={<TripPage />} />
            <Route path="/bookings/:id" element={secure(<BookingDetails />)} />
            <Route path="/bookings/:id/pay" element={secure(<Checkout />)} />
            <Route path="/payment/:transactionId" element={secure(<PaymentStatus />)} />
            <Route path="/mybookings" element={secure(<MyBookings />)} />
            <Route path="/profile" element={secure(<Profile />)} />
            <Route path="/bus" element={<BusCard />} />
            <Route path="/bus/:id" element={<BusDetails />} />
            <Route path="/login" element={<Login />} />
            <Route path="/loginout" element={<Logout />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/about" element={<><Page /><About /></>} />
            <Route path="/pages" element={<Page />} />
            <Route path="/services" element={<><About isPage /><Accordion /></>} />
            <Route path="/faq" element={<Accordion isPage />} />
            <Route path="/accordion" element={<Accordion isPage />} />
            <Route path="/contact" element={<><Contact isPage /><MapIframe /><Team /></>} />
            <Route path="/team" element={<Team isPage />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </main>
  );
};

const App = () => {
  const [user, setUser] = useState(null);
  const [isChecking, setIsChecking] = useState(true);
  // public/theme.js has already chosen the colours before React starts.
  const [isDarkMode, setIsDarkMode] = useState(() => document.documentElement.classList.contains('dark'));
  const sessionCheck = useRef(null);

  const toggleDarkMode = () => {
    const next = !isDarkMode;
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {
      // Storage is switched off. The choice then lasts until the page is closed.
    }
    setIsDarkMode(next);
  };

  // Login and logout cancel a session check that is still running, so an old answer cannot win.
  const changeUser = useCallback((nextUser) => {
    sessionCheck.current?.abort();
    setUser(nextUser);
    setIsChecking(false);
  }, []);

  // Restore the session after a page reload. The site still works if the API is down.
  useEffect(() => {
    const controller = new AbortController();
    sessionCheck.current = controller;
    api('/api/auth/me', { signal: controller.signal })
      .then(({ data }) => setUser(data.user))
      .catch(() => {})
      .finally(() => !controller.signal.aborted && setIsChecking(false));
    return () => controller.abort();
  }, []);

  const session = useMemo(() => ({ user, isChecking, changeUser }), [user, isChecking, changeUser]);
  return (
    <SessionContext.Provider value={session}>
      <BrowserRouter>
        <ScrollToTop />
        <NavBar isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} />
        <Pages />
        <Footer />
      </BrowserRouter>
      <ToastContainer theme={isDarkMode ? 'dark' : 'light'} position="bottom-right" />
    </SessionContext.Provider>
  );
};

export default App;
