import { useCallback, useState } from 'react';

// Runs a change on the server and tracks its progress. run() resolves to true when it worked.
export const useAction = (onSessionExpired) => {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  const run = useCallback(async (action) => {
    setError('');
    setIsBusy(true);
    try {
      await action();
      return true;
    } catch (err) {
      if (err.status === 401) onSessionExpired();
      else setError(err.message);
      return false;
    } finally {
      setIsBusy(false);
    }
  }, [onSessionExpired]);

  return { run, isBusy, error };
};
