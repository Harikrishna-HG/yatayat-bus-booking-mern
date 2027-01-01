import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useSession } from '../session';
import LoadState from './LoadState';
import { PageSkeleton } from './Skeletons';

const Logout = () => {
  const navigate = useNavigate();
  const { changeUser } = useSession();
  const [error, setError] = useState(null);

  useEffect(() => {
    api('/api/auth/logout', { method: 'POST' })
      .then(() => {
        changeUser(null);
        navigate('/', { replace: true });
      })
      // Stay signed in on screen, because the session cookie is still there.
      .catch(setError);
  }, [changeUser, navigate]);

  return error ? <div className="page"><LoadState error={error} onRetry={() => window.location.reload()} /></div> : <PageSkeleton />;
};

export default Logout;
