// client/src/App.jsx
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ClubPage from './pages/ClubPage.jsx';
import EventPage from './pages/EventPage.jsx';
import MyTasksPage from './pages/MyTasksPage.jsx';
import SearchPage from './pages/SearchPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';

// Sends logged-out visitors to the login page.
function RequireLogin({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { user, logout } = useAuth();

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">
          ClubHub
        </Link>
        {user && (
          <span>
            <Link to="/search" style={{ color: 'white', marginRight: '1rem' }}>
              Search
            </Link>
            <Link to="/my-tasks" style={{ color: 'white', marginRight: '1rem' }}>
              My tasks
            </Link>
            <Link to="/settings" style={{ color: 'white', marginRight: '1rem' }}>
              Settings
            </Link>
            {user.name}
            <button className="link-button" onClick={logout}>
              Log out
            </button>
          </span>
        )}
      </header>
      <main className="container">
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/" replace /> : <AuthPage />} />
          <Route path="/" element={<RequireLogin><Dashboard /></RequireLogin>} />
          <Route path="/search" element={<RequireLogin><SearchPage /></RequireLogin>} />
          <Route path="/my-tasks" element={<RequireLogin><MyTasksPage /></RequireLogin>} />
          <Route path="/settings" element={<RequireLogin><SettingsPage /></RequireLogin>} />
          <Route path="/clubs/:clubId" element={<RequireLogin><ClubPage /></RequireLogin>} />
          <Route path="/clubs/:clubId/events/:eventId" element={<RequireLogin><EventPage /></RequireLogin>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}