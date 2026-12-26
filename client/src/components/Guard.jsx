import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Spinner } from './UI.jsx';

export const homeFor = (u) => (u?.role === 'admin' ? '/admin' : u?.role === 'seller_staff' ? '/seller' : '/');

/** Client-side route guard. The server enforces the same rules, so this is only for a better experience. */
export default function Guard({ roles, children }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user)} replace />;
  return children;
}
