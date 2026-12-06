// client/src/components/Attachments.jsx
// Links and notes attached to one event (for example, Google Drive files).
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext.jsx';

const emptyForm = { title: '', url: '', note: '' };

export default function Attachments({ clubId, eventId, isOfficer }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const base = `/api/clubs/${clubId}/events/${eventId}/attachments`;

  const load = useCallback(async () => {
    setItems(await api(base));
  }, [base]);

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, [load]);

  function updateField(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleAdd(e) {
    e.preventDefault();
    setError('');
    try {
      await api(base, { method: 'POST', body: form });
      setForm(emptyForm);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRemove(id) {
    setError('');
    try {
      await api(`${base}/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="card">
      <h2>Links and notes</h2>
      {error && <p className="error">{error}</p>}
      {items.length === 0 ? (
        <p className="muted">Nothing attached yet. Add Drive files, vendor info, or ideas below.</p>
      ) : (
        <ul className="list">
          {items.map((item) => (
            <li key={item.id}>
              <div>
                {/* Safe to link: the server only accepts http(s) addresses. */}
                <a href={item.url} target="_blank" rel="noopener noreferrer">
                  <strong>{item.title}</strong>
                </a>
                {item.note && <div>{item.note}</div>}
                <div className="muted">
                  Added by {item.added_by_name} on {new Date(item.created_at).toLocaleDateString()}
                </div>
              </div>
              {(isOfficer || item.created_by === user.id) && (
                <button className="danger" onClick={() => handleRemove(item.id)}>
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <hr />
      <h3>Add a link</h3>
      <form onSubmit={handleAdd}>
        <label>
          Title
          <input value={form.title} onChange={updateField('title')} required />
        </label>
        <label>
          Link
          <input value={form.url} onChange={updateField('url')} placeholder="https://..." required />
        </label>
        <label>
          Note (optional)
          <textarea rows="2" value={form.note} onChange={updateField('note')} />
        </label>
        <button type="submit">Add link</button>
      </form>
    </section>
  );
}