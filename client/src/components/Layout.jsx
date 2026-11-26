import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { initials, timeAgo } from '../lib/format.js';
import { useToast } from '../context/ToastContext.jsx';

const USER_NAV = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/log', label: 'Log Activity' },
  { to: '/challenges', label: 'Challenges' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/achievements', label: 'Achievements' },
  { to: '/profile', label: 'Profile' },
];

const ADMIN_NAV = [{ to: '/admin', label: 'Admin Portal', end: true }];

export default function Layout() {
  const { user, logout } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [bellOpen, setBellOpen] = useState(false);

  const isAdmin = user?.role === 'admin';
  const navItems = isAdmin ? ADMIN_NAV : USER_NAV;

  const loadNotifications = async () => {
    if (!user || isAdmin) return;
    try {
      const data = await api.get('/notifications');
      setNotifications(data.notifications);
      setUnread(data.unread);
    } catch {
      // silent: notifications must never block navigation
    }
  };

  useEffect(() => {
    setBellOpen(false);
    loadNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, location.pathname]);

  useEffect(() => {
    if (!user || isAdmin) return undefined;
    const timer = window.setInterval(loadNotifications, 30_000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, isAdmin]);

  const markAllRead = async () => {
    try {
      await api.post('/notifications/read-all');
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
      setUnread(0);
      notify('All notifications marked as read.', 'info');
    } catch (error) {
      notify(error.message, 'error');
    }
  };

  const handleLogout = async () => {
    await logout();
    notify('You have been signed out.', 'info');
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to={user ? (isAdmin ? '/admin' : '/') : '/login'} className="brand">
            <span className="brand-mark" aria-hidden="true">
              FCT
            </span>
            <span className="brand-text">
              Fitness Challenge <span>Tracker</span>
            </span>
          </Link>

          {user && (
            <nav className="nav" aria-label="Main navigation">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          )}

          <div className="topbar-right">
            {user && !isAdmin && (
              <div className="bell-wrap">
                <button
                  type="button"
                  className="icon-btn bell"
                  aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
                  aria-expanded={bellOpen}
                  onClick={() => setBellOpen((open) => !open)}
                >
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                  </svg>
                  {unread > 0 && <span className="bell-dot">{unread > 9 ? '9+' : unread}</span>}
                </button>
                {bellOpen && (
                  <div className="dropdown">
                    <div className="dropdown-head">
                      <strong>Notifications</strong>
                      {unread > 0 && (
                        <button type="button" className="link-btn" onClick={markAllRead}>
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="dropdown-list">
                      {notifications.length === 0 && <p className="muted dropdown-empty">No notifications yet.</p>}
                      {notifications.map((item) => (
                        <div key={item.id} className={`notification${item.isRead ? '' : ' unread'}`}>
                          <div>{item.message}</div>
                          <small>{timeAgo(item.createdAt)}</small>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {user && (
              <div className="user-chip">
                <span className="avatar" aria-hidden="true">
                  {initials(user.name)}
                </span>
                <span className="user-meta">
                  <strong>{user.name}</strong>
                  <small>{isAdmin ? 'Administrator' : 'Participant'}</small>
                </span>
              </div>
            )}

            {user ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
                Sign out
              </button>
            ) : (
              <div className="auth-links">
                <Link className="btn btn-ghost btn-sm" to="/login">
                  Sign in
                </Link>
                <Link className="btn btn-primary btn-sm" to="/register">
                  Create account
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="container">
        <Outlet />
      </main>

      <footer className="footer">
        <p className="disclaimer">
          Fitness tracking information provided by this application is for motivational purposes only and does not
          constitute medical advice or diagnosis.
        </p>
        <p className="footer-meta">Fitness Challenge Tracker · Built for movement, not medical guidance.</p>
      </footer>
    </div>
  );
}
