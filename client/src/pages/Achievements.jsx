import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { fmtDate } from '../lib/format.js';
import { EmptyState, PageHead, Spinner } from '../components/ui.jsx';

export default function Achievements() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/achievements')
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return <Spinner label="Loading achievements…" />;

  const earnedNames = new Set(data.achievements.map((item) => item.name));

  return (
    <div className="stack">
      <PageHead
        eyebrow="Milestones"
        title="Achievements"
        subtitle="Badges are awarded automatically when you reach a milestone, and stay on your profile."
      />

      <section className="card">
        <div className="card-head">
          <h2>Earned badges</h2>
          <span className="muted small">{data.achievements.length} earned</span>
        </div>
        {data.achievements.length === 0 ? (
          <EmptyState title="No badges yet">Log your first activity to unlock “First Activity Logged”.</EmptyState>
        ) : (
          <div className="achievement-grid">
            {data.achievements.map((achievement) => (
              <article key={achievement.id} className="achievement earned">
                <span className="medal" aria-hidden="true">
                  ★
                </span>
                <h3>{achievement.name}</h3>
                <p className="muted small">{achievement.description}</p>
                <span className="achievement-date">Earned {fmtDate(achievement.dateEarned)}</span>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Available milestones</h2>
        </div>
        <div className="achievement-grid">
          {data.available.map((rule) => {
            const earned = earnedNames.has(rule.name);
            return (
              <article key={rule.name} className={`achievement${earned ? ' earned' : ' locked'}`}>
                <span className="medal" aria-hidden="true">
                  {earned ? '★' : '◌'}
                </span>
                <h3>{rule.name}</h3>
                <p className="muted small">{rule.description}</p>
                <span className="achievement-date">{earned ? 'Unlocked' : 'Locked'}</span>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
