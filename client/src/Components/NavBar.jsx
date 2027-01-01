import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import logo from '../assets/vehicle.png';
import { useSession } from '../session';
import ExpandableSearch from './ExpandableSearch';
import Icon from './Icon';

const LINKS = [['/booknow', 'Find a bus'], ['/about', 'About'], ['/faq', 'FAQ'], ['/contact', 'Contact']];

const linkClass = ({ isActive }) =>
  `block rounded-xl px-3 py-2.5 font-medium transition-colors hover:bg-brand-soft ${isActive ? 'text-link' : 'text-ink'}`;

const NavBar = ({ isDarkMode, toggleDarkMode }) => {
  const { user } = useSession();
  const location = useLocation();
  const [open, setOpen] = useState(null); // 'menu', 'search' or null
  const headerRef = useRef(null);

  useEffect(() => setOpen(null), [location]);
  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) => !headerRef.current.contains(event.target) && setOpen(null);
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  const account = user
    ? [['/mybookings', 'My bookings'], ['/profile', 'Profile'], ['/loginout', 'Log out']]
    : [['/login', 'Log in'], ['/signup', 'Sign up']];
  // These pages have their own search.
  const hasSearch = !['/', '/booknow'].includes(location.pathname);

  return (
    <header ref={headerRef} className="no-print sticky top-0 z-40 px-2 pt-2 sm:px-4 sm:pt-3">
      <a href="#main" className="btn-brand absolute left-4 top-3 z-10 -translate-y-24 focus:translate-y-0">Skip to content</a>
      <div className="glass mx-auto max-w-6xl px-3 sm:px-4">
        <div className="flex min-h-[60px] items-center gap-2">
          <Link to="/" className="mr-auto flex items-center gap-2.5 rounded-xl px-1 py-2 text-xl font-bold tracking-tight">
            <img src={logo} alt="" width="32" height="32" className="h-8 w-8" />
            Yatayat
          </Link>

          <nav aria-label="Main" className="hidden items-center lg:flex">
            {[...LINKS, ...account].map(([to, label]) => (
              <NavLink key={to} to={to} className={linkClass}>{label}</NavLink>
            ))}
          </nav>

          {hasSearch && (
            <button
              type="button" aria-expanded={open === 'search'} onClick={() => setOpen(open === 'search' ? null : 'search')}
              aria-label="Search buses" className="btn h-11 w-11 px-0 hover:bg-brand-soft"
            >
              <Icon name={open === 'search' ? 'xmark' : 'magnifying-glass'} />
            </button>
          )}
          <button
            type="button" onClick={toggleDarkMode} aria-label={isDarkMode ? 'Use light colours' : 'Use dark colours'}
            className="btn h-11 w-11 px-0 hover:bg-brand-soft"
          >
            <Icon name={isDarkMode ? 'sun' : 'moon'} />
          </button>
          <button
            type="button" aria-expanded={open === 'menu'} aria-controls="mobile-menu" aria-label="Menu"
            onClick={() => setOpen(open === 'menu' ? null : 'menu')} className="btn h-11 w-11 px-0 hover:bg-brand-soft lg:hidden"
          >
            <Icon name={open === 'menu' ? 'xmark' : 'bars'} />
          </button>
        </div>

        <div id="mobile-menu" className="expander lg:hidden" data-open={open === 'menu'}>
          <nav aria-label="Mobile">
            <div className="grid gap-1 border-t border-line py-3">
              {[...LINKS, ...account].map(([to, label]) => (
                <NavLink key={to} to={to} className={linkClass}>{label}</NavLink>
              ))}
            </div>
          </nav>
        </div>
      </div>

      {hasSearch && open === 'search' && (
        <div className="glide-in mx-auto mt-2 max-w-6xl">
          <ExpandableSearch summary="Where do you want to go?" isOpen setIsOpen={() => setOpen(null)} />
        </div>
      )}
    </header>
  );
};

export default NavBar;
