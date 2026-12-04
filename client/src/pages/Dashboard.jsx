// client/src/pages/Dashboard.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function Dashboard() {
  const [clubs, setClubs] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  async function loadClubs() {
    setClubs(await api('/api/clubs'));
  }

  useEffect(() => {
    loadClubs().catch((err) => setError(err.message));
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/api/clubs', { method: 'POST', body: { name, description } });
      setName('');
      setDescription('');
      await loadClubs();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleJoin(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/api/clubs/join', { method: 'POST', body: { code } });
      setCode('');
      await loadClubs();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h1>My clubs</h1>
      {error && <p className="error">{error}</p>}

      <section className="card">
        {clubs === null ? (
          <p>Loading...</p>
        ) : clubs.length === 0 ? (
          <p className="muted">You are not in any clubs yet. Create one or join with a code below.</p>
        ) : (
          <ul className="list">
            {clubs.map((club) => (
              <li key={club.id}>
                <div>
                  <Link to={`/clubs/${club.id}`}>
                    <strong>{club.name}</strong>
                  </Link>
                  <span className="badge">{club.role}</span>
                  {club.description && <div className="muted">{club.description}</div>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid">
        <section className="card">
          <h3>Create a club</h3>
          <form onSubmit={handleCreate}>
            <label>
              Club name
              <input value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
            <label>
              Description (optional)
              <input value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>
            <button type="submit">Create club</button>
          </form>
        </section>

        <section className="card">
          <h3>Join a club</h3>
          <form onSubmit={handleJoin}>
            <label>
              Join code
              <input value={code} onChange={(e) => setCode(e.target.value)} required />
            </label>
            <button type="submit">Join club</button>
          </form>
        </section>
      </div>
    </>
  );
}