import { Link } from 'react-router-dom';
import { useApi } from '../useApi';

const COLUMNS = [
  ['Travel', [['/booknow', 'Find a bus'], ['/bus', 'Our buses'], ['/mybookings', 'My bookings']]],
  ['Help', [['/faq', 'FAQ'], ['/contact', 'Contact'], ['/terms', 'Terms and refunds']]],
  ['Yatayat', [['/about', 'About'], ['/team', 'Team'], ['/privacy', 'Privacy']]],
];

const Footer = () => {
  const { data: settings } = useApi('/api/settings', { cached: true });
  return (
    <footer className="no-print mt-10 bg-brand-deep text-white">
      <div className="wrap grid grid-cols-1 gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <p className="text-xl font-bold">Yatayat</p>
          <p className="mt-2 max-w-xs text-white/80">Bus tickets in Nepal, with the seat you chose.</p>
          {settings?.supportPhone && <p className="mt-4"><a className="underline underline-offset-4" href={`tel:${settings.supportPhone}`}>{settings.supportPhone}</a></p>}
          {settings?.supportEmail && <p className="mt-1"><a className="underline underline-offset-4" href={`mailto:${settings.supportEmail}`}>{settings.supportEmail}</a></p>}
        </div>
        {COLUMNS.map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <h2 className="mb-3 text-sm font-semibold text-white/70">{title}</h2>
            <ul>
              {links.map(([to, label]) => (
                <li key={to}><Link to={to} className="inline-block py-1.5 hover:underline">{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p className="border-t border-white/15 py-5 text-center text-sm text-white/75">Developed by students of Far Western University, 2024</p>
    </footer>
  );
};

export default Footer;
