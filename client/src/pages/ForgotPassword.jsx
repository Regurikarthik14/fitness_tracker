import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await api.post('/auth/forgot-password', { email });
      setMessage(data.message);
      setResetToken(data.resetToken || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="narrow-page card">
      <h1 className="page-title">Password recovery</h1>
      <p className="muted">Enter the email on your account and we will generate a password reset link.</p>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {!message ? (
        <form onSubmit={submit} className="form">
          <label className="field">
            <span>Email</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </label>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Sending…' : 'Request reset link'}
          </button>
        </form>
      ) : (
        <div className="form">
          {resetToken ? (
            <div className="dev-notice">
              <strong>Development mode</strong>
              <p>No email provider is configured, so the reset link is shown here.</p>
              <Link to={`/reset-password?token=${resetToken}`} className="btn btn-primary">
                Open reset form
              </Link>
            </div>
          ) : (
            <p className="muted">
              If an account exists for that email, a reset link has been sent. The link expires shortly.
            </p>
          )}
        </div>
      )}

      <p className="muted">
        <Link to="/register" className="link-btn">
          ← Create an account
        </Link>
      </p>
    </div>
  );
}
