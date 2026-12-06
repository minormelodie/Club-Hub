// client/src/pages/ClubPage.jsx
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import ArchivedEvents from '../components/ArchivedEvents.jsx';

const emptyForm = { title: '', eventDate: '', location: '', description: '' };

export default function ClubPage() {
  const { clubId } = useParams();
  const [club, setClub] = useState(null);
  const [events, setEvents] = useState([]);
  const [members, setMembers] = useState([]);
  const [joinCode, setJoinCode] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const clubs = await api('/api/clubs');
    const current = clubs.find((c) => String(c.id) === clubId);
    if (!current) throw new Error('Club not found');
    setClub(current);
    setEvents(await api(`/api/clubs/${clubId}/events`));
    // Only officers are allowed to see the member list.
    if (current.role === 'officer') setMembers(await api(`/api/clubs/${clubId}/members`));
  }, [clubId]);

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, [load]);

  function updateField(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleCreateEvent(e) {
    e.preventDefault();
    setError('');
    try {
      await api(`/api/clubs/${clubId}/events`, {
        method: 'POST',
        // The date picker gives local time; toISOString makes it unambiguous for the server.
        body: { ...form, eventDate: form.eventDate ? new Date(form.eventDate).toISOString() : '' },
      });
      setForm(emptyForm);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleGenerateCode() {
    setError('');
    try {
      const result = await api(`/api/clubs/${clubId}/join-code`, { method: 'POST' });
      setJoinCode(result.joinCode);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRemove(userId) {
    setError('');
    try {
      await api(`/api/clubs/${clubId}/members/${userId}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!club) return error ? <p className="error">{error}</p> : <p>Loading...</p>;
  const isOfficer = club.role === 'officer';

  return (
    <>
      <p>
        <Link to="/">&larr; All clubs</Link>
      </p>
      <h1>
        {club.name} <span className="badge">{club.role}</span>
      </h1>
      {club.description && <p className="muted">{club.description}</p>}
      {error && <p className="error">{error}</p>}

      <section className="card">
        <h2>Upcoming events</h2>
        {events.length === 0 ? (
          <p className="muted">No upcoming events yet.</p>
        ) : (
          <ul className="list">
            {events.map((event) => (
              <li key={event.id}>
                <div>
                  <Link to={`/clubs/${clubId}/events/${event.id}`}>
                    <strong>{event.title}</strong>
                  </Link>
                  <div className="muted">
                    {new Date(event.event_date).toLocaleString()}
                    {event.location && ` · ${event.location}`}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <ArchivedEvents clubId={clubId} isOfficer={isOfficer} onRestore={load} />
      {isOfficer && (
        <>
          <section className="card">
            <h3>Create an event</h3>
            <form onSubmit={handleCreateEvent}>
              <label>
                Title
                <input value={form.title} onChange={updateField('title')} required />
              </label>
              <label>
                Date and time
                <input type="datetime-local" value={form.eventDate} onChange={updateField('eventDate')} required />
              </label>
              <label>
                Location (optional)
                <input value={form.location} onChange={updateField('location')} />
              </label>
              <label>
                Description (optional)
                <textarea rows="3" value={form.description} onChange={updateField('description')} />
              </label>
              <button type="submit">Create event</button>
            </form>
          </section>

          <section className="card">
            <h3>Members</h3>
            <ul className="list">
              {members.map((member) => (
                <li key={member.id}>
                  <div>
                    {member.name} <span className="badge">{member.role}</span>
                    <div className="muted">{member.email}</div>
                  </div>
                  {member.role === 'member' && (
                    <button className="danger" onClick={() => handleRemove(member.id)}>
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <hr />
            <p className="muted">Share a join code so people can join this club. A new code replaces the old one.</p>
            <button onClick={handleGenerateCode}>Generate join code</button>
            {joinCode && <p className="code">{joinCode}</p>}
          </section>
        </>
      )}
    </>
  );
}