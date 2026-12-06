// client/src/pages/SearchPage.jsx
// Search events and tasks across all of your clubs.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function SearchPage() {
  const [q, setQ] = useState('');
  const [searched, setSearched] = useState('');
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  async function handleSearch(e) {
    e.preventDefault();
    setError('');
    try {
      setResults(await api(`/api/search?q=${encodeURIComponent(q)}`));
      setSearched(q.trim());
    } catch (err) {
      setResults(null);
      setError(err.message);
    }
  }

  const nothingFound = results && results.events.length === 0 && results.tasks.length === 0;

  return (
    <>
      <h1>Search</h1>
      <section className="card">
        <form onSubmit={handleSearch}>
          <label>
            Search events and tasks in your clubs
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="At least 2 characters" required />
          </label>
          <button type="submit">Search</button>
        </form>
      </section>

      {error && <p className="error">{error}</p>}
      {nothingFound && <p className="muted">No results for "{searched}".</p>}

      {results && results.events.length > 0 && (
        <section className="card">
          <h2>Events</h2>
          <ul className="list">
            {results.events.map((event) => (
              <li key={event.id}>
                <div>
                  <Link to={`/clubs/${event.club_id}/events/${event.id}`}>
                    <strong>{event.title}</strong>
                  </Link>
                  {event.archived && <span className="badge">archived</span>}
                  <div className="muted">
                    {event.club_name} · {new Date(event.event_date).toLocaleString()}
                    {event.location && ` · ${event.location}`}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {results && results.tasks.length > 0 && (
        <section className="card">
          <h2>Tasks</h2>
          <ul className="list">
            {results.tasks.map((task) => (
              <li key={task.id}>
                <div>
                  <Link to={`/clubs/${task.club_id}/events/${task.event_id}`}>
                    <strong>{task.title}</strong>
                  </Link>
                  {task.completed && <span className="badge">done</span>}
                  <div className="muted">
                    {task.club_name} · {task.event_title} · due {new Date(task.due_date).toLocaleString()}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}