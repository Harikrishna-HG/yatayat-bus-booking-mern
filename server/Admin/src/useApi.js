import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

// Loads something when the page opens. Pass null as the path to wait.
export const useApi = (path) => {
  const [state, setState] = useState({ data: null, headers: null, loading: Boolean(path), error: null });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!path) return undefined;
    const controller = new AbortController();
    setState((previous) => ({ ...previous, loading: true, error: null }));
    api(path, { signal: controller.signal })
      .then((answer) => setState({ ...answer, loading: false, error: null }))
      .catch((error) => error.name !== 'AbortError' && setState((previous) => ({ ...previous, loading: false, error })));
    return () => controller.abort();
  }, [path, count]);

  const reload = useCallback(() => setCount((value) => value + 1), []);
  return { ...state, reload };
};
