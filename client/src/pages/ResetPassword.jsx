import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { notify } = useToast();
  const [token, setToken] = useState(params.get('token') || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword: password });
      notify('Password reset. You can now create an account or continue.');
      navigate('/register');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="narrow-page card">
      <h1 className="page-title">Choose a new password</h1>
      <p className="muted">Your reset token is valid for a short time and can only be used once.</p>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={submit} className="form">
        <label className="field">
          <span>Reset token</span>
          <input value={token} onChange={(e) => setToken(e.target.value)} required />
        </label>
        <label className="field">
          <span>New password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
            autoComplete="new-password"
          />
          <small className="hint">At least 8 characters, including a letter and a number.</small>
        </label>
        <label className="field">
          <span>Confirm new password</span>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            autoComplete="new-password"
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Resetting…' : 'Reset password'}
        </button>
      </form>

      <p className="muted">
        <Link to="/register" className="link-btn">
          ← Create an account
        </Link>
      </p>
    </div>
  );
}
