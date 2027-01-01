import { useEffect, useMemo, useState } from 'react';
import { api, onSessionEnd } from './api';
import { SessionContext } from './session';
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import Messages from './components/Messages';

// This only decides what to show. The server checks the rights on every request.
function App() {
  const [user, setUser] = useState(null);
  const [isChecking, setIsChecking] = useState(true);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api('/api/auth/me', { signal: controller.signal })
      .then(({ data }) => setUser(data.user))
      .catch((error) => error.name !== 'AbortError' && setNotice(error.message))
      .finally(() => !controller.signal.aborted && setIsChecking(false));
    onSessionEnd(() => {
      setNotice('Your session has ended. Please log in again.');
      setUser(null);
    });
    return () => controller.abort();
  }, []);

  const session = useMemo(() => ({ user, isAdmin: user?.role === 'admin', changeUser: setUser }), [user]);
  const isStaff = user && user.role !== 'customer';

  if (isChecking) return <div role="status" className="flex min-h-screen items-center justify-center"><span className="sr-only">Loading</span><div className="skeleton h-64 w-80 rounded-2xl" /></div>;
  return (
    <SessionContext.Provider value={session}>
      {isStaff ? <Dashboard /> : (
        <Login
          notice={notice}
          onLogin={(loggedIn) => {
            setNotice('');
            setUser(loggedIn);
          }}
        />
      )}
      <Messages />
    </SessionContext.Provider>
  );
}

export default App;
