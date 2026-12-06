// client/src/pages/EventPage.jsx
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext.jsx';
import Attachments from '../components/Attachments.jsx';
import Comments, { TaskComments } from '../components/Comments.jsx';

const emptyForm = { title: '', assigneeId: '', dueDate: '' };

export default function EventPage() {
  const { clubId, eventId } = useParams();
  const { user } = useAuth();
  const [club, setClub] = useState(null);
  const [event, setEvent] = useState(null);
  const [taskData, setTaskData] = useState({ tasks: [], progress: { completed: 0, total: 0 } });
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const clubs = await api('/api/clubs');
    const current = clubs.find((c) => String(c.id) === clubId);
    if (!current) throw new Error('Club not found');
    setClub(current);

    // The server lists upcoming events, so we pick this one out of that list.
    const events = await api(`/api/clubs/${clubId}/events`);
    setEvent(events.find((e) => String(e.id) === eventId) || null);

    setTaskData(await api(`/api/clubs/${clubId}/events/${eventId}/tasks`));
    // Officers need the member list to choose an assignee.
    if (current.role === 'officer') setMembers(await api(`/api/clubs/${clubId}/members`));
  }, [clubId, eventId]);

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, [load]);

  function updateField(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleCreateTask(e) {
    e.preventDefault();
    setError('');
    try {
      await api(`/api/clubs/${clubId}/events/${eventId}/tasks`, {
        method: 'POST',
        body: {
          title: form.title,
          assigneeId: Number(form.assigneeId),
          dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : '',
        },
      });
      setForm(emptyForm);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggle(task) {
    setError('');
    try {
      await api(`/api/tasks/${task.id}`, { method: 'PATCH', body: { completed: !task.completed } });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!club) return error ? <p className="error">{error}</p> : <p>Loading...</p>;
  const { tasks, progress } = taskData;
  const isOfficer = club.role === 'officer';
  // Matches the server rule: the assignee or an officer can update a task.
  const canToggle = (task) => isOfficer || task.assignee_id === user.id;
  const isOverdue = (task) => !task.completed && new Date(task.due_date) < new Date();

  return (
    <>
      <p>
        <Link to={`/clubs/${clubId}`}>&larr; Back to {club.name}</Link>
      </p>
      <h1>{event ? event.title : 'Event'}</h1>
      {event && (
        <p className="muted">
          {new Date(event.event_date).toLocaleString()}
          {event.location && ` · ${event.location}`}
        </p>
      )}
      {event && event.description && <p>{event.description}</p>}
      {error && <p className="error">{error}</p>}

      <section className="card">
        <h2>
          Tasks{' '}
          <span className="badge">
            {progress.completed} of {progress.total} complete
          </span>
        </h2>
        {tasks.length === 0 ? (
          <p className="muted">No tasks yet.</p>
        ) : (
          <ul className="list">
            {tasks.map((task) => (
              <li key={task.id} className={isOverdue(task) ? 'overdue-row' : ''}>
                <div>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      disabled={!canToggle(task)}
                      onChange={() => handleToggle(task)}
                    />
                    <strong style={{ textDecoration: task.completed ? 'line-through' : 'none' }}>
                      {task.title}
                    </strong>
                  </label>
                  <div className="muted">
                    {task.assignee_name} · due{' '}
                    <span className={isOverdue(task) ? 'overdue' : ''}>
                      {new Date(task.due_date).toLocaleString()}
                      {isOverdue(task) && ' (overdue)'}
                    </span>
                  </div>
                                    <div className="muted">
                    {task.assignee_name} · due{' '}
                    <span className={isOverdue(task) ? 'overdue' : ''}>
                      {new Date(task.due_date).toLocaleString()}
                      {isOverdue(task) && ' (overdue)'}
                    </span>
                  </div>
                  <TaskComments clubId={clubId} eventId={eventId} taskId={task.id} isOfficer={isOfficer} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Attachments clubId={clubId} eventId={eventId} isOfficer={isOfficer} />
            <Comments clubId={clubId} eventId={eventId} isOfficer={isOfficer} heading="Discussion" />
      {isOfficer && (
        <section className="card">
          <h3>Add a task</h3>
          <form onSubmit={handleCreateTask}>
            <label>
              Task
              <input value={form.title} onChange={updateField('title')} required />
            </label>
            <label>
              Assign to
              <select value={form.assigneeId} onChange={updateField('assigneeId')} required>
                <option value="">Choose a member</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} ({member.email})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Due date
              <input type="datetime-local" value={form.dueDate} onChange={updateField('dueDate')} required />
            </label>
            <button type="submit">Add task</button>
          </form>
        </section>
      )}
    </>
  );
}