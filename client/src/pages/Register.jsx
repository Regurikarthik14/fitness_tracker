import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function Register() {
  const { register } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', age: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await register({ name: form.name, email: form.email, password: form.password, age: Number(form.age) });
      notify('Account created. Welcome to the challenge!');
      navigate('/');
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
          <span className="pill">Join in under a minute</span>
          <h1>Your next challenge is one account away.</h1>
          <p>
            Track your training, compare progress with other participants and collect milestone badges as you push
            toward each target.
          </p>
          <ul className="auth-points">
            <li>Free participant account</li>
            <li>Every activity type counts toward your challenges</li>
            <li>Personal dashboard with visual progress bars</li>
          </ul>
        </div>
        <div className="auth-aside-art" aria-hidden="true">
          <div className="ring ring-1" />
          <div className="ring ring-2" />
          <div className="ring ring-3" />
        </div>
      </section>

      <section className="auth-card card">
        <h2>Create your account</h2>
        <p className="muted">All fields are required. You must be 13 or older.</p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={submit} className="form">
          <label className="field">
            <span>Full name</span>
            <input value={form.name} onChange={update('name')} minLength={2} maxLength={80} autoComplete="name" required />
          </label>
          <label className="field">
            <span>Email</span>
            <input type="email" value={form.email} onChange={update('email')} autoComplete="email" required />
          </label>
          <label className="field">
            <span>Age</span>
            <input
              type="number"
              min="13"
              max="120"
              value={form.age}
              onChange={update('age')}
              autoComplete="off"
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={form.password}
              onChange={update('password')}
              autoComplete="new-password"
              minLength={8}
              required
            />
            <small className="hint">At least 8 characters, including a letter and a number.</small>
          </label>
          <label className="field">
            <span>Confirm password</span>
            <input
              type="password"
              value={form.confirm}
              onChange={update('confirm')}
              autoComplete="new-password"
              required
            />
          </label>
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Creating account…' : 'Create account'}
          </button>
          <p className="muted center">
            Already registered?{' '}
            <Link to="/login" className="link-btn">
              Sign in
            </Link>
          </p>
        </form>
      </section>
    </div>
  );
}
