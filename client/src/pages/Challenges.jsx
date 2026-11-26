import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { daysLeft, fmtDate } from '../lib/format.js';
import { useToast } from '../context/ToastContext.jsx';
import { Badge, EmptyState, PageHead, ProgressBar, Spinner } from '../components/ui.jsx';

const FILTERS = [
  { key: 'all', label: 'All challenges' },
  { key: 'joined', label: 'Joined' },
  { key: 'open', label: 'Open to join' },
  { key: 'completed', label: 'Completed' },
];

function joinLabel(challenge) {
  if (challenge.joined) return challenge.myStatus === 'Completed' ? 'Completed' : 'Joined';
  if (challenge.status === 'Closed') return 'Closed';
  if (challenge.phase === 'Upcoming') return `Starts ${fmtDate(challenge.startDate)}`;
  if (challenge.phase === 'Ended') return 'Challenge ended';
  return 'Join challenge';
}

export default function Challenges() {
  const { notify } = useToast();
  const [challenges, setChallenges] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(null);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const data = await api.get('/challenges');
      setChallenges(data.challenges);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const visible = useMemo(() => {
    if (filter === 'joined') return challenges.filter((c) => c.joined);
    if (filter === 'open') return challenges.filter((c) => c.canJoin);
    if (filter === 'completed') return challenges.filter((c) => c.myStatus === 'Completed');
    return challenges;
  }, [challenges, filter]);

  const join = async (challenge) => {
    setJoining(challenge.id);
    try {
      const result = await api.post(`/challenges/${challenge.id}/join`);
      notify(result.message || 'Challenge joined.');
      for (const achievement of result.achievements || []) {
        notify(`Achievement unlocked: ${achievement.name}`, 'achievement');
      }
      await load();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setJoining(null);
    }
  };

  if (loading) return <Spinner label="Loading challenges…" />;

  return (
    <div className="stack">
      <PageHead
        eyebrow="Challenge discovery"
        title="Challenges"
        subtitle="Join an open challenge, then log activities inside its date window to build progress."
      />

      {error && <div className="alert alert-error">{error}</div>}

      <div className="tabs" role="tablist" aria-label="Challenge filters">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={filter === item.key}
            className={`tab${filter === item.key ? ' active' : ''}`}
            onClick={() => setFilter(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="card">
          <EmptyState title="No challenges in this view">
            {filter === 'all'
              ? 'An administrator has not created any challenges yet. Check back soon.'
              : 'Try another filter to see more challenges.'}
          </EmptyState>
        </div>
      ) : (
        <div className="challenge-grid">
          {visible.map((challenge) => (
            <article key={challenge.id} className="challenge-card">
              <div className="challenge-top">
                <h3>
                  <Link to={`/challenges/${challenge.id}`}>{challenge.name}</Link>
                </h3>
                <div className="badge-row">
                  <Badge>{challenge.phase}</Badge>
                  {challenge.joined && <Badge tone="indigo">{challenge.myStatus}</Badge>}
                </div>
              </div>
              <p className="muted clamp">{challenge.description}</p>

              <div className="challenge-facts">
                <div>
                  <span>Target</span>
                  <strong>{challenge.target} km</strong>
                </div>
                <div>
                  <span>Participants</span>
                  <strong>{challenge.participants}</strong>
                </div>
                <div>
                  <span>Ends</span>
                  <strong>{fmtDate(challenge.endDate)}</strong>
                </div>
              </div>

              {challenge.joined ? (
                <ProgressBar
                  value={challenge.percent}
                  label={`${challenge.myProgress} / ${challenge.target} km`}
                  tone={challenge.myStatus === 'Completed' ? 'accent' : 'brand'}
                />
              ) : (
                <p className="muted small">
                  {fmtDate(challenge.startDate)} – {fmtDate(challenge.endDate)} · {daysLeft(challenge.endDate)}
                </p>
              )}

              <div className="challenge-actions">
                {challenge.joined ? (
                  <>
                    <Link className="btn btn-secondary btn-sm" to={`/challenges/${challenge.id}`}>
                      View leaderboard
                    </Link>
                    <span className="muted small">{challenge.remaining} km remaining</span>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={!challenge.canJoin || joining === challenge.id}
                    onClick={() => join(challenge)}
                    title={challenge.canJoin ? 'Join this challenge' : joinLabel(challenge)}
                  >
                    {joining === challenge.id ? 'Joining…' : joinLabel(challenge)}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
