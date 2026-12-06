// client/src/pages/MyTasksPage.jsx
// Every unfinished task assigned to you, across all your clubs.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function MyTasksPage() {
  const [tasks, setTasks] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    setTasks(await api('/api/tasks/mine'));
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  async function handleComplete(taskId) {
    setError('');
    try {
      await api(`/api/tasks/${taskId}`, { method: 'PATCH', body: { completed: true } });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h1>My tasks</h1>
      {error && <p className="error">{error}</p>}
      <section className="card">
        {tasks === null ? (
          <p>Loading...</p>
        ) : tasks.length === 0 ? (
          <p className="muted">Nothing left to do. Nice work!</p>
        ) : (
          <ul className="list">
            {tasks.map((task) => {
              const overdue = new Date(task.due_date) < new Date();
              return (
                <li key={task.id} className={overdue ? 'overdue-row' : ''}>
                  <div>
                    <label className="check">
                      <input type="checkbox" checked={false} onChange={() => handleComplete(task.id)} />
                      <strong>{task.title}</strong>
                    </label>
                    <div className="muted">
                      <Link to={`/clubs/${task.club_id}/events/${task.event_id}`}>{task.event_title}</Link>
                      {' · '}
                      {task.club_name}
                      {' · due '}
                      <span className={overdue ? 'overdue' : ''}>
                        {new Date(task.due_date).toLocaleString()}
                        {overdue && ' (overdue)'}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}