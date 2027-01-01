import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { api } from '../api';

const Logout = ({ onLogout }) => {
  const navigate = useNavigate();

  useEffect(() => {
    api('/api/auth/logout', { method: 'POST' })
      .then(() => onLogout())
      .catch((error) => toast.error(error.message, { toastId: 'logout' }))
      .finally(() => navigate('/', { replace: true }));
  }, [navigate, onLogout]);

  return <p className="pt-32 pb-20 text-center">Logging out...</p>;
};

export default Logout;
