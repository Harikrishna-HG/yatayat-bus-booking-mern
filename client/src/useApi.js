import { useCallback, useEffect, useState } from 'react';
import { api, cachedApi } from './api';

// Loads something when the page opens. Pass null as the path to wait.
// `refreshMs` loads it again in the background, without hiding what is on screen.
export const useApi = (path, { cached = false, refreshMs } = {}) => {
  const [state, setState] = useState({ data: null, headers: null, loading: Boolean(path), error: null });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!path) return undefined;
    const controller = new AbortController();
    setState((previous) => ({ ...previous, loading: true, error: null }));

    const load = () =>
      (cached ? cachedApi(path) : api(path, { signal: controller.signal }))
        .then((answer) => !controller.signal.aborted && setState({ ...answer, loading: false, error: null }))
        .catch((error) => {
          if (error.name === 'AbortError' || controller.signal.aborted) return;
          setState((previous) => ({ ...previous, loading: false, error }));
        });
    load();
    const timer = refreshMs && setInterval(() => document.visibilityState === 'visible' && load(), refreshMs);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [path, cached, refreshMs, count]);

  const reload = useCallback(() => setCount((value) => value + 1), []);
  return { ...state, reload };
};
