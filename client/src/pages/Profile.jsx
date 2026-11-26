import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { fmtDate, fmtNumber } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { PageHead, Spinner, StatCard } from '../components/ui.jsx';

export default function Profile() {
  const { refresh } = useAuth();
  const { notify } = useToast();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ name: '', age: '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [changing, setChanging] = useState(false);

  const load = async () => {
    try {
      const data = await api.get('/profile');
      setProfile(data);
      setForm({ name: data.name, age: String(data.age) });
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveProfile = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.patch('/profile', { name: form.name, age: Number(form.age) });
      notify('Profile updated.');
      await load();
      await refresh();
    } catch (err) {
      setError(err.message);
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setError('');
    if (passwords.newPassword !== passwords.confirm) {
      setError('New passwords do not match.');
      return;
    }
    setChanging(true);
    try {
      const result = await api.put('/profile/password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      notify(result.message || 'Password updated.');
      setPasswords({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setError(err.message);
      notify(err.message, 'error');
    } finally {
      setChanging(false);
    }
  };

  if (!profile) return error ? <div className="alert alert-error">{error}</div> : <Spinner label="Loading profile…" />;

  return (
    <div className="stack">
      <PageHead
        eyebrow="Account"
        title="Your profile"
        subtitle="Update your name and age, review your training totals, or change your password."
      />

      {error && <div className="alert alert-error">{error}</div>}

      <section className="cards-grid">
        <StatCard icon="🏃" label="Activities" value={fmtNumber(profile.stats.activities)} />
        <StatCard icon="📍" label="Total distance" value={`${fmtNumber(profile.stats.distance)} km`} />
        <StatCard icon="🎯" label="Challenges joined" value={profile.stats.challengesJoined} hint={`${profile.stats.challengesCompleted} completed`} />
        <StatCard icon="🏅" label="Achievements" value={profile.stats.achievements} />
      </section>

      <div className="split-grid">
        <section className="card">
          <div className="card-head">
            <h2>Profile details</h2>
          </div>
          <form className="form" onSubmit={saveProfile}>
            <div className="form-grid">
              <label className="field">
                <span>Name</span>
                <input
                  value={form.name}
                  onChange={(e) => setForm((current) => ({ ...current, name: e.target.value }))}
                  minLength={2}
                  maxLength={80}
                  required
                />
              </label>
              <label className="field">
                <span>Age</span>
                <input
                  type="number"
                  min="13"
                  max="120"
                  value={form.age}
                  onChange={(e) => setForm((current) => ({ ...current, age: e.target.value }))}
                  required
                />
              </label>
            </div>
            <label className="field">
              <span>Email</span>
              <input value={profile.email} disabled />
              <small className="hint">Email is your account identifier and cannot be changed.</small>
            </label>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save profile'}
            </button>
          </form>

          <dl className="details-list">
            <div>
              <dt>Account status</dt>
              <dd>{profile.accountStatus}</dd>
            </div>
            <div>
              <dt>Member since</dt>
              <dd>{fmtDate(profile.registrationDate)}</dd>
            </div>
            <div>
              <dt>Total active minutes</dt>
              <dd>{fmtNumber(profile.stats.minutes)}</dd>
            </div>
          </dl>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Change password</h2>
          </div>
          <form className="form" onSubmit={changePassword}>
            <label className="field">
              <span>Current password</span>
              <input
                type="password"
                value={passwords.currentPassword}
                onChange={(e) => setPasswords((current) => ({ ...current, currentPassword: e.target.value }))}
                autoComplete="current-password"
                required
              />
            </label>
            <label className="field">
              <span>New password</span>
              <input
                type="password"
                value={passwords.newPassword}
                onChange={(e) => setPasswords((current) => ({ ...current, newPassword: e.target.value }))}
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>
            <label className="field">
              <span>Confirm new password</span>
              <input
                type="password"
                value={passwords.confirm}
                onChange={(e) => setPasswords((current) => ({ ...current, confirm: e.target.value }))}
                autoComplete="new-password"
                required
              />
            </label>
            <button type="submit" className="btn btn-secondary" disabled={changing}>
              {changing ? 'Updating…' : 'Update password'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
