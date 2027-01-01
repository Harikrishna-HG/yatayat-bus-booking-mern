import React, { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import img from './assets/profile.png';

// This only decides what to show. The server checks admin rights on every request.
function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api('/api/auth/me', { signal: controller.signal })
      .then(({ data }) => {
        setUser(data.user);
        setChecking(false);
      })
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setNotice(error.message);
        setChecking(false);
      });
    return () => controller.abort();
  }, []);

  const handleLogin = (loggedInUser) => {
    setNotice('');
    setUser(loggedInUser);
  };

  const handleSignOut = async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
      setUser(null);
    } catch (error) {
      // Stay signed in on screen, because the session cookie is still there.
      window.alert(`Could not sign out. ${error.message}`);
    }
  };

  const handleSessionExpired = useCallback(() => {
    setNotice('Your session has expired. Please log in again.');
    setUser(null);
  }, []);

  if (checking) return <p className="p-8 text-center">Loading...</p>;
  if (!user?.isAdmin) return <Login notice={notice} onLogin={handleLogin} />;
  return <Dashboard img={img} onSignOut={handleSignOut} onSessionExpired={handleSessionExpired} />;
}

export default App;
