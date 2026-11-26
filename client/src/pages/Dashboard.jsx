import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { fmtDate, fmtDateTime, fmtNumber, timeAgo, daysLeft } from '../lib/format.js';
import { Badge, EmptyState, PageHead, ProgressBar, Spinner, StatCard } from '../components/ui.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/dashboard')
      .then((result) => active && setData(result))
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return <Spinner label="Loading your dashboard…" />;

  const { stats, activeChallenges, completedChallenges, recentActivities, achievements, notifications } = data;
  const firstName = user?.name?.split(' ')[0] || 'athlete';

  return (
    <div className="stack">
      <section className="hero">
        <div>
          <div className="eyebrow">Your training overview</div>
          <h1>Keep moving, {firstName}.</h1>
          <p>
            {activeChallenges.length
              ? `You have ${activeChallenges.length} active challenge${activeChallenges.length === 1 ? '' : 's'}. Log an activity to push your progress forward.`
              : 'Join a challenge to start tracking progress toward a target.'}
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" to="/log">
              Log activity
            </Link>
            <Link className="btn btn-secondary" to="/challenges">
              Browse challenges
            </Link>
          </div>
        </div>
        <div className="hero-stat">
          <span>Total distance</span>
          <strong>{fmtNumber(stats.distance)} km</strong>
          <small>{fmtNumber(stats.activities)} activities logged</small>
        </div>
      </section>

      <section className="cards-grid">
        <StatCard icon="🏃" label="Activities logged" value={fmtNumber(stats.activities)} />
        <StatCard icon="🔥" label="Calories burned" value={`${fmtNumber(stats.calories)} kcal`} />
        <StatCard icon="🎯" label="Active challenges" value={stats.activeChallenges} hint={`${stats.completedChallenges} completed`} />
        <StatCard icon="🏅" label="Achievements" value={stats.achievements} />
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Active challenges</h2>
          <Link to="/challenges" className="link-btn">
            View all challenges →
          </Link>
        </div>
        {activeChallenges.length === 0 ? (
          <EmptyState title="No active challenges">
            <Link to="/challenges" className="link-btn">
              Join a challenge to start tracking progress.
            </Link>
          </EmptyState>
        ) : (
          <div className="challenge-grid">
            {activeChallenges.map((challenge) => (
              <article key={challenge.id} className="challenge-card">
                <div className="challenge-top">
                  <h3>
                    <Link to={`/challenges/${challenge.challengeId}`}>{challenge.name}</Link>
                  </h3>
                  <Badge>{challenge.phase}</Badge>
                </div>
                <p className="muted clamp">{challenge.description}</p>
                <ProgressBar value={challenge.percent} label={`${challenge.progress} / ${challenge.target} km`} />
                <div className="meta-row">
                  <span>{challenge.remaining} km to go</span>
                  <span>{daysLeft(challenge.endDate)}</span>
                </div>
                <Link className="btn btn-secondary btn-sm" to={`/challenges/${challenge.challengeId}`}>
                  View leaderboard
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="split-grid">
        <section className="card">
          <div className="card-head">
            <h2>Recent activities</h2>
            <Link to="/log" className="link-btn">
              Manage →
            </Link>
          </div>
          {recentActivities.length === 0 ? (
            <EmptyState title="Nothing logged yet">
              Your first activity unlocks the “First Activity Logged” badge.
            </EmptyState>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Duration</th>
                    <th>Distance</th>
                  </tr>
                </thead>
                <tbody>
                  {recentActivities.map((activity) => (
                    <tr key={activity.id}>
                      <td>{fmtDate(activity.date)}</td>
                      <td>{activity.activityType}</td>
                      <td>{activity.duration} min</td>
                      <td>{activity.distance} km</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Latest achievements</h2>
            <Link to="/achievements" className="link-btn">
              All badges →
            </Link>
          </div>
          {achievements.length === 0 ? (
            <EmptyState title="No badges yet">Log your first activity to earn a badge.</EmptyState>
          ) : (
            <ul className="badge-list">
              {achievements.map((achievement) => (
                <li key={achievement.id}>
                  <span className="medal" aria-hidden="true">
                    ★
                  </span>
                  <div>
                    <strong>{achievement.name}</strong>
                    <small>{fmtDate(achievement.dateEarned)}</small>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {completedChallenges.length > 0 && (
        <section className="card">
          <div className="card-head">
            <h2>Completed challenges</h2>
          </div>
          <div className="challenge-grid">
            {completedChallenges.map((challenge) => (
              <article key={challenge.id} className="challenge-card completed">
                <div className="challenge-top">
                  <h3>{challenge.name}</h3>
                  <Badge>Completed</Badge>
                </div>
                <ProgressBar value={100} label={`${challenge.progress} / ${challenge.target} km`} tone="accent" />
                <small className="muted">Target reached · ended {fmtDate(challenge.endDate)}</small>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="card">
        <div className="card-head">
          <h2>Notifications</h2>
          <span className="muted small">Newest first</span>
        </div>
        {notifications.length === 0 ? (
          <EmptyState title="No notifications yet" />
        ) : (
          <ul className="notification-list">
            {notifications.map((item) => (
              <li key={item.id} className={item.isRead ? '' : 'unread'}>
                <div>
                  <p>{item.message}</p>
                  <small>{fmtDateTime(item.createdAt)} · {timeAgo(item.createdAt)}</small>
                </div>
                <Badge tone={item.type === 'achievement' ? 'indigo' : item.type === 'challenge' ? 'green' : 'slate'}>
                  {item.type}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
