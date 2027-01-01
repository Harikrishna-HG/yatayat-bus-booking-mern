import React, { useEffect, useState } from 'react';
import { api } from '../api';

// Full class names, because Tailwind only keeps classes it can find in the source.
const COLORS = {
  green: { border: 'border-green-500', link: 'text-green-500' },
  blue: { border: 'border-blue-500', link: 'text-blue-500' },
  purple: { border: 'border-purple-500', link: 'text-purple-500' },
};

// Cards without a stat have nothing on the server to count yet.
const CARDS = [
  { title: 'Booking', label: 'Total Booking', color: 'green', tab: 'booking' },
  { title: 'Buses', label: 'Total Buses', color: 'blue', stat: 'buses', tab: 'buses' },
  { title: 'Routes', label: 'Total Routes', color: 'purple' },
  { title: 'Passengers', label: 'Total Passengers', color: 'purple', tab: 'passengers' },
  { title: 'Contact Information', label: 'Total contact', color: 'green', stat: 'contacts', tab: 'contacts' },
  { title: 'User Information', label: 'Total User', color: 'blue', stat: 'users' },
];

const Overview = ({ setActiveTab, onSessionExpired }) => {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api('/api/admin/stats', { signal: controller.signal })
      .then(({ data }) => setStats(data))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        if (err.status === 401) onSessionExpired();
        else setError(err.message);
      });
    return () => controller.abort();
  }, [onSessionExpired]);

  const valueOf = (stat) => {
    if (!stat) return 'not available yet';
    return stats ? stats[stat] : '...';
  };

  return (
    <div>
      {error && <p role="alert" className="mb-4 text-sm text-red-600">Could not load the totals. {error}</p>}
      <div className="grid grid-cols-1 gap-4 md:gap-6 md:grid-cols-3">
        {CARDS.map(({ title, label, color, stat, tab }) => (
          <div key={title} className={`p-4 bg-white shadow-md rounded-lg border-l-4 ${COLORS[color].border}`}>
            <h2 className="font-semibold text-gray-700 mb-1 md:mb-2">{title}</h2>
            <p className="text-gray-500 text-sm md:text-base">{label}: {valueOf(stat)}</p>
            {tab && (
              <button
                onClick={() => setActiveTab(tab)}
                aria-label={`View more: ${title}`}
                className={`${COLORS[color].link} hover:underline text-sm md:text-base`}
              >
                View More →
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Overview;
