import { useEffect, useState } from 'react';
import { useApi } from './useApi';

const PAGE_SIZE = 20;

// One page of a list. A different path, for example another filter, starts at page 1 again.
export const usePagedList = (path) => {
  const [position, setPosition] = useState({ path, page: 1 });
  const page = position.path === path ? position.page : 1;
  const { data, headers, loading, error, reload } = useApi(`${path}${path.includes('?') ? '&' : '?'}page=${page}&limit=${PAGE_SIZE}`);
  const total = Number(headers?.get('X-Total-Count')) || 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // The last row of a page can disappear. Do not stay on an empty page.
  useEffect(() => {
    if (!loading && !error && page > pageCount) setPosition({ path, page: pageCount });
  }, [loading, error, page, pageCount, path]);

  return { items: data ?? [], isReady: data !== null, total, loading, error, page, pageCount, reload, setPage: (next) => setPosition({ path, page: next }) };
};
