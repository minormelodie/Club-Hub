// client/src/App.jsx
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ClubPage from './pages/ClubPage.jsx';
import EventPage from './pages/EventPage.jsx';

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
          <Route path="/clubs/:clubId" element={<RequireLogin><ClubPage /></RequireLogin>} />
          <Route path="/clubs/:clubId/events/:eventId" element={<RequireLogin><EventPage /></RequireLogin>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}