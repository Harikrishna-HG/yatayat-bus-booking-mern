import { Navigate, useLocation } from 'react-router-dom';
import { useSession } from '../session';
import { PageSkeleton } from './Skeletons';

// This only decides what to show. The server checks the session on every request.
const RequireAuth = ({ children }) => {
  const { user, isChecking } = useSession();
  const location = useLocation();
  if (isChecking) return <PageSkeleton />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return children;
};

export default RequireAuth;
