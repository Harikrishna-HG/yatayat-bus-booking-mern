import { useLayoutEffect, useRef, useState } from 'react';
import { linkTo } from '../navigation';
import { useSession } from '../session';
import Icon from './Icon';

const GROUPS = [
  { title: 'Today', links: [['overview', 'Overview', 'chart-line'], ['bookings', 'Bookings', 'ticket'], ['trips', 'Trips', 'calendar-days'], ['tickets', 'Check tickets', 'qrcode']] },
  { title: 'Fleet', links: [['buses', 'Buses', 'bus'], ['routes', 'Routes', 'route'], ['reviews', 'Reviews', 'star']] },
  { title: 'Money', links: [['payments', 'Payments', 'credit-card'], ['refunds', 'Refunds', 'rotate-left']] },
  { title: 'Platform', adminOnly: true, links: [['users', 'Users', 'users'], ['companies', 'Bus companies', 'building'], ['messages', 'Messages', 'envelope'], ['settings', 'Settings', 'gear'], ['activity', 'Activity log', 'clock-rotate-left']] },
  { title: 'You', links: [['account', 'Your account', 'user']] },
];

// The menu. A marker slides to the page that is open.
const Sidebar = ({ page }) => {
  const { isAdmin } = useSession();
  const navRef = useRef(null);
  const [marker, setMarker] = useState(null);

  useLayoutEffect(() => {
    const link = navRef.current.querySelector('[aria-current="page"]');
    setMarker(link ? { top: link.offsetTop, height: link.offsetHeight } : null);
  }, [page, isAdmin]);

  return (
    <nav ref={navRef} aria-label="Main" className="relative space-y-5">
      {marker && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 rounded-xl bg-brand shadow-soft transition-[transform,height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ height: marker.height, transform: `translateY(${marker.top}px)` }}
        />
      )}
      {GROUPS.filter(({ adminOnly }) => isAdmin || !adminOnly).map(({ title, links }) => (
        <div key={title}>
          <h2 className="mb-1 px-3 text-xs font-semibold tracking-normal text-muted">{title}</h2>
          <ul>
            {links.map(([id, label, icon]) => (
              <li key={id}>
                <a
                  href={linkTo(id)} aria-current={id === page ? 'page' : undefined}
                  className={`relative flex min-h-[40px] items-center gap-3 rounded-xl px-3 font-medium transition-colors duration-300 ${id === page ? 'text-white' : 'text-ink hover:bg-brand-soft'}`}
                >
                  <Icon name={icon} />{label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
};

export default Sidebar;
