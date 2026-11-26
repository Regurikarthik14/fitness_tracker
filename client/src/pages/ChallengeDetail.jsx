import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { daysLeft, fmtDate, fmtDateTime } from '../lib/format.js';
import { useToast } from '../context/ToastContext.jsx';
import { Badge, EmptyState, ProgressBar, Spinner } from '../components/ui.jsx';

export default function ChallengeDetail() {
  const { id } = useParams();
  const { notify } = useToast();
  const [challenge, setChallenge] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [refreshedAt, setRefreshedAt] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await api.get(`/challenges/${id}`);
      setChallenge(data);
      setRefreshedAt(new Date());
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(load, 20_000);
    return () => window.clearInterval(timer);
  }, [load]);

  const join = async () => {
    setBusy(true);
    try {
      const result = await api.post(`/challenges/${id}/join`);
      notify(result.message || 'Challenge joined.');
      await load();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!challenge) return <Spinner label="Loading challenge…" />;

  const canJoin = challenge.status === 'Open' && challenge.phase === 'Running' && !challenge.joined;
  const leader = challenge.leaderboard[0];

  return (
    <div className="stack">
      <div>
        <Link to="/challenges" className="link-btn">
          ← All challenges
        </Link>
      </div>

      <section className="card challenge-hero">
        <div className="challenge-hero-main">
          <div className="badge-row">
            <Badge>{challenge.phase}</Badge>
            <Badge tone="slate">{challenge.participants} participant{challenge.participants === 1 ? '' : 's'}</Badge>
          </div>
          <h1 className="page-title">{challenge.name}</h1>
          <p className="page-subtitle">{challenge.description}</p>
          <div className="challenge-facts">
            <div>
              <span>Target</span>
              <strong>{challenge.target} km</strong>
            </div>
            <div>
              <span>Window</span>
              <strong>
                {fmtDate(challenge.startDate)} – {fmtDate(challenge.endDate)}
              </strong>
            </div>
            <div>
              <span>Time</span>
              <strong>{daysLeft(challenge.endDate)}</strong>
            </div>
          </div>
        </div>

        <div className="challenge-hero-side">
          {challenge.myParticipation ? (
            <>
              <span className="muted small">Your progress</span>
              <strong className="big-number">
                {challenge.myParticipation.progress}
                <small> / {challenge.target} km</small>
              </strong>
              <ProgressBar
                value={Math.min(100, (challenge.myParticipation.progress / challenge.target) * 100)}
                tone={challenge.myParticipation.status === 'Completed' ? 'accent' : 'brand'}
              />
              <Badge>{challenge.myParticipation.status}</Badge>
            </>
          ) : (
            <>
              <span className="muted small">You have not joined yet</span>
              <p className="muted small">
                Activities logged between {fmtDate(challenge.startDate)} and {fmtDate(challenge.endDate)} count
                automatically once you join.
              </p>
              <button type="button" className="btn btn-primary" onClick={join} disabled={!canJoin || busy}>
                {busy ? 'Joining…' : canJoin ? 'Join challenge' : 'Not open for joining'}
              </button>
            </>
          )}
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Live leaderboard</h2>
          <span className="muted small">
            {refreshedAt ? `Updated ${fmtDateTime(refreshedAt)}` : ''} · refreshes every 20s
          </span>
        </div>

        {challenge.leaderboard.length === 0 ? (
          <EmptyState title="No participants yet">Be the first to join this challenge.</EmptyState>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th className="rank-col">Rank</th>
                  <th>Participant</th>
                  <th>Progress</th>
                  <th className="progress-col">Completed</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {challenge.leaderboard.map((row) => (
                  <tr key={row.participationId} className={row.rank <= 3 ? `podium podium-${row.rank}` : ''}>
                    <td>
                      <span className={`rank rank-${row.rank}`}>{row.rank === 1 ? '🥇' : row.rank === 2 ? '🥈' : row.rank === 3 ? '🥉' : row.rank}</span>
                    </td>
                    <td>
                      <strong>{row.name}</strong>
                      <div className="muted small">Joined {fmtDate(row.joiningDate)}</div>
                    </td>
                    <td>
                      {row.progress} / {challenge.target} km
                      <div className="muted small">{row.remaining} km remaining</div>
                    </td>
                    <td className="progress-col">
                      <ProgressBar value={row.percent} showPercent={false} tone={row.status === 'Completed' ? 'accent' : 'brand'} />
                    </td>
                    <td>
                      <Badge>{row.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {leader && challenge.leaderboard[0].progress > 0 && (
          <p className="muted small">
            Leading: {leader.name} with {leader.progress} km ({leader.percent}% of target).
          </p>
        )}
      </section>
    </div>
  );
}
