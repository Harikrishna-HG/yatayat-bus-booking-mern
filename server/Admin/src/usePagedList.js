import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

const PAGE_SIZE = 20;

// Loads one page of a list from the API. onSessionExpired must not change between renders.
export const usePagedList = (path, onSessionExpired) => {
  const [page, setPage] = useState(1);
  const [reloadCount, setReloadCount] = useState(0);
  const [list, setList] = useState({ items: [], total: 0, loading: true, error: '' });

  useEffect(() => {
    const controller = new AbortController();
    setList((previous) => ({ ...previous, loading: true, error: '' }));

    api(`${path}${path.includes('?') ? '&' : '?'}page=${page}&limit=${PAGE_SIZE}`, { signal: controller.signal })
      .then(({ data, headers }) => {
        setList({ items: data, total: Number(headers.get('X-Total-Count')) || 0, loading: false, error: '' });
      })
      .catch((error) => {
        if (error.name === 'AbortError') return;
        if (error.status === 401) {
          onSessionExpired();
          return;
        }
        setList((previous) => ({ ...previous, loading: false, error: error.message }));
      });

    return () => controller.abort();
  }, [path, page, reloadCount, onSessionExpired]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  return { ...list, page, pageCount: Math.max(1, Math.ceil(list.total / PAGE_SIZE)), setPage, reload };
};
