import { Navigate, useLocation } from 'react-router-dom';
import { DB } from '../utils/db';

export default function RequireAuth({ children }) {
  const location = useLocation();
  const currentUser = DB.user();
  if (!currentUser) {
    const back = location.pathname + location.search;
    return <Navigate to={`/login?next=${encodeURIComponent(back)}`} replace />;
  }
  return children;
}
