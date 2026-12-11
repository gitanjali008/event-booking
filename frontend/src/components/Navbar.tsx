import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-white/15 text-white' : 'text-indigo-100 hover:bg-white/10 hover:text-white'}`;

export function Navbar() {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    signOut();
    navigate('/login');
  }

  return (
    <header className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 shadow">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-white">
          <span aria-hidden>🎟️</span> TicketTrail
        </Link>
        {user && (
          <div className="flex flex-wrap items-center gap-1">
            <NavLink to="/" end className={linkClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={linkClass}>
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin/events/new" className={linkClass}>
                + New Event
              </NavLink>
            )}
            <span className="ml-2 hidden text-sm text-indigo-100 sm:inline">
              {user.name}
              {isAdmin && <span className="ml-2 rounded bg-amber-400 px-1.5 py-0.5 text-xs font-bold text-amber-950">ADMIN</span>}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="ml-2 rounded-md border border-white/30 px-3 py-1.5 text-sm font-medium text-white hover:bg-white/10"
            >
              Log out
            </button>
          </div>
        )}
      </nav>
    </header>
  );
}
