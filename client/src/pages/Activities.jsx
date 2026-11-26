import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { fmtDate, fmtNumber, todayInput } from '../lib/format.js';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, PageHead, Spinner, StatCard } from '../components/ui.jsx';

const EMPTY_FORM = { activityType: 'Walking', date: todayInput(), duration: '', distance: '', calories: '' };

export default function Activities() {
  const { notify } = useToast();
  const [types, setTypes] = useState([]);
  const [activities, setActivities] = useState([]);
  const [summary, setSummary] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async (type = filter) => {
    try {
      const query = type ? `?type=${encodeURIComponent(type)}` : '';
      const data = await api.get(`/activities${query}`);
      setActivities(data.activities);
      setSummary(data.summary);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api
      .get('/activity-types')
      .then((data) => setTypes(data.activityTypes))
      .catch((err) => setError(err.message));
    load('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedType = useMemo(() => types.find((type) => type.name === form.activityType), [types, form.activityType]);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const resetForm = () => {
    setForm({ ...EMPTY_FORM, activityType: types[0]?.name || 'Walking' });
    setEditingId(null);
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    const payload = {
      activityType: form.activityType,
      date: form.date,
      duration: Number(form.duration),
      distance: Number(form.distance || 0),
      calories: Number(form.calories || 0),
    };
    try {
      const result = editingId
        ? await api.put(`/activities/${editingId}`, payload)
        : await api.post('/activities', payload);
      notify(result.message || 'Activity saved.');
      for (const update of result.progressUpdates || []) {
        if (update.justCompleted) {
          notify(`Challenge completed: ${update.name}!`, 'success');
        }
      }
      for (const achievement of result.achievements || []) {
        notify(`Achievement unlocked: ${achievement.name}`, 'achievement');
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err.message);
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (activity) => {
    setEditingId(activity.id);
    setForm({
      activityType: activity.activityType,
      date: activity.date,
      duration: String(activity.duration),
      distance: String(activity.distance),
      calories: String(activity.calories),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (activity) => {
    if (!window.confirm(`Delete the ${activity.activityType} activity from ${fmtDate(activity.date)}?`)) return;
    try {
      const result = await api.delete(`/activities/${activity.id}`);
      notify(result.message || 'Activity deleted.', 'info');
      if (editingId === activity.id) resetForm();
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const changeFilter = async (event) => {
    const value = event.target.value;
    setFilter(value);
    setLoading(true);
    await load(value);
  };

  return (
    <div className="stack">
      <PageHead
        eyebrow="Fitness activity management"
        title={editingId ? 'Edit activity' : 'Log an activity'}
        subtitle="Every saved change recalculates your progress across all joined challenges."
      />

      {error && <div className="alert alert-error">{error}</div>}

      {summary && (
        <section className="cards-grid">
          <StatCard icon="🏃" label="Sessions" value={fmtNumber(summary.activities)} />
          <StatCard icon="📍" label="Distance" value={`${fmtNumber(summary.distance)} km`} />
          <StatCard icon="⏱️" label="Minutes active" value={fmtNumber(summary.minutes)} />
          <StatCard icon="🔥" label="Calories" value={fmtNumber(summary.calories)} />
        </section>
      )}

      <div className="split-grid">
        <section className="card">
          <div className="card-head">
            <h2>{editingId ? 'Update record' : 'New activity'}</h2>
            {editingId && (
              <button type="button" className="link-btn" onClick={resetForm}>
                Cancel edit
              </button>
            )}
          </div>
          <form className="form" onSubmit={submit}>
            <div className="form-grid">
              <label className="field">
                <span>Activity type</span>
                <select value={form.activityType} onChange={update('activityType')} required>
                  {types.map((type) => (
                    <option key={type.name} value={type.name}>
                      {type.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Date</span>
                <input type="date" value={form.date} onChange={update('date')} max={todayInput()} required />
              </label>
              <label className="field">
                <span>Duration (minutes)</span>
                <input
                  type="number"
                  min="1"
                  max="1440"
                  step="1"
                  value={form.duration}
                  onChange={update('duration')}
                  placeholder="45"
                  required
                />
              </label>
              <label className="field">
                <span>Distance (km)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.distance}
                  onChange={update('distance')}
                  placeholder="0"
                  required={selectedType?.distance_based === 1}
                />
                <small className="hint">
                  {selectedType?.distance_based
                    ? 'Required for this activity type; drives challenge progress.'
                    : 'Optional for workouts.'}
                </small>
              </label>
              <label className="field form-span">
                <span>Calories burned</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.calories}
                  onChange={update('calories')}
                  placeholder="0"
                />
              </label>
            </div>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : editingId ? 'Save changes' : 'Log activity'}
            </button>
          </form>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Summary</h2>
          </div>
          <div className="side-stats">
            <div>
              <span>Total distance</span>
              <strong>{summary ? `${fmtNumber(summary.distance)} km` : '—'}</strong>
            </div>
            <div>
              <span>Total sessions</span>
              <strong>{summary ? fmtNumber(summary.activities) : '—'}</strong>
            </div>
            <div>
              <span>Active minutes</span>
              <strong>{summary ? fmtNumber(summary.minutes) : '—'}</strong>
            </div>
          </div>
          <p className="muted small">
            Duplicate records (same type, date, duration, distance and calories) are rejected so challenge progress is
            never double-counted.
          </p>
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <h2>Activity history</h2>
          <label className="inline-filter">
            <span className="sr-only">Filter by type</span>
            <select value={filter} onChange={changeFilter}>
              <option value="">All types</option>
              {types.map((type) => (
                <option key={type.name} value={type.name}>
                  {type.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {loading ? (
          <Spinner label="Loading activities…" />
        ) : activities.length === 0 ? (
          <EmptyState title="No activities found">Log your first session using the form above.</EmptyState>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Duration</th>
                  <th>Distance</th>
                  <th>Calories</th>
                  <th className="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {activities.map((activity) => (
                  <tr key={activity.id}>
                    <td>{fmtDate(activity.date)}</td>
                    <td>
                      <span className="type-pill">{activity.activityType}</span>
                    </td>
                    <td>{activity.duration} min</td>
                    <td>{activity.distance} km</td>
                    <td>{fmtNumber(activity.calories)} kcal</td>
                    <td className="right row-actions">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => startEdit(activity)}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => remove(activity)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
