import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useSavedEvents } from '../context/SavedEventsContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useSavedEvents();
  const navigate = useNavigate();
  // On small screens the links fold into a menu button
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  function handleLogout() {
    logout();
    close();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={close}>
          Trip<span>Pass</span>
        </Link>
        <button
          type="button"
          className="menu-button"
          aria-expanded={open}
          aria-label="Menu"
          onClick={() => setOpen(!open)}
        >
          ☰
        </button>
        <nav className={open ? 'nav-links open' : 'nav-links'}>
          <NavLink to="/" end onClick={close}>
            Events
          </NavLink>
          <NavLink to="/saved" onClick={close}>
            Saved{count > 0 && <span className="count-badge">{count}</span>}
          </NavLink>
          {user ? (
            <>
              <NavLink to="/my-trip" onClick={close}>
                My trip
              </NavLink>
              {user.role === 'ADMIN' && (
                <NavLink to="/admin" onClick={close}>
                  Admin
                </NavLink>
              )}
              <span className="nav-user">Hi, {user.name.split(' ')[0]}</span>
              <button type="button" className="button-ghost" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" onClick={close}>
                Log in
              </NavLink>
              <Link to="/register" className="button" onClick={close}>
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
