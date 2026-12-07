// client/src/pages/SettingsPage.jsx
import { useEffect, useState } from 'react';
import { api } from '../api';

export default function SettingsPage() {
  const [enabled, setEnabled] = useState(null); // null while loading
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/users/me/settings')
      .then((settings) => setEnabled(settings.remindersEnabled))
      .catch((err) => setError(err.message));
  }, []);

  async function handleChange(e) {
    const next = e.target.checked;
    setError('');
    setSaved(false);
    try {
      const settings = await api('/api/users/me/settings', {
        method: 'PATCH',
        body: { remindersEnabled: next },
      });
      setEnabled(settings.remindersEnabled);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h1>Settings</h1>
      {error && <p className="error">{error}</p>}
      <section className="card">
        <h2>Email reminders</h2>
        {enabled === null ? (
          <p>Loading...</p>
        ) : (
          <label className="check">
            <input type="checkbox" checked={enabled} onChange={handleChange} />
            Email me when one of my tasks is due within 24 hours
          </label>
        )}
        {saved && <p className="muted">Saved.</p>}
      </section>
    </>
  );
}