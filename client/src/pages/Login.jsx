import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [role, setRole] = useState(location.state?.role === 'admin' ? 'admin' : 'user');
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login({ ...form, role });
      notify(`Welcome back, ${user.name}.`);
      navigate(user.role === 'admin' ? '/admin' : '/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-aside">
        <div className="auth-aside-inner">
          <span className="pill">Three-tier fitness platform</span>
          <h1>Turn every workout into shared momentum.</h1>
          <p>
            Log walking, running, cycling and workout sessions, join time-boxed challenges and watch your progress
            climb the leaderboard.
          </p>
          <ul className="auth-points">
            <li>Automatic progress calculation inside each challenge window</li>
            <li>Live leaderboards and achievement badges</li>
            <li>In-app notifications for every milestone</li>
          </ul>
        </div>
        <div className="auth-aside-art" aria-hidden="true">
          <div className="ring ring-1" />
          <div className="ring ring-2" />
          <div className="ring ring-3" />
        </div>
      </section>

      <section className="auth-card card">
        <h2>Sign in</h2>
        <p className="muted">Choose how you want to access the platform.</p>

        <div className="segmented" role="tablist" aria-label="Account type">
          <button
            type="button"
            role="tab"
            aria-selected={role === 'user'}
            className={role === 'user' ? 'active' : ''}
            onClick={() => setRole('user')}
          >
            Participant
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={role === 'admin'}
            className={role === 'admin' ? 'active' : ''}
            onClick={() => setRole('admin')}
          >
            Administrator
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={submit} className="form">
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={form.email}
              onChange={update('email')}
              placeholder={role === 'admin' ? 'admin@fct.local' : 'you@example.com'}
              autoComplete="email"
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={form.password}
              onChange={update('password')}
              autoComplete="current-password"
              required
            />
          </label>
          <div className="row-between">
            <Link to="/forgot-password" className="link-btn">
              Forgot password?
            </Link>
            {role === 'user' && (
              <Link to="/register" className="link-btn">
                Create an account
              </Link>
            )}
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Signing in…' : role === 'admin' ? 'Sign in as administrator' : 'Sign in'}
          </button>
        </form>
      </section>
    </div>
  );
}
