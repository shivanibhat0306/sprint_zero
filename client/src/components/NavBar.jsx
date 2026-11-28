import { NavLink, useNavigate } from 'react-router-dom';
import { useSession } from '../auth/SessionProvider.jsx';

export default function NavBar() {
  const { user, signOut } = useSession();
  const navigate = useNavigate();

  function handleLogout() {
    signOut();
    navigate('/login', { replace: true });
  }

  return (
    <header className="topnav">
      <div className="container topnav-inner">
        <NavLink to="/budget" className="wordmark">Mini Actual</NavLink>
        <nav className="topnav-links">
          <NavLink to="/budget">Budget</NavLink>
          <NavLink to="/accounts">Accounts</NavLink>
        </nav>
        <div className="topnav-user">
          <span className="muted" data-testid="nav-email">{user?.email}</span>
          <button type="button" className="btn" data-testid="logout-button" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
