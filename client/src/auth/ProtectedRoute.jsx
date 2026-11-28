import { Navigate } from 'react-router-dom';
import { useSession } from './SessionProvider.jsx';

export function Loading() {
  return <div className="loading">Loading…</div>;
}

// Signed-in only. Everyone else goes to /login.
export default function ProtectedRoute({ children }) {
  const { session, loading } = useSession();
  if (loading) return <Loading />;
  if (!session) return <Navigate to="/login" replace />;
  return children;
}

// Signed-out only (login/signup). Signed-in users go to /budget.
export function PublicOnlyRoute({ children }) {
  const { session, loading } = useSession();
  if (loading) return <Loading />;
  if (session) return <Navigate to="/budget" replace />;
  return children;
}
