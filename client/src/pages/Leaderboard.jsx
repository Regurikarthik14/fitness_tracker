import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { fmtDate, fmtDateTime } from '../lib/format.js';
import { Badge, EmptyState, PageHead, ProgressBar, Spinner } from '../components/ui.jsx';

export default function Leaderboard() {
  const [challenges, setChallenges] = useState([]);
  const [selected, setSelected] = useState('');
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshedAt, setRefreshedAt] = useState(null);

  const loadChallenges = useCallback(async () => {
    try {
      const data = await api.get('/challenges');
      setChallenges(data.challenges);
      setSelected((current) => current || String(data.challenges[0]?.id || ''));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadBoard = useCallback(async (challengeId) => {
    if (!challengeId) return;
    try {
      const data = await api.get(`/challenges/${challengeId}/leaderboard`);
      setBoard(data);
      setRefreshedAt(new Date());
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    loadChallenges();
  }, [loadChallenges]);

  useEffect(() => {
    if (!selected) return undefined;
    loadBoard(selected);
    const timer = window.setInterval(() => loadBoard(selected), 20_000);
    return () => window.clearInterval(timer);
  }, [selected, loadBoard]);

  if (loading) return <Spinner label="Loading leaderboards…" />;

  return (
    <div className="stack">
      <PageHead
        eyebrow="Rankings"
        title="Leaderboard"
        subtitle="Rankings update automatically as participants log activities and their progress changes."
      />

      {error && <div className="alert alert-error">{error}</div>}

      {challenges.length === 0 ? (
        <div className="card">
          <EmptyState title="No challenges to rank yet">
            Challenge leaderboards appear as soon as an administrator publishes a challenge.
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="card toolbar-card">
            <label className="field inline-field">
              <span>Challenge</span>
              <select value={selected} onChange={(event) => setSelected(event.target.value)}>
                {challenges.map((challenge) => (
                  <option key={challenge.id} value={challenge.id}>
                    {challenge.name} {challenge.joined ? '· joined' : ''}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadBoard(selected)}>
              Refresh now
            </button>
            {refreshedAt && <span className="muted small">Updated {fmtDateTime(refreshedAt)}</span>}
          </div>

          {board && (
            <section className="card">
              <div className="card-head">
                <div>
                  <h2>{board.challenge.name}</h2>
                  <p className="muted small">
                    {board.challenge.description} · {fmtDate(board.challenge.startDate)} – {fmtDate(board.challenge.endDate)}
                  </p>
                </div>
                <Badge>{board.challenge.status}</Badge>
              </div>

              {board.leaderboard.length === 0 ? (
                <EmptyState title="No participants yet">
                  <Link to={`/challenges/${board.challenge.id}`} className="link-btn">
                    Join this challenge
                  </Link>
                </EmptyState>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th className="rank-col">Rank</th>
                        <th>Participant</th>
                        <th>Progress</th>
                        <th className="progress-col">Toward target</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {board.leaderboard.map((row) => (
                        <tr key={row.participationId} className={row.rank <= 3 ? `podium podium-${row.rank}` : ''}>
                          <td>
                            <span className={`rank rank-${row.rank}`}>
                              {row.rank === 1 ? '🥇' : row.rank === 2 ? '🥈' : row.rank === 3 ? '🥉' : row.rank}
                            </span>
                          </td>
                          <td>
                            <strong>{row.name}</strong>
                            <div className="muted small">Joined {fmtDate(row.joiningDate)}</div>
                          </td>
                          <td>
                            {row.progress} / {board.challenge.target} km
                            <div className="muted small">{row.remaining} km remaining</div>
                          </td>
                          <td className="progress-col">
                            <ProgressBar
                              value={row.percent}
                              showPercent={false}
                              tone={row.status === 'Completed' ? 'accent' : 'brand'}
                            />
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
              <p className="muted small">
                Only non-duplicate activities dated inside the challenge window count toward a ranking.
              </p>
            </section>
          )}
        </>
      )}
    </div>
  );
}
