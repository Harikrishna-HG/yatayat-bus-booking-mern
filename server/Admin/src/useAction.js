import { useCallback, useState } from 'react';
import { notify } from './notify';

// Runs a change on the server. run() resolves to true when it worked. Problems show as a message.
export const useAction = () => {
  const [isBusy, setIsBusy] = useState(false);

  const run = useCallback(async (action, success) => {
    setIsBusy(true);
    try {
      await action();
      if (success) notify(success);
      return true;
    } catch (error) {
      notify(error.message, 'bad');
      return false;
    } finally {
      setIsBusy(false);
    }
  }, []);

  return { run, isBusy };
};
