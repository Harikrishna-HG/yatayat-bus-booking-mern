import { useSyncExternalStore } from 'react';

// Pages live behind the # in the address, so Back works, a page can be bookmarked, and the
// web server needs no special rules. Example: #/bookings/65f0?tab=payments
const subscribe = (onChange) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};

export const useLocation = () => {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  const [path, query] = hash.replace(/^#\/?/, '').split('?');
  const [page, id] = path.split('/');
  return { page: page || 'overview', id, params: new URLSearchParams(query) };
};

export const linkTo = (path) => `#/${path}`;
export const go = (path) => {
  window.location.hash = linkTo(path);
};
