import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { fmtDate, fmtDateTime, fmtNumber, todayInput } from '../lib/format.js';
import { useToast } from '../context/ToastContext.jsx';
import { Badge, EmptyState, Modal, PageHead, Spinner, StatCard } from '../components/ui.jsx';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'challenges', label: 'Challenges' },
  { key: 'users', label: 'Users' },
  { key: 'records', label: 'System records' },
];

const EMPTY_CHALLENGE = {
  name: '',
  description: '',
  target: '50',
  startDate: todayInput(),
  endDate: '',
  status: 'Open',
};

export default function Admin() {
  const { notify } = useToast();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [activities, setActivities] = useState([]);
  const [types, setTypes] = useState([]);
  const [recordFilter, setRecordFilter] = useState({ type: '', from: '', to: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_CHALLENGE);
  const [saving, setSaving] = useState(false);

  const loadStats = async () => setStats(await api.get('/admin/stats'));
  const loadUsers = async () => setUsers((await api.get('/admin/users')).users);
  const loadChallenges = async () => setChallenges((await api.get('/admin/challenges')).challenges);
  const loadActivities = async (filters = recordFilter) => {
    const params = new URLSearchParams();
    if (filters.type) params.set('type', filters.type);
    if (filters.from) params.set('from', filters.from);
    if (filters.to) params.set('to', filters.to);
    const query = params.toString();
    setActivities((await api.get(`/admin/records/activities${query ? `?${query}` : ''}`)).activities);
  };

  const loadAll = async () => {
    try {
      await Promise.all([loadStats(), loadUsers(), loadChallenges(), loadActivities(), api.get('/activity-types').then((data) => setTypes(data.activityTypes))]);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_CHALLENGE);
    setModalOpen(true);
  };

  const openEdit = (challenge) => {
    setEditingId(challenge.id);
    setForm({
      name: challenge.name,
      description: challenge.description,
      target: String(challenge.target),
      startDate: challenge.startDate,
      endDate: challenge.endDate,
      status: challenge.status,
    });
    setModalOpen(true);
  };

  const saveChallenge = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, target: Number(form.target) };
      const result = editingId
        ? await api.put(`/admin/challenges/${editingId}`, payload)
        : await api.post('/admin/challenges', payload);
      notify(result.message || 'Challenge saved.');
      setModalOpen(false);
      await Promise.all([loadChallenges(), loadStats()]);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleChallengeStatus = async (challenge) => {
    const next = challenge.status === 'Open' ? 'Closed' : 'Open';
    if (!window.confirm(`Mark "${challenge.name}" as ${next.toLowerCase()}?`)) return;
    try {
      const result = await api.patch(`/admin/challenges/${challenge.id}/status`, { status: next });
      notify(result.message);
      await Promise.all([loadChallenges(), loadStats()]);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleUserStatus = async (user) => {
    const next = user.accountStatus === 'Active' ? 'Inactive' : 'Active';
    if (!window.confirm(`${next === 'Active' ? 'Activate' : 'Deactivate'} ${user.name}'s account?`)) return;
    try {
      const result = await api.patch(`/admin/users/${user.id}/status`, { accountStatus: next });
      notify(result.message);
      await Promise.all([loadUsers(), loadStats()]);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const applyRecordFilter = async (event) => {
    event.preventDefault();
    try {
      await loadActivities(recordFilter);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  if (loading) return <Spinner label="Loading admin console…" />;

  return (
    <div className="stack">
      <PageHead
        eyebrow="Administrator portal"
        title="Platform control room"
        subtitle="Manage challenges, moderate accounts and inspect platform-wide activity."
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            + New challenge
          </button>
        }
      />

      {error && <div className="alert alert-error">{error}</div>}

      <div className="tabs" role="tablist" aria-label="Admin sections">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`tab${tab === item.key ? ' active' : ''}`}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && stats && (
        <>
          <section className="cards-grid">
            <StatCard icon="👥" label="Total users" value={fmtNumber(stats.users.total)} hint={`${stats.users.active} active`} />
            <StatCard
              icon="🎯"
              label="Active challenges"
              value={stats.challenges.open}
              hint={`${stats.challenges.running} running now`}
            />
            <StatCard
              icon="🤝"
              label="Total participation"
              value={fmtNumber(stats.participations.total)}
              hint={`${stats.participations.completed} completed`}
            />
            <StatCard
              icon="🏃"
              label="Activities logged"
              value={fmtNumber(stats.activities.total)}
              hint={`${fmtNumber(stats.activities.totalDistance)} km covered`}
            />
          </section>

          <div className="split-grid">
            <section className="card">
              <div className="card-head">
                <h2>Challenge status</h2>
                <button type="button" className="link-btn" onClick={() => setTab('challenges')}>
                  Manage →
                </button>
              </div>
              <div className="side-stats">
                <div>
                  <span>Total challenges</span>
                  <strong>{stats.challenges.total}</strong>
                </div>
                <div>
                  <span>Open</span>
                  <strong>{stats.challenges.open}</strong>
                </div>
                <div>
                  <span>Running today</span>
                  <strong>{stats.challenges.running}</strong>
                </div>
                <div>
                  <span>Active participations</span>
                  <strong>{stats.participations.active}</strong>
                </div>
              </div>
            </section>

            <section className="card">
              <div className="card-head">
                <h2>Recent challenges</h2>
              </div>
              {challenges.length === 0 ? (
                <EmptyState title="No challenges yet">Create the first challenge to open registration.</EmptyState>
              ) : (
                <ul className="compact-list">
                  {challenges.slice(0, 4).map((challenge) => (
                    <li key={challenge.id}>
                      <div>
                        <strong>{challenge.name}</strong>
                        <small>
                          {fmtDate(challenge.startDate)} – {fmtDate(challenge.endDate)} · {challenge.participants} participants
                        </small>
                      </div>
                      <Badge>{challenge.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}

      {tab === 'challenges' && (
        <section className="card">
          <div className="card-head">
            <h2>All challenges</h2>
            <button type="button" className="btn btn-secondary btn-sm" onClick={openCreate}>
              + New challenge
            </button>
          </div>
          {challenges.length === 0 ? (
            <EmptyState title="No challenges created" />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Target</th>
                    <th>Window</th>
                    <th>Participants</th>
                    <th>Status</th>
                    <th className="right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {challenges.map((challenge) => (
                    <tr key={challenge.id}>
                      <td>
                        <strong>{challenge.name}</strong>
                        <div className="muted small clamp">{challenge.description}</div>
                      </td>
                      <td>{challenge.target} km</td>
                      <td>
                        {fmtDate(challenge.startDate)}
                        <div className="muted small">to {fmtDate(challenge.endDate)}</div>
                      </td>
                      <td>{challenge.participants}</td>
                      <td>
                        <Badge>{challenge.status}</Badge>
                      </td>
                      <td className="right row-actions">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(challenge)}>
                          Edit
                        </button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleChallengeStatus(challenge)}>
                          {challenge.status === 'Open' ? 'Close' : 'Reopen'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'users' && (
        <section className="card">
          <div className="card-head">
            <h2>User accounts</h2>
            <span className="muted small">{users.length} registered</span>
          </div>
          {users.length === 0 ? (
            <EmptyState title="No participants yet" />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Age</th>
                    <th>Activities</th>
                    <th>Challenges</th>
                    <th>Status</th>
                    <th className="right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <strong>{user.name}</strong>
                        <div className="muted small">Joined {fmtDate(user.registrationDate)}</div>
                      </td>
                      <td>{user.email}</td>
                      <td>{user.age}</td>
                      <td>
                        {user.activityCount}
                        <div className="muted small">{user.totalDistance} km</div>
                      </td>
                      <td>{user.challengeCount}</td>
                      <td>
                        <Badge>{user.accountStatus}</Badge>
                      </td>
                      <td className="right">
                        <button
                          type="button"
                          className={`btn btn-sm ${user.accountStatus === 'Active' ? 'btn-danger-ghost' : 'btn-secondary'}`}
                          onClick={() => toggleUserStatus(user)}
                        >
                          {user.accountStatus === 'Active' ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'records' && (
        <section className="card">
          <div className="card-head">
            <h2>System-wide activities</h2>
            <span className="muted small">{activities.length} shown</span>
          </div>
          <form className="filters" onSubmit={applyRecordFilter}>
            <label className="field inline-field">
              <span>Type</span>
              <select
                value={recordFilter.type}
                onChange={(e) => setRecordFilter((current) => ({ ...current, type: e.target.value }))}
              >
                <option value="">All types</option>
                {types.map((type) => (
                  <option key={type.name} value={type.name}>
                    {type.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field inline-field">
              <span>From</span>
              <input
                type="date"
                value={recordFilter.from}
                onChange={(e) => setRecordFilter((current) => ({ ...current, from: e.target.value }))}
              />
            </label>
            <label className="field inline-field">
              <span>To</span>
              <input
                type="date"
                value={recordFilter.to}
                onChange={(e) => setRecordFilter((current) => ({ ...current, to: e.target.value }))}
              />
            </label>
            <button type="submit" className="btn btn-secondary btn-sm">
              Apply filters
            </button>
          </form>

          {activities.length === 0 ? (
            <EmptyState title="No matching activity records" />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>User</th>
                    <th>Type</th>
                    <th>Duration</th>
                    <th>Distance</th>
                    <th>Calories</th>
                    <th>Logged at</th>
                  </tr>
                </thead>
                <tbody>
                  {activities.map((activity) => (
                    <tr key={activity.id}>
                      <td>{fmtDate(activity.date)}</td>
                      <td>{activity.userName}</td>
                      <td>
                        <span className="type-pill">{activity.activityType}</span>
                      </td>
                      <td>{activity.duration} min</td>
                      <td>{activity.distance} km</td>
                      <td>{fmtNumber(activity.calories)} kcal</td>
                      <td className="muted small">{fmtDateTime(activity.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit challenge' : 'Create challenge'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="challenge-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create challenge'}
            </button>
          </>
        }
      >
        <form className="form" id="challenge-form" onSubmit={saveChallenge}>
          <label className="field">
            <span>Name</span>
            <input
              value={form.name}
              onChange={(e) => setForm((current) => ({ ...current, name: e.target.value }))}
              minLength={3}
              maxLength={100}
              required
            />
          </label>
          <label className="field">
            <span>Description</span>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((current) => ({ ...current, description: e.target.value }))}
              minLength={5}
              maxLength={1000}
              required
            />
          </label>
          <div className="form-grid">
            <label className="field">
              <span>Target (km)</span>
              <input
                type="number"
                min="0.1"
                step="0.1"
                value={form.target}
                onChange={(e) => setForm((current) => ({ ...current, target: e.target.value }))}
                required
              />
            </label>
            <label className="field">
              <span>Status</span>
              <select
                value={form.status}
                onChange={(e) => setForm((current) => ({ ...current, status: e.target.value }))}
              >
                <option value="Open">Open</option>
                <option value="Closed">Closed</option>
              </select>
            </label>
            <label className="field">
              <span>Start date</span>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((current) => ({ ...current, startDate: e.target.value }))}
                required
              />
            </label>
            <label className="field">
              <span>End date</span>
              <input
                type="date"
                value={form.endDate}
                min={form.startDate}
                onChange={(e) => setForm((current) => ({ ...current, endDate: e.target.value }))}
                required
              />
            </label>
          </div>
          <small className="hint">
            Participants may only join while the challenge is Open and today falls between the start and end dates.
          </small>
        </form>
      </Modal>
    </div>
  );
}
