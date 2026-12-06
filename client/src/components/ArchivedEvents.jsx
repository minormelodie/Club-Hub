// client/src/components/ArchivedEvents.jsx
// A collapsible list of a club's archived events. Officers can restore them.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function ArchivedEvents({ clubId, isOfficer, onRestore }) {
  const [events, setEvents] = useState(null); // null means "not opened yet"
  const [error, setError] = useState('');

  async function load() {
    setEvents(await api(`/api/clubs/${clubId}/events/archived`));
  }

  async function handleToggle() {
    setError('');
    try {
      if (events === null) await load();
      else setEvents(null);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRestore(eventId) {
    setError('');
    try {
      await api(`/api/clubs/${clubId}/events/${eventId}/restore`, { method: 'POST' });
      await load();
      onRestore(); // refresh the upcoming list on the club page
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="card">
      <button type="button" onClick={handleToggle}>
        {events === null ? 'Show archived events' : 'Hide archived events'}
      </button>
      {error && <p className="error">{error}</p>}
      {events !== null &&
        (events.length === 0 ? (
          <p className="muted">No archived events.</p>
        ) : (
          <ul className="list">
            {events.map((event) => (
              <li key={event.id}>
                <div>
                  <Link to={`/clubs/${clubId}/events/${event.id}`}>
                    <strong>{event.title}</strong>
                  </Link>
                  <div className="muted">{new Date(event.event_date).toLocaleString()}</div>
                </div>
                {isOfficer && <button onClick={() => handleRestore(event.id)}>Restore</button>}
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}