import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import { Spinner } from './components/ui.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Activities from './pages/Activities.jsx';
import Challenges from './pages/Challenges.jsx';
import ChallengeDetail from './pages/ChallengeDetail.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Achievements from './pages/Achievements.jsx';
import Profile from './pages/Profile.jsx';
import Admin from './pages/Admin.jsx';

function Protected({ role }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner label="Restoring your session…" />;
  if (!user) return (
    <div className="narrow-page card">
      <h1 className="page-title">Cannot open the site</h1>
      <p className="muted">
        The server could not start your session. Make sure the API is running and the database has been seeded
        (<code>npm run seed</code>).
      </p>
    </div>
  );
  if (role && user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/'} replace />;
  return <Layout />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Protected role="user" />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/log" element={<Activities />} />
        <Route path="/challenges" element={<Challenges />} />
        <Route path="/challenges/:id" element={<ChallengeDetail />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/achievements" element={<Achievements />} />
        <Route path="/profile" element={<Profile />} />
      </Route>

      <Route element={<Protected role="admin" />}>
        <Route path="/admin" element={<Admin />} />
      </Route>

      <Route element={<Layout />}>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
